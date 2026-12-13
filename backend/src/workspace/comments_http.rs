//! Naskah FSTI: HTTP handlers for line comment threads.
//!
//! Any signed-in project member, read-only reviewers included, may read and
//! write comments. Share-link guests without an account may not. Audit events
//! carry ids only, never the comment text.

use super::comments::{
    self, CommentInputError, CommentRecord, CommentViewer, NewComment, ProjectComment,
    ProjectCommentListResponse, MAX_PROJECT_COMMENTS,
};
use super::sanitize_project_path;
use crate::access::{
    ensure_project_role, ensure_project_role_for_user, list_user_identities, AccessNeed,
    ProjectAuthorizationError,
};
use crate::app_state::AppState;
use crate::audit::record_event;
use crate::http_response::ApiError;
use crate::protocol::ApiErrorCode;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::Json;
use serde::Deserialize;
use sqlx::PgPool;
use std::collections::HashMap;
use uuid::Uuid;

#[derive(Deserialize, utoipa::ToSchema)]
pub(crate) struct CreateProjectCommentInput {
    pub document_path: String,
    /// 1-based line number in the document.
    pub line_number: i32,
    /// Text of the line when the comment was written, used to find it again.
    pub quoted_text: Option<String>,
    pub body: String,
}

#[derive(Deserialize, utoipa::ToSchema)]
pub(crate) struct CommentBodyInput {
    pub body: String,
}

#[derive(Deserialize, utoipa::ToSchema)]
pub(crate) struct UpdateCommentResolutionInput {
    pub resolved: bool,
}

fn storage_error(error: sqlx::Error, message: &'static str) -> ApiError {
    ApiError::new(
        StatusCode::INTERNAL_SERVER_ERROR,
        ApiErrorCode::InternalError,
        message,
    )
    .with_diagnostic("project comment storage failed", error)
}

fn input_error(error: CommentInputError) -> ApiError {
    let message = match error {
        CommentInputError::EmptyBody => "Write a comment first",
        CommentInputError::BodyTooLong => "The comment is too long",
        CommentInputError::InvalidLine => "The line number is not valid",
    };
    ApiError::new(StatusCode::BAD_REQUEST, ApiErrorCode::BadRequest, message)
}

fn not_found() -> ApiError {
    ApiError::new(
        StatusCode::NOT_FOUND,
        ApiErrorCode::NotFound,
        "Comment not found",
    )
}

fn forbidden(message: &'static str) -> ApiError {
    ApiError::new(StatusCode::FORBIDDEN, ApiErrorCode::Forbidden, message)
}

async fn has_role(
    db: &PgPool,
    user_id: Uuid,
    project_id: Uuid,
    need: AccessNeed,
) -> Result<bool, ApiError> {
    match ensure_project_role_for_user(db, user_id, project_id, need).await {
        Ok(()) => Ok(true),
        Err(ProjectAuthorizationError::PermissionDenied) => Ok(false),
        Err(error) => Err(error.into()),
    }
}

async fn comment_viewer(
    state: &AppState,
    headers: &HeaderMap,
    project_id: Uuid,
) -> Result<CommentViewer, ApiError> {
    let user_id = ensure_project_role(&state.db, headers, project_id, AccessNeed::Read).await?;
    Ok(CommentViewer {
        user_id,
        can_write: has_role(&state.db, user_id, project_id, AccessNeed::Write).await?,
        can_manage: has_role(&state.db, user_id, project_id, AccessNeed::Manage).await?,
    })
}

async fn present(
    db: &PgPool,
    records: Vec<CommentRecord>,
    viewer: CommentViewer,
) -> Result<Vec<ProjectComment>, ApiError> {
    let mut user_ids: Vec<Uuid> = records
        .iter()
        .flat_map(|record| [record.actor_user_id, record.resolved_by])
        .flatten()
        .collect();
    user_ids.sort_unstable();
    user_ids.dedup();
    let names: HashMap<Uuid, String> = list_user_identities(db, &user_ids)
        .await
        .map_err(|error| {
            ApiError::new(
                StatusCode::INTERNAL_SERVER_ERROR,
                ApiErrorCode::InternalError,
                "Failed to load comment authors",
            )
            .with_diagnostic("comment author lookup failed", error)
        })?
        .into_iter()
        .map(|identity| (identity.id, identity.display_name))
        .collect();
    Ok(comments::present(records, viewer, &names))
}

