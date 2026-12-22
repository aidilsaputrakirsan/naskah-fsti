//! Naskah FSTI: storage quota endpoints and the shared quota error mapping.

use super::storage_quota::{
    self, StorageQuotaError, StorageQuotaSetting, StorageQuotaSource, StorageUsage,
};
use crate::access::{
    account_summaries, ensure_can_create_projects, ensure_site_admin, required_request_user_id,
    CampusRole,
};
use crate::app_state::AppState;
use crate::audit::record_event;
use crate::http_response::ApiError;
use crate::protocol::ApiErrorCode;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::Json;
use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::PgPool;
use uuid::Uuid;

pub(crate) const STORAGE_QUOTA_EXCEEDED: &str =
    "Storage quota exceeded. Delete files you no longer need or ask the faculty administrator for more space";

impl From<StorageQuotaError> for ApiError {
    fn from(error: StorageQuotaError) -> Self {
        match error {
            StorageQuotaError::Exceeded { .. } => ApiError::new(
                StatusCode::FORBIDDEN,
                ApiErrorCode::Forbidden,
                STORAGE_QUOTA_EXCEEDED,
            ),
            failure @ StorageQuotaError::Persistence(_) => ApiError::new(
                StatusCode::INTERNAL_SERVER_ERROR,
                ApiErrorCode::InternalError,
                "Failed to check storage quota",
            )
            .with_diagnostic("storage quota check failed", failure),
        }
    }
}

fn internal(message: &'static str, error: sqlx::Error) -> ApiError {
    ApiError::new(
        StatusCode::INTERNAL_SERVER_ERROR,
        ApiErrorCode::InternalError,
        message,
    )
    .with_diagnostic("storage quota lookup failed", error)
}

/// Facade for every way of starting a new project: the campus policy must allow
/// the caller to own projects, and the caller must have room for
/// `additional_bytes` more (at least one byte).
pub(crate) async fn ensure_can_own_new_project(
    db: &PgPool,
    headers: &HeaderMap,
    additional_bytes: i64,
) -> Result<Uuid, ApiError> {
    let user_id = ensure_can_create_projects(db, headers).await?;
    storage_quota::ensure_user_storage(db, user_id, additional_bytes.max(1)).await?;
    Ok(user_id)
}

pub(crate) async fn get_my_storage(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<StorageUsage>, ApiError> {
    let user_id = required_request_user_id(&state.db, &headers).await?;
    let usage = storage_quota::storage_usage(&state.db, user_id)
        .await
        .map_err(|error| internal("Failed to load storage usage", error))?;
    Ok(Json(usage))
}

#[derive(Clone, Debug, Serialize, utoipa::ToSchema)]
pub(crate) struct AdminStorageUser {
    pub user_id: Uuid,
    pub email: String,
    pub display_name: String,
    pub campus_role: Option<CampusRole>,
    pub created_at: DateTime<Utc>,
    /// Newest sign-in; `null` when the account has not signed in since this
    /// was recorded.
    pub last_login_at: Option<DateTime<Utc>>,
    pub project_count: i64,
    pub used_bytes: i64,
    /// `null` means unlimited.
    pub quota_bytes: Option<i64>,
    pub quota_source: StorageQuotaSource,
}

#[derive(Serialize, utoipa::ToSchema)]
pub(crate) struct AdminStorageUserListResponse {
    pub users: Vec<AdminStorageUser>,
}

async fn admin_storage_users(db: &PgPool) -> Result<Vec<AdminStorageUser>, sqlx::Error> {
    let (accounts, totals, overrides) = tokio::try_join!(
        account_summaries(db),
        storage_quota::usage_by_owner(db),
        storage_quota::quota_overrides(db),
    )?;
    Ok(accounts
        .into_iter()
        .map(|account| {
            let totals = totals.get(&account.user_id).copied().unwrap_or_default();
            let (quota_bytes, quota_source) = storage_quota::effective_quota(
                account.campus_role,
                overrides.get(&account.user_id).copied(),
            );
            AdminStorageUser {
                user_id: account.user_id,
                email: account.email,
                display_name: account.display_name,
                campus_role: account.campus_role,
                created_at: account.created_at,
                last_login_at: account.last_login_at,
                project_count: totals.project_count,
                used_bytes: totals.used_bytes,
                quota_bytes,
                quota_source,
            }
        })
        .collect())
}

/// Account metadata and storage use for site administrators. It never exposes
/// project names or document content.
pub(crate) async fn list_admin_storage_users(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<AdminStorageUserListResponse>, ApiError> {
    ensure_site_admin(&state.db, &headers).await?;
    let users = admin_storage_users(&state.db)
        .await
        .map_err(|error| internal("Failed to load accounts", error))?;
    Ok(Json(AdminStorageUserListResponse { users }))
}

pub(crate) async fn update_admin_storage_quota(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(user_id): Path<Uuid>,
    Json(setting): Json<StorageQuotaSetting>,
) -> Result<Json<AdminStorageUser>, ApiError> {
    let actor = ensure_site_admin(&state.db, &headers).await?;
    if matches!(setting, StorageQuotaSetting::Limited { quota_bytes } if quota_bytes < 0) {
        return Err(ApiError::new(
            StatusCode::BAD_REQUEST,
            ApiErrorCode::BadRequest,
            "Storage quota cannot be negative",
        ));
    }
    let users = admin_storage_users(&state.db)
        .await
        .map_err(|error| internal("Failed to load accounts", error))?;
    if !users.iter().any(|user| user.user_id == user_id) {
        return Err(ApiError::new(
            StatusCode::NOT_FOUND,
            ApiErrorCode::NotFound,
            "Account not found",
        ));
    }
    storage_quota::set_quota(&state.db, user_id, &setting, actor, Utc::now())
        .await
        .map_err(|error| internal("Failed to update storage quota", error))?;
    let updated = admin_storage_users(&state.db)
        .await
        .map_err(|error| internal("Failed to load accounts", error))?
        .into_iter()
        .find(|user| user.user_id == user_id)
        .ok_or_else(|| {
            ApiError::new(
                StatusCode::NOT_FOUND,
                ApiErrorCode::NotFound,
                "Account not found",
            )
        })?;
    record_event(
        &state.db,
        Some(actor),
        "admin.storage_quota.update",
        serde_json::json!({
            "target_user_id": user_id,
            "quota_bytes": updated.quota_bytes,
            "quota_source": updated.quota_source
        }),
    )
    .await;
    Ok(Json(updated))
}
