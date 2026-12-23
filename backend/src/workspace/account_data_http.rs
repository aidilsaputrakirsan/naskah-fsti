//! Naskah FSTI: project deletion, account deletion, and "download all my data".

use super::project_archive::capture_current_project_archive;
use super::project_deletion::{delete_project_permanently, owned_project_ids, DeleteProjectError};
use super::storage_quota;
use crate::access::{
    account_summary, delete_account, ensure_project_role, required_request_user_id,
    user_is_last_site_admin, AccessNeed, CampusRole,
};
use crate::app_state::AppState;
use crate::audit::{events_by_actor, record_event};
use crate::http_response::ApiError;
use crate::protocol::ApiErrorCode;
use axum::body::Body;
use axum::extract::{Path, State};
use axum::http::{header, HeaderMap, HeaderValue, StatusCode};
use axum::response::IntoResponse;
use axum::Json;
use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::{PgPool, Row};
use std::io::{Seek, SeekFrom, Write};
use tokio::io::AsyncReadExt;
use uuid::Uuid;

const MAX_EXPORTED_EVENTS: i64 = 10_000;
const STREAM_CHUNK_BYTES: usize = 64 * 1024;

fn internal(message: &'static str, diagnostic: impl std::fmt::Display) -> ApiError {
    ApiError::new(
        StatusCode::INTERNAL_SERVER_ERROR,
        ApiErrorCode::InternalError,
        message,
    )
    .with_diagnostic(message, diagnostic.to_string())
}

impl From<DeleteProjectError> for ApiError {
    fn from(error: DeleteProjectError) -> Self {
        match error {
            DeleteProjectError::NotFound(_) => ApiError::new(
                StatusCode::NOT_FOUND,
                ApiErrorCode::ProjectNotFound,
                "Project was not found",
            ),
            failure @ DeleteProjectError::Persistence(_) => {
                internal("Failed to delete the project", failure)
            }
        }
    }
}

/// Deletes a project and everything stored for it. Owner only, and only from
/// the owner's trash.
pub(crate) async fn delete_project(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<Uuid>,
) -> Result<StatusCode, ApiError> {
    let actor = ensure_project_role(&state.db, &headers, project_id, AccessNeed::Manage).await?;
    // Naskah FSTI: only a project already in the owner's trash can be deleted
    // for good, so one mis-click in the project list cannot destroy it.
    if !super::project_trash_state::is_project_trashed_by(&state.db, project_id, actor)
        .await
        .map_err(|error| internal("Failed to check the trash", error))?
    {
        return Err(ApiError::new(
            StatusCode::CONFLICT,
            ApiErrorCode::Conflict,
            "Move the project to the trash before deleting it permanently",
        ));
    }
    let deleted =
        delete_project_permanently(&state.db, &state.collaboration, &state.data_dir, project_id)
            .await?;
    record_event(
        &state.db,
        Some(actor),
        "project.delete",
        serde_json::json!({
            "project_id": deleted.project_id,
            "name": deleted.name,
            "queued_objects": deleted.queued_objects
        }),
    )
    .await;
    Ok(StatusCode::NO_CONTENT)
}

#[derive(serde::Deserialize, utoipa::ToSchema)]
pub(crate) struct DeleteAccountInput {
    /// The account's email address, typed again to confirm.
    pub confirm_email: String,
}

/// Deletes the caller's account and every project it owns.
pub(crate) async fn delete_my_account(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(input): Json<DeleteAccountInput>,
) -> Result<StatusCode, ApiError> {
    let user_id = required_request_user_id(&state.db, &headers).await?;
    let account = account_summary(&state.db, user_id)
        .await
        .map_err(|error| internal("Failed to load the account", error))?
        .ok_or_else(|| {
            ApiError::new(
                StatusCode::NOT_FOUND,
                ApiErrorCode::NotFound,
                "Account not found",
            )
        })?;
    if !input
        .confirm_email
        .trim()
        .eq_ignore_ascii_case(account.email.trim())
    {
        return Err(ApiError::new(
            StatusCode::BAD_REQUEST,
            ApiErrorCode::BadRequest,
            "Type your email address exactly to confirm",
        ));
    }
    if user_is_last_site_admin(&state.db, user_id)
        .await
        .map_err(|error| internal("Failed to check administrators", error))?
    {
        return Err(ApiError::new(
            StatusCode::CONFLICT,
            ApiErrorCode::Conflict,
            "Make another account a faculty administrator before deleting this one",
        ));
    }
    let projects = owned_project_ids(&state.db, user_id)
        .await
        .map_err(|error| internal("Failed to list the account's projects", error))?;
    for project_id in &projects {
        match delete_project_permanently(
            &state.db,
            &state.collaboration,
            &state.data_dir,
            *project_id,
        )
        .await
        {
            Ok(_) | Err(DeleteProjectError::NotFound(_)) => {}
            Err(failure) => return Err(failure.into()),
        }
    }
    delete_account(&state.db, user_id)
        .await
        .map_err(|error| internal("Failed to delete the account", error))?;
    // The account is gone, so the event has no actor; the id stays as a value.
    record_event(
        &state.db,
        None,
        "account.delete",
        serde_json::json!({"user_id": user_id, "deleted_projects": projects.len()}),
    )
    .await;
    Ok(StatusCode::NO_CONTENT)
}

