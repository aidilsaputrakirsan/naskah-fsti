//! Naskah FSTI: HTTP transport for personal project tags.

use super::project_tags::{
    create_tag, delete_tag, list_tags, set_tag_on_projects, update_tag, ProjectTag,
    ProjectTagColor, ProjectTagError,
};
use crate::access::{ensure_project_role_for_user, required_request_user_id, AccessNeed};
use crate::app_state::AppState;
use crate::http_response::ApiError;
use crate::protocol::ApiErrorCode;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::Json;
use uuid::Uuid;

/// Most projects one request may tag or untag.
const MAX_PROJECTS_PER_ASSIGNMENT: usize = 500;

#[derive(serde::Serialize, utoipa::ToSchema)]
pub(crate) struct ProjectTagListResponse {
    pub tags: Vec<ProjectTag>,
}

#[derive(serde::Deserialize, utoipa::ToSchema)]
pub(crate) struct ProjectTagInput {
    pub name: String,
    pub color: ProjectTagColor,
}

#[derive(serde::Deserialize, utoipa::ToSchema)]
pub(crate) struct UpdateProjectTagAssignmentInput {
    pub project_ids: Vec<Uuid>,
    pub assigned: bool,
}

impl From<ProjectTagError> for ApiError {
    fn from(error: ProjectTagError) -> Self {
        match error {
            ProjectTagError::InvalidName => ApiError::new(
                StatusCode::BAD_REQUEST,
                ApiErrorCode::BadRequest,
                "Tag names need 1 to 40 characters",
            ),
            ProjectTagError::Duplicate => ApiError::new(
                StatusCode::CONFLICT,
                ApiErrorCode::Conflict,
                "You already have a tag with this name",
            ),
            ProjectTagError::TooMany => ApiError::new(
                StatusCode::CONFLICT,
                ApiErrorCode::Conflict,
                "You have reached the maximum number of tags",
            ),
            ProjectTagError::NotFound => ApiError::new(
                StatusCode::NOT_FOUND,
                ApiErrorCode::NotFound,
                "Tag not found",
            ),
            failure @ ProjectTagError::Persistence(_) => ApiError::new(
                StatusCode::INTERNAL_SERVER_ERROR,
                ApiErrorCode::InternalError,
                "Failed to save the tag",
            )
            .with_diagnostic("Failed to save the tag", failure.to_string()),
        }
    }
}

pub(crate) async fn list_project_tags(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<ProjectTagListResponse>, ApiError> {
    let user_id = required_request_user_id(&state.db, &headers).await?;
    let tags = list_tags(&state.db, user_id)
        .await
        .map_err(ProjectTagError::Persistence)?;
    Ok(Json(ProjectTagListResponse { tags }))
}

pub(crate) async fn create_project_tag(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(input): Json<ProjectTagInput>,
) -> Result<Json<ProjectTag>, ApiError> {
    let user_id = required_request_user_id(&state.db, &headers).await?;
    Ok(Json(
        create_tag(&state.db, user_id, &input.name, input.color).await?,
    ))
}

pub(crate) async fn update_project_tag(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(tag_id): Path<Uuid>,
    Json(input): Json<ProjectTagInput>,
) -> Result<Json<ProjectTag>, ApiError> {
    let user_id = required_request_user_id(&state.db, &headers).await?;
    Ok(Json(
        update_tag(&state.db, user_id, tag_id, &input.name, input.color).await?,
    ))
}

pub(crate) async fn delete_project_tag(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(tag_id): Path<Uuid>,
) -> Result<StatusCode, ApiError> {
    let user_id = required_request_user_id(&state.db, &headers).await?;
    delete_tag(&state.db, user_id, tag_id).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Tags or untags several projects; every one must be readable by the caller.
pub(crate) async fn update_project_tag_assignment(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(tag_id): Path<Uuid>,
    Json(input): Json<UpdateProjectTagAssignmentInput>,
) -> Result<StatusCode, ApiError> {
    let user_id = required_request_user_id(&state.db, &headers).await?;
    let mut project_ids = input.project_ids;
    project_ids.sort_unstable();
    project_ids.dedup();
    if project_ids.len() > MAX_PROJECTS_PER_ASSIGNMENT {
        return Err(ApiError::new(
            StatusCode::BAD_REQUEST,
            ApiErrorCode::BadRequest,
            "Too many projects in one request",
        ));
    }
    for project_id in &project_ids {
        ensure_project_role_for_user(&state.db, user_id, *project_id, AccessNeed::Read).await?;
    }
    set_tag_on_projects(&state.db, user_id, tag_id, &project_ids, input.assigned).await?;
    Ok(StatusCode::NO_CONTENT)
}
