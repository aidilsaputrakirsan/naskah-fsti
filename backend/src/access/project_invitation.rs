//! Naskah FSTI: inviting people to a project by email address, and removing
//! direct members.
//!
//! An invitation to an address that already has an account becomes a project
//! role at once. Otherwise it is stored as pending and claimed the first time
//! that address signs in through a verified identity provider (see
//! [`claim_pending_invitations`]). Local password accounts never claim pending
//! invitations, because their email address is not verified.

use super::campus_policy::{current_policy, DomainDecision};
use super::grant_persistence::advance_project_access_epoch;
use super::{ProjectPermission, ProjectRole};
use chrono::{DateTime, Utc};
use sqlx::{PgConnection, PgPool, Row};
use thiserror::Error;
use uuid::Uuid;

const MAX_EMAIL_LENGTH: usize = 254;

#[derive(Clone, Debug, serde::Serialize, utoipa::ToSchema)]
pub(crate) struct ProjectInvitation {
    pub id: Uuid,
    pub project_id: Uuid,
    pub email: String,
    pub permission: ProjectPermission,
    pub invited_by: Option<Uuid>,
    pub created_at: DateTime<Utc>,
}

#[derive(Clone, Debug)]
pub(crate) enum InvitationOutcome {
    Granted { user_id: Uuid, role: ProjectRole },
    Pending(ProjectInvitation),
}