#[derive(Serialize)]
struct ExportedAccount {
    user_id: Uuid,
    email: String,
    display_name: String,
    campus_role: Option<CampusRole>,
    created_at: DateTime<Utc>,
    storage: storage_quota::StorageUsage,
    exported_at: DateTime<Utc>,
}

#[derive(Serialize)]
struct ExportedProject {
    project_id: Uuid,
    name: String,
    created_at: DateTime<Utc>,
    role: String,
    archive: Option<String>,
}

async fn accessible_projects(
    db: &PgPool,
    user_id: Uuid,
) -> Result<Vec<ExportedProject>, sqlx::Error> {
    let rows = sqlx::query(
        "select p.id, p.name, p.created_at, r.role
         from project_roles r
         join projects p on p.id = r.project_id
         where r.user_id = $1
         order by p.created_at",
    )
    .bind(user_id)
    .fetch_all(db)
    .await?;
    Ok(rows
        .into_iter()
        .map(|row| ExportedProject {
            project_id: row.get("id"),
            name: row.get("name"),
            created_at: row.get("created_at"),
            role: row.get("role"),
            archive: None,
        })
        .collect())
}

fn archive_entry_name(project: &ExportedProject) -> String {
    let slug: String = project
        .name
        .chars()
        .map(|character| {
            if character.is_alphanumeric() {
                character.to_ascii_lowercase()
            } else {
                '-'
            }
        })
        .collect::<String>()
        .split('-')
        .filter(|part| !part.is_empty())
        .collect::<Vec<_>>()
        .join("-");
    let slug: String = slug.chars().take(60).collect();
    let short_id: String = project
        .project_id
        .simple()
        .to_string()
        .chars()
        .take(8)
        .collect();
    if slug.is_empty() {
        format!("projects/{short_id}.zip")
    } else {
        format!("projects/{slug}-{short_id}.zip")
    }
}

const EXPORT_README: &str = "Naskah FSTI ITK - ekspor data\n\
\n\
account.json   Data akun dan pemakaian penyimpanan Anda.\n\
projects.json  Semua proyek yang bisa Anda buka, beserta peran Anda.\n\
projects/      Berkas terkini setiap proyek milik Anda, satu ZIP per proyek.\n\
activity.json  Tindakan yang tercatat di log audit atas nama akun Anda.\n\
comments.json  Komentar yang Anda tulis, termasuk di proyek orang lain.\n\
\n\
Proyek milik orang lain hanya didaftar, tidak disertakan; minta salinannya ke pemiliknya.\n";

