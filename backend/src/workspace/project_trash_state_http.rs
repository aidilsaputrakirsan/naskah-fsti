//! Naskah FSTI: HTTP transport for the per-user project trash.

use super::http_error::project_service_unavailable;
use super::project_trash_state::set_project_trashed;
use crate::access::{ensure_project_role, AccessNeed};
use crate::app_state::AppState;
use crate::audit::record_event;
use crate::http_response::ApiError;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::Json;
use uuid::Uuid;

#[derive(serde::Deserialize, utoipa::ToSchema)]
pub(crate) struct UpdateProjectTrashedInput {
    pub trashed: bool,
}

/// Moves a project into or out of the caller's trash. Owner only, because the
/// trash is the way to permanent deletion.
pub(crate) async fn update_project_trashed(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<Uuid>,
    Json(input): Json<UpdateProjectTrashedInput>,
) -> Result<StatusCode, ApiError> {
    let actor = ensure_project_role(&state.db, &headers, project_id, AccessNeed::Manage).await?;
    set_project_trashed(&state.db, project_id, actor, input.trashed)
        .await
        .map_err(project_service_unavailable)?;
    record_event(
        &state.db,
        Some(actor),
        if input.trashed {
            "project.trash"
        } else {
            "project.restore"
        },
        serde_json::json!({
            "project_id": project_id,
            "trashed": input.trashed
        }),
    )
    .await;
    Ok(StatusCode::NO_CONTENT)
}