#[derive(Debug, Error)]
pub(crate) enum InviteError {
    #[error("the email address is not valid")]
    InvalidEmail,
    #[error("the email domain is not allowed to sign in")]
    DomainNotAllowed,
    #[error("the invited user already owns the project")]
    AlreadyOwner,
    #[error("project invitation failed")]
    Persistence(#[from] sqlx::Error),
}

#[derive(Debug, Error)]
pub(crate) enum RemoveMemberError {
    #[error("the user has no direct role on the project")]
    NotFound,
    #[error("the project owner cannot be removed")]
    Owner,
    #[error("project member removal failed")]
    Persistence(#[from] sqlx::Error),
}

/// Trims and lowercases an email address, refusing anything that is not a
/// single `local@domain.tld` address.
pub(crate) fn normalize_invitation_email(input: &str) -> Option<String> {
    let email = input.trim().to_lowercase();
    if email.is_empty() || email.len() > MAX_EMAIL_LENGTH {
        return None;
    }
    if email
        .chars()
        .any(|character| character.is_whitespace() || character.is_control())
    {
        return None;
    }
    let (local, domain) = email.split_once('@')?;
    if local.is_empty() || domain.contains('@') {
        return None;
    }
    let (host, tld) = domain.rsplit_once('.')?;
    if host.is_empty() || tld.is_empty() || domain.starts_with('.') || domain.contains("..") {
        return None;
    }
    Some(email)
}

fn role_permission(role: ProjectRole) -> ProjectPermission {
    match role {
        ProjectRole::ReadWrite | ProjectRole::Owner => ProjectPermission::Write,
        ProjectRole::ReadOnly => ProjectPermission::Read,
    }
}

pub(crate) async fn invite_to_project(
    db: &PgPool,
    project_id: Uuid,
    raw_email: &str,
    permission: ProjectPermission,
    invited_by: Uuid,
) -> Result<InvitationOutcome, InviteError> {
    let email = normalize_invitation_email(raw_email).ok_or(InviteError::InvalidEmail)?;
    if matches!(current_policy().decide(&email), DomainDecision::Rejected) {
        return Err(InviteError::DomainNotAllowed);
    }
    let role = permission.project_role();
    let now = Utc::now();
    let mut transaction = db.begin().await?;
    let existing_user: Option<Uuid> = sqlx::query_scalar(
        "select id from users where lower(email) = $1 order by created_at asc limit 1",
    )
    .bind(&email)
    .fetch_optional(&mut *transaction)
    .await?;
    let outcome = match existing_user {
        Some(user_id) => {
            advance_project_access_epoch(&mut transaction, project_id).await?;
            let current: Option<ProjectRole> = sqlx::query_scalar(
                "select role from project_roles where project_id = $1 and user_id = $2",
            )
            .bind(project_id)
            .bind(user_id)
            .fetch_optional(&mut *transaction)
            .await?;
            if current == Some(ProjectRole::Owner) {
                return Err(InviteError::AlreadyOwner);
            }
            sqlx::query(
                "insert into project_roles (project_id, user_id, role, granted_at, source)
                 values ($1, $2, $3, $4, 'direct_role')
                 on conflict (project_id, user_id) do update
                 set role = excluded.role,
                     granted_at = excluded.granted_at,
                     source = excluded.source",
            )
            .bind(project_id)
            .bind(user_id)
            .bind(role)
            .bind(now)
            .execute(&mut *transaction)
            .await?;
            sqlx::query("delete from project_invitations where project_id = $1 and email = $2")
                .bind(project_id)
                .bind(&email)
                .execute(&mut *transaction)
                .await?;
            InvitationOutcome::Granted { user_id, role }
        }
        None => {
            let row = sqlx::query(
                "insert into project_invitations
                   (id, project_id, email, role, invited_by, created_at)
                 values ($1, $2, $3, $4, $5, $6)
                 on conflict (project_id, email) do update
                 set role = excluded.role,
                     invited_by = excluded.invited_by,
                     created_at = excluded.created_at
                 returning id, project_id, email, role, invited_by, created_at",
            )
            .bind(Uuid::new_v4())
            .bind(project_id)
            .bind(&email)
            .bind(role)
            .bind(invited_by)
            .bind(now)
            .fetch_one(&mut *transaction)
            .await?;
            InvitationOutcome::Pending(invitation_from_row(&row))
        }
    };
    transaction.commit().await?;
    Ok(outcome)
}

fn invitation_from_row(row: &sqlx::postgres::PgRow) -> ProjectInvitation {
    ProjectInvitation {
        id: row.get("id"),
        project_id: row.get("project_id"),
        email: row.get("email"),
        permission: role_permission(row.get("role")),
        invited_by: row.get("invited_by"),
        created_at: row.get("created_at"),
    }
}

pub(crate) async fn list_project_invitations(
    db: &PgPool,
    project_id: Uuid,
) -> Result<Vec<ProjectInvitation>, sqlx::Error> {
    let rows = sqlx::query(
        "select id, project_id, email, role, invited_by, created_at
         from project_invitations
         where project_id = $1
         order by created_at desc",
    )
    .bind(project_id)
    .fetch_all(db)
    .await?;
    Ok(rows.iter().map(invitation_from_row).collect())
}

/// Returns whether a pending invitation was deleted.
pub(crate) async fn revoke_project_invitation(
    db: &PgPool,
    project_id: Uuid,
    invitation_id: Uuid,
) -> Result<bool, sqlx::Error> {
    let result = sqlx::query("delete from project_invitations where project_id = $1 and id = $2")
        .bind(project_id)
        .bind(invitation_id)
        .execute(db)
        .await?;
    Ok(result.rows_affected() > 0)
}

pub(crate) async fn remove_project_member(
    db: &PgPool,
    project_id: Uuid,
    user_id: Uuid,
) -> Result<(), RemoveMemberError> {
    let mut transaction = db.begin().await?;
    advance_project_access_epoch(&mut transaction, project_id).await?;
    let current: Option<ProjectRole> =
        sqlx::query_scalar("select role from project_roles where project_id = $1 and user_id = $2")
            .bind(project_id)
            .bind(user_id)
            .fetch_optional(&mut *transaction)
            .await?;
    match current {
        None => return Err(RemoveMemberError::NotFound),
        Some(ProjectRole::Owner) => return Err(RemoveMemberError::Owner),
        Some(_) => {}
    }
    sqlx::query("delete from project_roles where project_id = $1 and user_id = $2")
        .bind(project_id)
        .bind(user_id)
        .execute(&mut *transaction)
        .await?;
    transaction.commit().await?;
    Ok(())
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub(crate) struct ClaimedInvitation {
    pub project_id: Uuid,
    pub role: ProjectRole,
}

/// Turns every pending invitation for `email` into a project role for
/// `user_id`. Only call this with an address the identity provider verified.
/// An existing stronger role is never downgraded.
pub(crate) async fn claim_pending_invitations(
    db: &PgPool,
    user_id: Uuid,
    verified_email: &str,
) -> Result<Vec<ClaimedInvitation>, sqlx::Error> {
    let Some(email) = normalize_invitation_email(verified_email) else {
        return Ok(Vec::new());
    };
    let mut transaction = db.begin().await?;
    let rows = sqlx::query(
        "delete from project_invitations
         where email = $1
         returning project_id, role",
    )
    .bind(&email)
    .fetch_all(&mut *transaction)
    .await?;
    let mut claimed = rows
        .iter()
        .map(|row| ClaimedInvitation {
            project_id: row.get("project_id"),
            role: row.get("role"),
        })
        .collect::<Vec<_>>();
    // Lock projects in a stable order so concurrent claims cannot deadlock.
    claimed.sort_by_key(|invitation| invitation.project_id);
    let now = Utc::now();
    for invitation in &claimed {
        grant_role_at_least(&mut transaction, invitation, user_id, now).await?;
    }
    transaction.commit().await?;
    Ok(claimed)
}

async fn grant_role_at_least(
    connection: &mut PgConnection,
    invitation: &ClaimedInvitation,
    user_id: Uuid,
    granted_at: DateTime<Utc>,
) -> Result<(), sqlx::Error> {
    advance_project_access_epoch(&mut *connection, invitation.project_id).await?;
    sqlx::query(
        "insert into project_roles (project_id, user_id, role, granted_at, source)
         values ($1, $2, $3, $4, 'direct_role')
         on conflict (project_id, user_id) do update
         set role = case
               when project_roles.role = 'Owner' then project_roles.role
               when project_roles.role = 'ReadWrite' then project_roles.role
               else excluded.role
             end,
             source = case
               when project_roles.role in ('Owner', 'ReadWrite') then project_roles.source
               else excluded.source
             end",
    )
    .bind(invitation.project_id)
    .bind(user_id)
    .bind(invitation.role)
    .bind(granted_at)
    .execute(connection)
    .await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes_and_validates_invitation_emails() {
        assert_eq!(
            normalize_invitation_email("  Dosen.Satu@ITK.ac.id "),
            Some(String::from("dosen.satu@itk.ac.id"))
        );
        for invalid in [
            "",
            "dosen",
            "@itk.ac.id",
            "dosen@",
            "dosen@itk",
            "dosen@@itk.ac.id",
            "a@b@itk.ac.id",
            "dosen satu@itk.ac.id",
            "dosen@.itk.ac.id",
            "dosen@itk..ac.id",
            "dosen@itk.",
        ] {
            assert_eq!(normalize_invitation_email(invalid), None, "{invalid}");
        }
        let long = format!("{}@itk.ac.id", "a".repeat(250));
        assert_eq!(normalize_invitation_email(&long), None);
    }

    async fn migrated_test_pool() -> Result<Option<PgPool>, Box<dyn std::error::Error>> {
        let Ok(url) = std::env::var("TEST_DATABASE_URL").or_else(|_| std::env::var("DATABASE_URL"))
        else {
            return Ok(None);
        };
        let pool = PgPool::connect(&url).await?;
        sqlx::migrate!("./migrations").run(&pool).await?;
        Ok(Some(pool))
    }

    async fn insert_user(db: &PgPool, email: &str) -> Result<Uuid, sqlx::Error> {
        let id = Uuid::new_v4();
        let username = format!("u{}", id.simple());
        sqlx::query(
            "insert into users (id, email, display_name, created_at, username)
             values ($1, $2, 'Uji', now(), $3)",
        )
        .bind(id)
        .bind(email)
        .bind(username)
        .execute(db)
        .await?;
        Ok(id)
    }

    async fn insert_project(db: &PgPool, owner: Uuid) -> Result<Uuid, sqlx::Error> {
        let id = Uuid::new_v4();
        sqlx::query(
            "insert into projects (id, owner_user_id, name, created_at, project_type)
             values ($1, $2, 'Uji undangan', now(), 'typst')",
        )
        .bind(id)
        .bind(owner)
        .execute(db)
        .await?;
        sqlx::query(
            "insert into project_roles (project_id, user_id, role, granted_at)
             values ($1, $2, 'Owner', now())",
        )
        .bind(id)
        .bind(owner)
        .execute(db)
        .await?;
        Ok(id)
    }

    async fn role_of(
        db: &PgPool,
        project_id: Uuid,
        user_id: Uuid,
    ) -> Result<Option<ProjectRole>, sqlx::Error> {
        sqlx::query_scalar("select role from project_roles where project_id = $1 and user_id = $2")
            .bind(project_id)
            .bind(user_id)
            .fetch_optional(db)
            .await
    }

    #[tokio::test]
    async fn invitations_grant_existing_users_and_wait_for_new_ones(
    ) -> Result<(), Box<dyn std::error::Error>> {
        let Some(db) = migrated_test_pool().await? else {
            return Ok(());
        };
        let tag = Uuid::new_v4().simple().to_string();
        let owner_email = format!("owner-{tag}@example.test");
        let member_email = format!("member-{tag}@example.test");
        let newcomer_email = format!("newcomer-{tag}@example.test");
        let owner = insert_user(&db, &owner_email).await?;
        let member = insert_user(&db, &member_email).await?;
        let project = insert_project(&db, owner).await?;

        let granted = invite_to_project(
            &db,
            project,
            &member_email.to_uppercase(),
            ProjectPermission::Read,
            owner,
        )
        .await?;
        assert!(matches!(
            granted,
            InvitationOutcome::Granted { user_id, role: ProjectRole::ReadOnly } if user_id == member
        ));
        assert_eq!(
            role_of(&db, project, member).await?,
            Some(ProjectRole::ReadOnly)
        );

        let owner_reinvite =
            invite_to_project(&db, project, &owner_email, ProjectPermission::Read, owner).await;
        assert!(matches!(owner_reinvite, Err(InviteError::AlreadyOwner)));
        assert_eq!(
            role_of(&db, project, owner).await?,
            Some(ProjectRole::Owner)
        );

        let pending = invite_to_project(
            &db,
            project,
            &newcomer_email,
            ProjectPermission::Write,
            owner,
        )
        .await?;
        let InvitationOutcome::Pending(invitation) = pending else {
            return Err("expected a pending invitation".into());
        };
        assert_eq!(invitation.email, newcomer_email);
        assert_eq!(list_project_invitations(&db, project).await?.len(), 1);

        let newcomer = insert_user(&db, &newcomer_email).await?;
        let claimed = claim_pending_invitations(&db, newcomer, &newcomer_email).await?;
        assert_eq!(
            claimed,
            vec![ClaimedInvitation {
                project_id: project,
                role: ProjectRole::ReadWrite
            }]
        );
        assert_eq!(
            role_of(&db, project, newcomer).await?,
            Some(ProjectRole::ReadWrite)
        );
        assert!(list_project_invitations(&db, project).await?.is_empty());
        assert!(claim_pending_invitations(&db, newcomer, &newcomer_email)
            .await?
            .is_empty());
        Ok(())
    }

    #[tokio::test]
    async fn claims_never_downgrade_and_owners_cannot_be_removed(
    ) -> Result<(), Box<dyn std::error::Error>> {
        let Some(db) = migrated_test_pool().await? else {
            return Ok(());
        };
        let tag = Uuid::new_v4().simple().to_string();
        let owner = insert_user(&db, &format!("owner-{tag}@example.test")).await?;
        let project = insert_project(&db, owner).await?;
        let late_email = format!("late-{tag}@example.test");
        invite_to_project(&db, project, &late_email, ProjectPermission::Read, owner).await?;
        let late = insert_user(&db, &late_email).await?;
        sqlx::query(
            "insert into project_roles (project_id, user_id, role, granted_at)
             values ($1, $2, 'ReadWrite', now())",
        )
        .bind(project)
        .bind(late)
        .execute(&db)
        .await?;
        claim_pending_invitations(&db, late, &late_email).await?;
        assert_eq!(
            role_of(&db, project, late).await?,
            Some(ProjectRole::ReadWrite)
        );

        assert!(matches!(
            remove_project_member(&db, project, owner).await,
            Err(RemoveMemberError::Owner)
        ));
        remove_project_member(&db, project, late).await?;
        assert_eq!(role_of(&db, project, late).await?, None);
        assert!(matches!(
            remove_project_member(&db, project, late).await,
            Err(RemoveMemberError::NotFound)
        ));

        let revoked_email = format!("revoked-{tag}@example.test");
        let InvitationOutcome::Pending(invitation) = invite_to_project(
            &db,
            project,
            &revoked_email,
            ProjectPermission::Write,
            owner,
        )
        .await?
        else {
            return Err("expected a pending invitation".into());
        };
        let other_project = insert_project(&db, owner).await?;
        assert!(!revoke_project_invitation(&db, other_project, invitation.id).await?);
        assert!(revoke_project_invitation(&db, project, invitation.id).await?);
        Ok(())
    }
}