/// Streams a ZIP with the caller's account details, a list of the projects
/// they can open, a ZIP of every project they own, and their audit history.
pub(crate) async fn export_my_data(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<impl IntoResponse, ApiError> {
    let user_id = required_request_user_id(&state.db, &headers).await?;
    let account = account_summary(&state.db, user_id)
        .await
        .map_err(|error| internal("Failed to load the account", error))?
        .ok_or_else(|| {
            ApiError::new(
                StatusCode::NOT_FOUND,
                ApiErrorCode::NotFound,
                "Account not found",
            )
        })?;
    let storage = storage_quota::storage_usage(&state.db, user_id)
        .await
        .map_err(|error| internal("Failed to load storage usage", error))?;
    let mut projects = accessible_projects(&state.db, user_id)
        .await
        .map_err(|error| internal("Failed to list projects", error))?;
    let activity = events_by_actor(&state.db, user_id, MAX_EXPORTED_EVENTS)
        .await
        .map_err(|error| internal("Failed to load activity", error))?;
    let authored_comments = super::comments::list_authored_comments(&state.db, user_id)
        .await
        .map_err(|error| internal("Failed to load comments", error))?;

    // Build the ZIP in an anonymous temporary file, so a large export never has
    // to fit in memory; the file disappears when it is dropped.
    let file = tempfile::tempfile_in(&state.data_dir)
        .or_else(|_| tempfile::tempfile())
        .map_err(|error| internal("Failed to prepare the export", error))?;
    let mut zip = zip::ZipWriter::new(file);
    let deflated = zip::write::SimpleFileOptions::default()
        .compression_method(zip::CompressionMethod::Deflated);
    let stored =
        zip::write::SimpleFileOptions::default().compression_method(zip::CompressionMethod::Stored);
    let zip_error = |error: &dyn std::fmt::Display| internal("Failed to write the export", error);

    for project in projects
        .iter_mut()
        .filter(|project| project.role == "Owner")
    {
        let bytes = capture_current_project_archive(
            &state.db,
            state.storage.as_ref(),
            &state.collaboration,
            project.project_id,
        )
        .await?;
        let entry = archive_entry_name(project);
        zip.start_file(entry.as_str(), stored)
            .map_err(|error| zip_error(&error))?;
        zip.write_all(&bytes).map_err(|error| zip_error(&error))?;
        project.archive = Some(entry);
    }
    let account_json = ExportedAccount {
        user_id,
        email: account.email.clone(),
        display_name: account.display_name,
        campus_role: account.campus_role,
        created_at: account.created_at,
        storage,
        exported_at: Utc::now(),
    };
    for (name, value) in [
        (
            "account.json",
            serde_json::to_vec_pretty(&account_json).map_err(|error| zip_error(&error))?,
        ),
        (
            "projects.json",
            serde_json::to_vec_pretty(&projects).map_err(|error| zip_error(&error))?,
        ),
        (
            "activity.json",
            serde_json::to_vec_pretty(&activity).map_err(|error| zip_error(&error))?,
        ),
        (
            "comments.json",
            serde_json::to_vec_pretty(&authored_comments).map_err(|error| zip_error(&error))?,
        ),
        ("README.txt", EXPORT_README.as_bytes().to_vec()),
    ] {
        zip.start_file(name, deflated)
            .map_err(|error| zip_error(&error))?;
        zip.write_all(&value).map_err(|error| zip_error(&error))?;
    }
    let mut file = zip.finish().map_err(|error| zip_error(&error))?;
    let size = file
        .seek(SeekFrom::End(0))
        .and_then(|size| file.seek(SeekFrom::Start(0)).map(|_| size))
        .map_err(|error| zip_error(&error))?;

    record_event(
        &state.db,
        Some(user_id),
        "account.data_export",
        serde_json::json!({
            "owned_projects": projects.iter().filter(|project| project.archive.is_some()).count(),
            "size_bytes": size
        }),
    )
    .await;

    let file = tokio::fs::File::from_std(file);
    let stream = futures::stream::unfold(file, |mut file| async move {
        let mut buffer = vec![0_u8; STREAM_CHUNK_BYTES];
        match file.read(&mut buffer).await {
            Ok(0) => None,
            Ok(read) => {
                buffer.truncate(read);
                Some((Ok::<_, std::io::Error>(buffer), file))
            }
            Err(error) => Some((Err(error), file)),
        }
    });
    let mut response = axum::http::Response::new(Body::from_stream(stream));
    let headers = response.headers_mut();
    headers.insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("application/zip"),
    );
    headers.insert(header::CONTENT_LENGTH, HeaderValue::from(size));
    headers.insert(
        header::CONTENT_DISPOSITION,
        HeaderValue::from_static("attachment; filename=\"naskah-fsti-data-saya.zip\""),
    );
    headers.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    Ok(response)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn project(name: &str) -> ExportedProject {
        ExportedProject {
            project_id: Uuid::from_u128(0xabcd_ef01_0000_0000_0000_0000_0000_0001),
            name: name.to_string(),
            created_at: Utc::now(),
            role: String::from("Owner"),
            archive: None,
        }
    }

    #[test]
    fn archive_names_are_safe_paths() {
        assert_eq!(
            archive_entry_name(&project("Proposal Hibah 2027")),
            "projects/proposal-hibah-2027-abcdef01.zip"
        );
        assert_eq!(
            archive_entry_name(&project("../../etc/passwd")),
            "projects/etc-passwd-abcdef01.zip"
        );
        assert_eq!(archive_entry_name(&project("///")), "projects/abcdef01.zip");
    }
}