async fn present_one(
    db: &PgPool,
    record: CommentRecord,
    viewer: CommentViewer,
    root_author: Option<Uuid>,
) -> Result<ProjectComment, ApiError> {
    let is_root = record.parent_id.is_none();
    let mut comment = present(db, vec![record], viewer)
        .await?
        .into_iter()
        .next()
        .ok_or_else(not_found)?;
    comment.can_resolve = is_root && viewer.may_resolve(root_author);
    Ok(comment)
}

async fn ensure_room_for_comment(db: &PgPool, project_id: Uuid) -> Result<(), ApiError> {
    let count = comments::count_comments(db, project_id)
        .await
        .map_err(|error| storage_error(error, "Failed to save the comment"))?;
    if count >= MAX_PROJECT_COMMENTS {
        return Err(ApiError::new(
            StatusCode::CONFLICT,
            ApiErrorCode::Conflict,
            "This project has reached the comment limit. Delete resolved threads first",
        ));
    }
    Ok(())
}

pub(crate) async fn list_project_comments(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<Uuid>,
) -> Result<Json<ProjectCommentListResponse>, ApiError> {
    let viewer = comment_viewer(&state, &headers, project_id).await?;
    let records = comments::list_comments(&state.db, project_id)
        .await
        .map_err(|error| storage_error(error, "Failed to load comments"))?;
    Ok(Json(ProjectCommentListResponse {
        comments: present(&state.db, records, viewer).await?,
    }))
}

pub(crate) async fn create_project_comment(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<Uuid>,
    Json(input): Json<CreateProjectCommentInput>,
) -> Result<Json<ProjectComment>, ApiError> {
    let viewer = comment_viewer(&state, &headers, project_id).await?;
    let body = comments::normalize_body(&input.body).map_err(input_error)?;
    let line_number = comments::validate_line(input.line_number).map_err(input_error)?;
    let document_path = sanitize_project_path(&input.document_path)?;
    let quoted_text = comments::normalize_quote(input.quoted_text.as_deref());
    let exists = comments::document_exists(&state.db, project_id, &document_path)
        .await
        .map_err(|error| storage_error(error, "Failed to save the comment"))?;
    if !exists {
        return Err(ApiError::new(
            StatusCode::NOT_FOUND,
            ApiErrorCode::NotFound,
            "Only text documents in this project can be commented on",
        ));
    }
    ensure_room_for_comment(&state.db, project_id).await?;
    let record = comments::insert_comment(
        &state.db,
        &NewComment {
            project_id,
            parent_id: None,
            actor_user_id: viewer.user_id,
            body: &body,
            document_path: Some(&document_path),
            line_number: Some(line_number),
            quoted_text: quoted_text.as_deref(),
        },
    )
    .await
    .map_err(|error| storage_error(error, "Failed to save the comment"))?;
    record_event(
        &state.db,
        Some(viewer.user_id),
        "comment.thread.create",
        serde_json::json!({"project_id": project_id, "comment_id": record.id}),
    )
    .await;
    Ok(Json(
        present_one(&state.db, record, viewer, Some(viewer.user_id)).await?,
    ))
}

pub(crate) async fn reply_project_comment(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, comment_id)): Path<(Uuid, Uuid)>,
    Json(input): Json<CommentBodyInput>,
) -> Result<Json<ProjectComment>, ApiError> {
    let viewer = comment_viewer(&state, &headers, project_id).await?;
    let body = comments::normalize_body(&input.body).map_err(input_error)?;
    let parent = comments::find_comment(&state.db, project_id, comment_id)
        .await
        .map_err(|error| storage_error(error, "Failed to save the reply"))?
        .ok_or_else(not_found)?;
    // Replies always attach to the thread root.
    let root_id = parent.parent_id.unwrap_or(parent.id);
    ensure_room_for_comment(&state.db, project_id).await?;
    let record = comments::insert_comment(
        &state.db,
        &NewComment {
            project_id,
            parent_id: Some(root_id),
            actor_user_id: viewer.user_id,
            body: &body,
            document_path: None,
            line_number: None,
            quoted_text: None,
        },
    )
    .await
    .map_err(|error| storage_error(error, "Failed to save the reply"))?;
    record_event(
        &state.db,
        Some(viewer.user_id),
        "comment.reply.create",
        serde_json::json!({
            "project_id": project_id,
            "comment_id": record.id,
            "thread_id": root_id
        }),
    )
    .await;
    Ok(Json(present_one(&state.db, record, viewer, None).await?))
}

