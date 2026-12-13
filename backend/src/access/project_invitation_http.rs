//! Naskah FSTI: HTTP handlers for email invitations and member removal.

use super::project_invitation::{
    self, InvitationOutcome, InviteError, ProjectInvitation, RemoveMemberError,
};
use super::{ensure_project_role, AccessNeed, ProjectPermission, ProjectRole};
use crate::app_state::AppState;
use crate::audit::record_event;
use crate::http_response::ApiError;
use crate::protocol::ApiErrorCode;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::Json;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Deserialize, utoipa::ToSchema)]
pub(crate) struct CreateProjectInvitationInput {
    pub email: String,
    pub permission: ProjectPermission,
}

#[derive(Serialize, utoipa::ToSchema)]
#[serde(tag = "status", rename_all = "snake_case")]
pub(crate) enum CreateProjectInvitationResponse {
    /// The address already had an account and now has the requested role.
    Granted { user_id: Uuid, role: ProjectRole },
    /// The address has no account yet; access is given at its first sign-in.
    Pending { invitation: ProjectInvitation },
}

fn email_domain(email: &str) -> Option<&str> {
    email.trim().rsplit_once('@').map(|(_, domain)| domain)
}

pub(crate) async fn create_project_invitation(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<Uuid>,
    Json(input): Json<CreateProjectInvitationInput>,
) -> Result<Json<CreateProjectInvitationResponse>, ApiError> {
    let actor = ensure_project_role(&state.db, &headers, project_id, AccessNeed::Manage).await?;
    let outcome = project_invitation::invite_to_project(
        &state.db,
        project_id,
        &input.email,
        input.permission,
        actor,
    )
    .await
    .map_err(|error| match error {
        InviteError::InvalidEmail => ApiError::new(
            StatusCode::BAD_REQUEST,
            ApiErrorCode::BadRequest,
            "Enter a valid email address",
        ),
        InviteError::DomainNotAllowed => ApiError::new(
            StatusCode::BAD_REQUEST,
            ApiErrorCode::BadRequest,
            "Only campus email addresses can be invited",
        ),
        InviteError::AlreadyOwner => ApiError::new(
            StatusCode::CONFLICT,
            ApiErrorCode::Conflict,
            "This person already owns the project",
        ),
        failure @ InviteError::Persistence(_) => ApiError::new(
            StatusCode::INTERNAL_SERVER_ERROR,
            ApiErrorCode::InternalError,
            "Failed to invite to the project",
        )
        .with_diagnostic("project invitation failed", failure),
    })?;
    let response = match outcome {
        InvitationOutcome::Granted { user_id, role } => {
            state.collaboration.access_changed(project_id).await;
            record_event(
                &state.db,
                Some(actor),
                "project.invitation.granted",
                serde_json::json!({
                    "project_id": project_id,
                    "target_user_id": user_id,
                    "role": role
                }),
            )
            .await;
            CreateProjectInvitationResponse::Granted { user_id, role }
        }
        InvitationOutcome::Pending(invitation) => {
            record_event(
                &state.db,
                Some(actor),
                "project.invitation.pending",
                serde_json::json!({
                    "project_id": project_id,
                    "invitation_id": invitation.id,
                    "email_domain": email_domain(&invitation.email),
                    "permission": invitation.permission
                }),
            )
            .await;
            CreateProjectInvitationResponse::Pending { invitation }
        }
    };
    Ok(Json(response))
}

pub(crate) async fn list_project_invitations(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<Uuid>,
) -> Result<Json<Vec<ProjectInvitation>>, ApiError> {
    ensure_project_role(&state.db, &headers, project_id, AccessNeed::Manage).await?;
    let invitations = project_invitation::list_project_invitations(&state.db, project_id)
        .await
        .map_err(|database_error| {
            ApiError::new(
                StatusCode::INTERNAL_SERVER_ERROR,
                ApiErrorCode::InternalError,
                "Failed to load project invitations",
            )
            .with_diagnostic("project invitation list failed", database_error)
        })?;
    Ok(Json(invitations))
}

pub(crate) async fn revoke_project_invitation(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, invitation_id)): Path<(Uuid, Uuid)>,
) -> Result<StatusCode, ApiError> {
    let actor = ensure_project_role(&state.db, &headers, project_id, AccessNeed::Manage).await?;
    let deleted =
        project_invitation::revoke_project_invitation(&state.db, project_id, invitation_id)
            .await
            .map_err(|database_error| {
                ApiError::new(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    ApiErrorCode::InternalError,
                    "Failed to revoke the invitation",
                )
                .with_diagnostic("project invitation revoke failed", database_error)
            })?;
    if !deleted {
        return Err(ApiError::new(
            StatusCode::NOT_FOUND,
            ApiErrorCode::NotFound,
            "Invitation not found",
        ));
    }
    record_event(
        &state.db,
        Some(actor),
        "project.invitation.revoke",
        serde_json::json!({"project_id": project_id, "invitation_id": invitation_id}),
    )
    .await;
    Ok(StatusCode::NO_CONTENT)
}

pub(crate) async fn remove_project_member(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, user_id)): Path<(Uuid, Uuid)>,
) -> Result<StatusCode, ApiError> {
    let actor = ensure_project_role(&state.db, &headers, project_id, AccessNeed::Manage).await?;
    project_invitation::remove_project_member(&state.db, project_id, user_id)
        .await
        .map_err(|error| match error {
            RemoveMemberError::NotFound => ApiError::new(
                StatusCode::NOT_FOUND,
                ApiErrorCode::NotFound,
                "Project member not found",
            ),
            RemoveMemberError::Owner => ApiError::new(
                StatusCode::CONFLICT,
                ApiErrorCode::Conflict,
                "The project owner cannot be removed",
            ),
            failure @ RemoveMemberError::Persistence(_) => ApiError::new(
                StatusCode::INTERNAL_SERVER_ERROR,
                ApiErrorCode::InternalError,
                "Failed to remove the project member",
            )
            .with_diagnostic("project member removal failed", failure),
        })?;
    state.collaboration.access_changed(project_id).await;
    record_event(
        &state.db,
        Some(actor),
        "project.member.remove",
        serde_json::json!({"project_id": project_id, "target_user_id": user_id}),
    )
    .await;
    Ok(StatusCode::NO_CONTENT)
}
