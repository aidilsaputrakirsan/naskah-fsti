//! Naskah FSTI: HTTP handlers for the Zotero integration.

use super::cipher::{decrypt_api_key, encrypt_api_key};
use super::config::ZoteroConfig;
use super::persistence::{self, LinkWrite, ProjectZoteroLink};
use super::zotero_api::{
    self, ZoteroApiError, ZoteroCollection, ZoteroLibrary, MAX_EXPORTED_ITEMS,
};
use crate::access::{ensure_project_role, required_request_user_id, AccessNeed};
use crate::app_state::AppState;
use crate::audit::record_event;
use crate::http_response::ApiError;
use crate::protocol::ApiErrorCode;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::Json;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::PgPool;
use uuid::Uuid;

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub(crate) struct ZoteroConnectionStatus {
    /// False when the server has no ZOTERO_API_KEY_ENCRYPTION_KEY.
    pub available: bool,
    pub connected: bool,
    pub zotero_user_id: Option<i64>,
    pub zotero_username: Option<String>,
    pub connected_at: Option<DateTime<Utc>>,
}

#[derive(Deserialize, utoipa::ToSchema)]
pub(crate) struct ConnectZoteroInput {
    /// Zotero API key with read access, from zotero.org/settings/keys.
    pub api_key: String,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub(crate) struct ZoteroLibrarySummary {
    /// `user` or `group`.
    pub library_type: String,
    pub library_id: i64,
    pub name: String,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub(crate) struct ZoteroLibraryListResponse {
    pub libraries: Vec<ZoteroLibrarySummary>,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub(crate) struct ZoteroCollectionSummary {
    pub key: String,
    pub name: String,
    pub parent_key: Option<String>,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub(crate) struct ZoteroCollectionListResponse {
    pub collections: Vec<ZoteroCollectionSummary>,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub(crate) struct ProjectZoteroLinkListResponse {
    pub links: Vec<ProjectZoteroLink>,
}

#[derive(Deserialize, utoipa::ToSchema)]
pub(crate) struct SyncProjectZoteroInput {
    /// Project path of the .bib file to (re)generate.
    pub path: String,
    /// `user` or `group`.
    pub library_type: String,
    pub library_id: i64,
    /// Limit the file to one collection; omit for the whole library.
    pub collection_key: Option<String>,
}

#[derive(Deserialize, utoipa::ToSchema)]
pub(crate) struct UnlinkProjectZoteroInput {
    pub path: String,
}

fn error(status: StatusCode, code: ApiErrorCode, message: &'static str) -> ApiError {
    ApiError::new(status, code, message)
}

fn storage_error(source: sqlx::Error) -> ApiError {
    error(
        StatusCode::INTERNAL_SERVER_ERROR,
        ApiErrorCode::InternalError,
        "Failed to store the Zotero settings",
    )
    .with_diagnostic("zotero storage failed", source)
}

fn zotero_error(source: ZoteroApiError) -> ApiError {
    match source {
        ZoteroApiError::Unauthorized => error(
            StatusCode::FORBIDDEN,
            ApiErrorCode::Forbidden,
            "Zotero refused this API key for that library. Check that the key may read it",
        ),
        ZoteroApiError::NotFound => error(
            StatusCode::NOT_FOUND,
            ApiErrorCode::NotFound,
            "The Zotero library or collection was not found",
        ),
        ZoteroApiError::RateLimited => error(
            StatusCode::SERVICE_UNAVAILABLE,
            ApiErrorCode::ServiceUnavailable,
            "Zotero is busy. Try again in a minute",
        ),
        ZoteroApiError::TooLarge => error(
            StatusCode::PAYLOAD_TOO_LARGE,
            ApiErrorCode::PayloadTooLarge,
            "This library is too large to sync at once. Choose a collection instead",
        ),
        failure => error(
            StatusCode::BAD_GATEWAY,
            ApiErrorCode::ServiceUnavailable,
            "Zotero could not be reached. Try again later",
        )
        .with_diagnostic("zotero request failed", failure),
    }
}

fn config(state: &AppState) -> Result<&ZoteroConfig, ApiError> {
    state.zotero.as_ref().ok_or_else(|| {
        error(
            StatusCode::NOT_FOUND,
            ApiErrorCode::NotFound,
            "Zotero integration is not enabled on this server",
        )
    })
}

/// The caller's connection with the decrypted key.
async fn connected_key(
    db: &PgPool,
    config: &ZoteroConfig,
    user_id: Uuid,
) -> Result<(persistence::ConnectionRecord, String), ApiError> {
    let connection = persistence::find_connection(db, user_id)
        .await
        .map_err(storage_error)?
        .ok_or_else(|| {
            error(
                StatusCode::CONFLICT,
                ApiErrorCode::Conflict,
                "Connect your Zotero account in your profile first",
            )
        })?;
    let api_key = decrypt_api_key(
        &config.encryption_key,
        user_id,
        &connection.encrypted_api_key,
    )
    .map_err(|_| {
        error(
            StatusCode::CONFLICT,
            ApiErrorCode::Conflict,
            "Reconnect your Zotero account in your profile",
        )
    })?;
    Ok((connection, api_key))
}

fn parse_library(library_type: &str, library_id: i64) -> Result<ZoteroLibrary, ApiError> {
    if library_id <= 0 {
        return Err(error(
            StatusCode::BAD_REQUEST,
            ApiErrorCode::BadRequest,
            "Choose a Zotero library",
        ));
    }
    match library_type {
        "user" => Ok(ZoteroLibrary::User(library_id)),
        "group" => Ok(ZoteroLibrary::Group(library_id)),
        _ => Err(error(
            StatusCode::BAD_REQUEST,
            ApiErrorCode::BadRequest,
            "Choose a Zotero library",
        )),
    }
}

/// Keeps text that goes into a BibTeX @comment balanced and on one line.
fn comment_safe(text: &str) -> String {
    text.chars()
        .map(|character| match character {
            '{' => '(',
            '}' => ')',
            '\n' | '\r' => ' ',
            other => other,
        })
        .collect()
}

pub(crate) fn generated_bib_file(source: &str, bibtex: &str) -> String {
    let mut file = format!(
        "@comment{{Dibuat otomatis dari Zotero ({}). Perubahan manual akan tertimpa saat \
         sinkronisasi berikutnya; tambahkan atau ubah rujukan di Zotero.}}\n",
        comment_safe(source)
    );
    if !bibtex.trim().is_empty() {
        file.push('\n');
        file.push_str(bibtex.trim());
        file.push('\n');
    }
    file
}

fn status(
    available: bool,
    connection: Option<&persistence::ConnectionRecord>,
) -> ZoteroConnectionStatus {
    ZoteroConnectionStatus {
        available,
        connected: connection.is_some(),
        zotero_user_id: connection.map(|record| record.zotero_user_id),
        zotero_username: connection.map(|record| record.zotero_username.clone()),
        connected_at: connection.map(|record| record.created_at),
    }
}

pub(crate) async fn get_my_zotero(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<ZoteroConnectionStatus>, ApiError> {
    let user_id = required_request_user_id(&state.db, &headers).await?;
    if state.zotero.is_none() {
        return Ok(Json(status(false, None)));
    }
    let connection = persistence::find_connection(&state.db, user_id)
        .await
        .map_err(storage_error)?;
    Ok(Json(status(true, connection.as_ref())))
}

pub(crate) async fn connect_my_zotero(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(input): Json<ConnectZoteroInput>,
) -> Result<Json<ZoteroConnectionStatus>, ApiError> {
    let user_id = required_request_user_id(&state.db, &headers).await?;
    let config = config(&state)?;
    let api_key = input.api_key.trim();
    if !zotero_api::is_valid_api_key(api_key) {
        return Err(error(
            StatusCode::BAD_REQUEST,
            ApiErrorCode::BadRequest,
            "A Zotero API key has 24 letters and digits",
        ));
    }
    let key_info =
        zotero_api::verify_key(config, api_key)
            .await
            .map_err(|failure| match failure {
                ZoteroApiError::Unauthorized | ZoteroApiError::NotFound => error(
                    StatusCode::BAD_REQUEST,
                    ApiErrorCode::BadRequest,
                    "Zotero did not accept this API key",
                ),
                other => zotero_error(other),
            })?;
    let encrypted =
        encrypt_api_key(&config.encryption_key, user_id, api_key).map_err(|failure| {
            error(
                StatusCode::INTERNAL_SERVER_ERROR,
                ApiErrorCode::InternalError,
                "Failed to store the Zotero settings",
            )
            .with_diagnostic("zotero key encryption failed", failure)
        })?;
    let connection = persistence::upsert_connection(
        &state.db,
        user_id,
        key_info.user_id,
        &key_info.username,
        &encrypted,
    )
    .await
    .map_err(storage_error)?;
    record_event(
        &state.db,
        Some(user_id),
        "zotero.connect",
        serde_json::json!({"zotero_user_id": key_info.user_id}),
    )
    .await;
    Ok(Json(status(true, Some(&connection))))
}

pub(crate) async fn disconnect_my_zotero(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<StatusCode, ApiError> {
    let user_id = required_request_user_id(&state.db, &headers).await?;
    if persistence::delete_connection(&state.db, user_id)
        .await
        .map_err(storage_error)?
    {
        record_event(
            &state.db,
            Some(user_id),
            "zotero.disconnect",
            serde_json::json!({}),
        )
        .await;
    }
    Ok(StatusCode::NO_CONTENT)
}

pub(crate) async fn list_my_zotero_libraries(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<ZoteroLibraryListResponse>, ApiError> {
    let user_id = required_request_user_id(&state.db, &headers).await?;
    let config = config(&state)?;
    let (connection, api_key) = connected_key(&state.db, config, user_id).await?;
    let groups = zotero_api::list_groups(config, &api_key, connection.zotero_user_id)
        .await
        .map_err(zotero_error)?;
    let mut libraries = vec![ZoteroLibrarySummary {
        library_type: "user".to_owned(),
        library_id: connection.zotero_user_id,
        name: connection.zotero_username.clone(),
    }];
    libraries.extend(groups.into_iter().map(|group| ZoteroLibrarySummary {
        library_type: "group".to_owned(),
        library_id: group.id,
        name: group.name,
    }));
    Ok(Json(ZoteroLibraryListResponse { libraries }))
}

pub(crate) async fn list_my_zotero_collections(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((library_type, library_id)): Path<(String, i64)>,
) -> Result<Json<ZoteroCollectionListResponse>, ApiError> {
    let user_id = required_request_user_id(&state.db, &headers).await?;
    let config = config(&state)?;
    let library = parse_library(&library_type, library_id)?;
    let (_, api_key) = connected_key(&state.db, config, user_id).await?;
    let collections = zotero_api::list_collections(config, &api_key, library)
        .await
        .map_err(zotero_error)?;
    Ok(Json(ZoteroCollectionListResponse {
        collections: collections
            .into_iter()
            .map(|collection| ZoteroCollectionSummary {
                key: collection.key,
                name: collection.name,
                parent_key: collection.parent_key,
            })
            .collect(),
    }))
}

pub(crate) async fn list_project_zotero_links(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<Uuid>,
) -> Result<Json<ProjectZoteroLinkListResponse>, ApiError> {
    ensure_project_role(&state.db, &headers, project_id, AccessNeed::Read).await?;
    let links = persistence::list_links(&state.db, project_id)
        .await
        .map_err(storage_error)?;
    Ok(Json(ProjectZoteroLinkListResponse { links }))
}

pub(crate) async fn sync_project_zotero(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<Uuid>,
    Json(input): Json<SyncProjectZoteroInput>,
) -> Result<Json<ProjectZoteroLink>, ApiError> {
    let actor = ensure_project_role(&state.db, &headers, project_id, AccessNeed::Write).await?;
    let config = config(&state)?;
    let path = crate::workspace::sanitize_project_path(&input.path)?;
    if !path.to_ascii_lowercase().ends_with(".bib") {
        return Err(error(
            StatusCode::BAD_REQUEST,
            ApiErrorCode::BadRequest,
            "The Zotero file must end with .bib",
        ));
    }
    let library = parse_library(&input.library_type, input.library_id)?;
    let collection_key = match input.collection_key.as_deref().map(str::trim) {
        None | Some("") => None,
        Some(key) if zotero_api::is_valid_collection_key(key) => Some(key.to_owned()),
        Some(_) => {
            return Err(error(
                StatusCode::BAD_REQUEST,
                ApiErrorCode::BadRequest,
                "The Zotero collection is not valid",
            ))
        }
    };
    let (connection, api_key) = connected_key(&state.db, config, actor).await?;

    // Names come from Zotero itself, which also proves the key can read them.
    let library_name = match library {
        ZoteroLibrary::User(id) if id == connection.zotero_user_id => {
            connection.zotero_username.clone()
        }
        ZoteroLibrary::User(_) => {
            return Err(error(
                StatusCode::FORBIDDEN,
                ApiErrorCode::Forbidden,
                "Only the owner of this personal Zotero library can sync it. Ask them to sync, or use a Zotero group",
            ))
        }
        ZoteroLibrary::Group(id) => zotero_api::list_groups(config, &api_key, connection.zotero_user_id)
            .await
            .map_err(zotero_error)?
            .into_iter()
            .find(|group| group.id == id)
            .map(|group| group.name)
            .ok_or_else(|| {
                error(
                    StatusCode::FORBIDDEN,
                    ApiErrorCode::Forbidden,
                    "Your Zotero account is not a member of this group",
                )
            })?,
    };
    let collection_name = match &collection_key {
        None => None,
        Some(key) => Some(
            zotero_api::list_collections(config, &api_key, library)
                .await
                .map_err(zotero_error)?
                .into_iter()
                .find(|collection: &ZoteroCollection| &collection.key == key)
                .map(|collection| collection.name)
                .ok_or_else(|| zotero_error(ZoteroApiError::NotFound))?,
        ),
    };
    let export = zotero_api::export_bibtex(config, &api_key, library, collection_key.as_deref())
        .await
        .map_err(zotero_error)?;
    let source = match &collection_name {
        Some(collection) => format!("{library_name} / {collection}"),
        None => library_name.clone(),
    };
    let content = generated_bib_file(&source, &export.bibtex);
    let document = crate::workspace::write_integration_text_document(
        &state, project_id, &path, content, actor,
    )
    .await?;
    let entry_count = i32::try_from(export.item_count.min(MAX_EXPORTED_ITEMS)).unwrap_or(i32::MAX);
    let library_type = match library {
        ZoteroLibrary::User(_) => "user",
        ZoteroLibrary::Group(_) => "group",
    };
    let link = persistence::upsert_link(
        &state.db,
        &LinkWrite {
            project_id,
            path: &document.path,
            library_type,
            library_id: input.library_id,
            library_name: &library_name,
            collection_key: collection_key.as_deref(),
            collection_name: collection_name.as_deref(),
            actor,
            entry_count,
        },
    )
    .await
    .map_err(storage_error)?;
    record_event(
        &state.db,
        Some(actor),
        "zotero.sync",
        serde_json::json!({
            "project_id": project_id,
            "document_id": document.id,
            "path": document.path,
            "library_type": library_type,
            "entry_count": entry_count
        }),
    )
    .await;
    Ok(Json(link))
}

pub(crate) async fn unlink_project_zotero(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<Uuid>,
    Json(input): Json<UnlinkProjectZoteroInput>,
) -> Result<StatusCode, ApiError> {
    let actor = ensure_project_role(&state.db, &headers, project_id, AccessNeed::Write).await?;
    let path = crate::workspace::sanitize_project_path(&input.path)?;
    if !persistence::delete_link(&state.db, project_id, &path)
        .await
        .map_err(storage_error)?
    {
        return Err(error(
            StatusCode::NOT_FOUND,
            ApiErrorCode::NotFound,
            "This file is not linked to Zotero",
        ));
    }
    record_event(
        &state.db,
        Some(actor),
        "zotero.unlink",
        serde_json::json!({"project_id": project_id, "path": path}),
    )
    .await;
    Ok(StatusCode::NO_CONTENT)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn generated_file_starts_with_a_balanced_comment() {
        let file = generated_bib_file("Grup {Riset}\nIoT", "@article{a,\n title={x}\n}\n");
        assert!(file.starts_with("@comment{Dibuat otomatis dari Zotero (Grup (Riset) IoT)."));
        assert_eq!(file.matches('{').count(), file.matches('}').count());
        assert!(file.ends_with("@article{a,\n title={x}\n}\n"));
        assert_eq!(zotero_api::count_entries(&file), 1);
    }

    #[test]
    fn rejects_unknown_library_types() {
        assert!(parse_library("user", 5).is_ok());
        assert!(parse_library("group", 5).is_ok());
        assert!(parse_library("org", 5).is_err());
        assert!(parse_library("user", 0).is_err());
    }
}