pub(crate) async fn update_project_comment(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, comment_id)): Path<(Uuid, Uuid)>,
    Json(input): Json<CommentBodyInput>,
) -> Result<Json<ProjectComment>, ApiError> {
    let viewer = comment_viewer(&state, &headers, project_id).await?;
    let body = comments::normalize_body(&input.body).map_err(input_error)?;
    let existing = comments::find_comment(&state.db, project_id, comment_id)
        .await
        .map_err(|error| storage_error(error, "Failed to update the comment"))?
        .ok_or_else(not_found)?;
    if !viewer.may_edit(existing.actor_user_id) {
        return Err(forbidden("Only the author can edit this comment"));
    }
    let record = comments::update_body(&state.db, project_id, comment_id, &body)
        .await
        .map_err(|error| storage_error(error, "Failed to update the comment"))?
        .ok_or_else(not_found)?;
    let root_author = if record.parent_id.is_none() {
        record.actor_user_id
    } else {
        None
    };
    Ok(Json(
        present_one(&state.db, record, viewer, root_author).await?,
    ))
}

pub(crate) async fn resolve_project_comment(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, comment_id)): Path<(Uuid, Uuid)>,
    Json(input): Json<UpdateCommentResolutionInput>,
) -> Result<Json<ProjectComment>, ApiError> {
    let viewer = comment_viewer(&state, &headers, project_id).await?;
    let existing = comments::find_comment(&state.db, project_id, comment_id)
        .await
        .map_err(|error| storage_error(error, "Failed to update the thread"))?
        .ok_or_else(not_found)?;
    if existing.parent_id.is_some() {
        return Err(ApiError::new(
            StatusCode::BAD_REQUEST,
            ApiErrorCode::BadRequest,
            "Only a thread can be resolved, not a single reply",
        ));
    }
    if !viewer.may_resolve(existing.actor_user_id) {
        return Err(forbidden(
            "Only the thread author or a project editor can resolve this thread",
        ));
    }
    let resolved_by = input.resolved.then_some(viewer.user_id);
    let record = comments::set_resolution(&state.db, project_id, comment_id, resolved_by)
        .await
        .map_err(|error| storage_error(error, "Failed to update the thread"))?
        .ok_or_else(not_found)?;
    record_event(
        &state.db,
        Some(viewer.user_id),
        if input.resolved {
            "comment.thread.resolve"
        } else {
            "comment.thread.reopen"
        },
        serde_json::json!({"project_id": project_id, "comment_id": comment_id}),
    )
    .await;
    let root_author = record.actor_user_id;
    Ok(Json(
        present_one(&state.db, record, viewer, root_author).await?,
    ))
}

pub(crate) async fn delete_project_comment(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, comment_id)): Path<(Uuid, Uuid)>,
) -> Result<StatusCode, ApiError> {
    let viewer = comment_viewer(&state, &headers, project_id).await?;
    let existing = comments::find_comment(&state.db, project_id, comment_id)
        .await
        .map_err(|error| storage_error(error, "Failed to delete the comment"))?
        .ok_or_else(not_found)?;
    if !viewer.may_delete(existing.actor_user_id) {
        return Err(forbidden(
            "Only the author or a project manager can delete this comment",
        ));
    }
    if !comments::delete_comment(&state.db, project_id, comment_id)
        .await
        .map_err(|error| storage_error(error, "Failed to delete the comment"))?
    {
        return Err(not_found());
    }
    record_event(
        &state.db,
        Some(viewer.user_id),
        "comment.delete",
        serde_json::json!({
            "project_id": project_id,
            "comment_id": comment_id,
            "thread": existing.parent_id.is_none()
        }),
    )
    .await;
    Ok(StatusCode::NO_CONTENT)
}
