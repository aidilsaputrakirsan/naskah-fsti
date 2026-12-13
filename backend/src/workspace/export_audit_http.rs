//! Naskah FSTI: audit of exports produced in the browser.
//!
//! Typst PDFs are compiled client-side, so the server never sees the download.
//! The web client reports it here after the file is saved. Server-side exports
//! (project ZIP, stored PDF artifact) are audited where they are served.

use crate::access::{ensure_project_access, AccessNeed};
use crate::app_state::AppState;
use crate::audit::record_event;
use crate::http_response::ApiError;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::Json;
use uuid::Uuid;

#[derive(Clone, Copy, Debug, serde::Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub(crate) enum ClientExportFormat {
    Pdf,
}

#[derive(serde::Deserialize, utoipa::ToSchema)]
pub(crate) struct ProjectExportEventInput {
    pub format: ClientExportFormat,
}

pub(crate) async fn record_project_export(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<Uuid>,
    Json(input): Json<ProjectExportEventInput>,
) -> Result<StatusCode, ApiError> {
    let principal =
        ensure_project_access(&state.db, &headers, project_id, AccessNeed::Read).await?;
    let event_type = match input.format {
        ClientExportFormat::Pdf => "project.export.pdf",
    };
    record_event(
        &state.db,
        principal.user_id,
        event_type,
        serde_json::json!({"project_id": project_id, "reported_by": "client"}),
    )
    .await;
    Ok(StatusCode::NO_CONTENT)
}
