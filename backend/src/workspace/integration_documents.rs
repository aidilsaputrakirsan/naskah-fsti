//! Naskah FSTI: text documents written by integrations (e.g. a Zotero .bib).
//!
//! The caller has already checked the Write role. This applies the same rules
//! as a browser upsert: path policy, storage quota, the project content epoch,
//! and a collaboration notice so open editors reload the file.

use super::document_mutations::{self, UpsertDocumentByPathCommand};
use super::Document;
use crate::app_state::AppState;
use crate::collaboration::WorkspaceChange;
use crate::http_response::ApiError;
use crate::protocol::ApiErrorCode;
use axum::http::StatusCode;
use uuid::Uuid;

pub(crate) async fn write_integration_text_document(
    state: &AppState,
    project_id: Uuid,
    path: &str,
    content: String,
    actor_user_id: Uuid,
) -> Result<Document, ApiError> {
    let path = super::sanitize_project_path(path)?;
    if !super::is_document_text_path(&path) {
        return Err(ApiError::new(
            StatusCode::BAD_REQUEST,
            ApiErrorCode::BadRequest,
            "This file type cannot be written as text",
        ));
    }
    super::storage_quota::ensure_document_storage(
        &state.db,
        project_id,
        super::storage_quota::ReplacedDocument::Path(&path),
        content.len(),
    )
    .await?;
    let expected_content_epoch = super::project_content_epoch(&state.db, project_id)
        .await
        .map_err(|error| {
            ApiError::new(
                StatusCode::INTERNAL_SERVER_ERROR,
                ApiErrorCode::InternalError,
                "Failed to write the document",
            )
            .with_diagnostic("integration document epoch lookup failed", error)
        })?
        .ok_or_else(|| {
            ApiError::new(
                StatusCode::NOT_FOUND,
                ApiErrorCode::ProjectNotFound,
                "Project not found",
            )
        })?;
    let document = document_mutations::upsert_document_by_path(
        &state.db,
        UpsertDocumentByPathCommand {
            project_id,
            path,
            content,
            expected_content_epoch,
            actor_user_id: Some(actor_user_id),
            guest_display_name: None,
        },
    )
    .await?;
    state
        .collaboration
        .workspace_changed(
            project_id,
            WorkspaceChange::Document {
                path: document.path.clone(),
                document_id: document.id,
                collaboration_revision: document.collaboration_revision,
                change_sequence: document.change_sequence,
            },
        )
        .await;
    Ok(document)
}
