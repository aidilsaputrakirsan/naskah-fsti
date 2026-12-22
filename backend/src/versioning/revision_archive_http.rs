//! Naskah FSTI: HTTP edge for downloading a revision as a ZIP.

use super::revision_archive::{revision_archive, RevisionArchiveError};
use super::revision_transfer::RevisionTransferError;
use crate::access::{ensure_project_access, AccessNeed};
use crate::app_state::AppState;
use crate::http_response::ApiError;
use crate::protocol::ApiErrorCode;
use axum::body::Body;
use axum::extract::{Path, State};
use axum::http::{header, HeaderMap, StatusCode};
use axum::response::IntoResponse;
use uuid::Uuid;

pub(crate) async fn download_revision_archive(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, revision_id)): Path<(Uuid, String)>,
) -> Result<impl IntoResponse, ApiError> {
    let principal =
        ensure_project_access(&state.db, &headers, project_id, AccessNeed::Read).await?;
    let bytes = revision_archive(&state.db, &state.versioning, project_id, &revision_id).await?;
    crate::audit::record_event(
        &state.db,
        principal.user_id,
        "project.export.revision_zip",
        serde_json::json!({
            "project_id": project_id,
            "revision_id": revision_id,
            "size_bytes": bytes.len()
        }),
    )
    .await;
    let short_revision: String = revision_id.chars().take(8).collect();
    let mut response = axum::http::Response::new(Body::from(bytes));
    response.headers_mut().insert(
        header::CONTENT_TYPE,
        header::HeaderValue::from_static("application/zip"),
    );
    response.headers_mut().insert(
        header::CONTENT_DISPOSITION,
        header::HeaderValue::from_str(&format!(
            "attachment; filename=\"project-{project_id}-{short_revision}.zip\""
        ))
        .unwrap_or_else(|_| header::HeaderValue::from_static("attachment")),
    );
    Ok(response)
}

impl From<RevisionArchiveError> for ApiError {
    fn from(source: RevisionArchiveError) -> Self {
        match source {
            RevisionArchiveError::ProjectNotFound { .. } => ApiError::new(
                StatusCode::NOT_FOUND,
                ApiErrorCode::ProjectNotFound,
                "Project was not found",
            ),
            RevisionArchiveError::Read {
                source:
                    RevisionTransferError::InvalidRevisionId { .. }
                    | RevisionTransferError::RevisionNotFound { .. },
                ..
            } => ApiError::new(
                StatusCode::NOT_FOUND,
                ApiErrorCode::RevisionNotFound,
                "Revision was not found",
            ),
            failure => ApiError::new(
                StatusCode::SERVICE_UNAVAILABLE,
                ApiErrorCode::RevisionServiceUnavailable,
                "Revision service is unavailable",
            )
            .with_diagnostic("revision archive request failed", failure),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn unknown_revision_is_a_semantic_not_found() {
        let source = match git2::Oid::from_str("bukan-revisi") {
            Err(source) => source,
            Ok(_) => return,
        };
        let error = ApiError::from(RevisionArchiveError::Read {
            project_id: Uuid::nil(),
            source: RevisionTransferError::InvalidRevisionId { source },
        });
        assert_eq!(error.status(), StatusCode::NOT_FOUND);
        assert_eq!(error.code(), ApiErrorCode::RevisionNotFound);
    }
}
