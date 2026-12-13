//! Naskah FSTI campus policy: which verified email domains may sign in, the
//! campus role each domain grants, and whether that role may create projects.
//!
//! Configuration (deployment environment):
//! - `ALLOWED_EMAIL_DOMAINS`: comma-separated `domain=role` pairs, for example
//!   `lecturer.itk.ac.id=dosen,staff.itk.ac.id=staf,student.itk.ac.id=mahasiswa`.
//!   Empty keeps the upstream behaviour (any verified email, no campus role).
//! - `STUDENT_CAN_CREATE_PROJECT`: `true` lets `mahasiswa` create projects.
//!   Default `false`: students only open projects they were invited to.
//!
//! The domain is compared for exact equality after the last `@`, so
//! `x@lecturer.itk.ac.id.evil.com` and `x@sub.lecturer.itk.ac.id` never match.

use super::campus_role_persistence;
use super::principal::{required_request_user_id, RequestAuthenticationError};
use crate::http_response::ApiError;
use crate::protocol::ApiErrorCode;
use axum::http::{HeaderMap, StatusCode};
use sqlx::PgPool;
use std::env;
use std::fmt;
use thiserror::Error;
use uuid::Uuid;

#[derive(Clone, Copy, Debug, PartialEq, Eq, serde::Serialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub(crate) enum CampusRole {
    Dosen,
    Staf,
    Mahasiswa,
}

impl CampusRole {
    pub(crate) fn as_str(self) -> &'static str {
        match self {
            Self::Dosen => "dosen",
            Self::Staf => "staf",
            Self::Mahasiswa => "mahasiswa",
        }
    }

    pub(crate) fn parse(value: &str) -> Option<Self> {
        match value.trim().to_ascii_lowercase().as_str() {
            "dosen" => Some(Self::Dosen),
            "staf" => Some(Self::Staf),
            "mahasiswa" => Some(Self::Mahasiswa),
            _ => None,
        }
    }
}

impl fmt::Display for CampusRole {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str(self.as_str())
    }
}

#[derive(Debug, Error, PartialEq, Eq)]
pub(crate) enum CampusPolicyConfigError {
    #[error("ALLOWED_EMAIL_DOMAINS entry `{0}` must look like `domain=role`")]
    MalformedEntry(String),
    #[error("ALLOWED_EMAIL_DOMAINS domain `{0}` is not a valid lowercase domain")]
    InvalidDomain(String),
    #[error("ALLOWED_EMAIL_DOMAINS role `{0}` must be dosen, staf, or mahasiswa")]
    UnknownRole(String),
    #[error("ALLOWED_EMAIL_DOMAINS lists domain `{0}` more than once")]
    DuplicateDomain(String),
    #[error("STUDENT_CAN_CREATE_PROJECT must be true or false, got `{0}`")]
    InvalidStudentFlag(String),
}

/// Outcome of checking a verified email address against the domain allowlist.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum DomainDecision {
    /// No allowlist is configured: accept, without a campus role.
    Unrestricted,
    Allowed(CampusRole),
    Rejected,
}

#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub(crate) struct CampusPolicy {
    domains: Vec<(String, CampusRole)>,
    student_can_create_project: bool,
}

impl CampusPolicy {
    pub(crate) fn parse(
        allowed_email_domains: &str,
        student_can_create_project: &str,
    ) -> Result<Self, CampusPolicyConfigError> {
        let mut domains: Vec<(String, CampusRole)> = Vec::new();
        for entry in allowed_email_domains
            .split(',')
            .map(str::trim)
            .filter(|entry| !entry.is_empty())
        {
            let (domain, role) = entry
                .split_once('=')
                .ok_or_else(|| CampusPolicyConfigError::MalformedEntry(entry.to_string()))?;
            let domain = domain.trim().trim_start_matches('@').to_ascii_lowercase();
            if !valid_domain(&domain) {
                return Err(CampusPolicyConfigError::InvalidDomain(domain));
            }
            let role = CampusRole::parse(role)
                .ok_or_else(|| CampusPolicyConfigError::UnknownRole(role.trim().to_string()))?;
            if domains.iter().any(|(existing, _)| *existing == domain) {
                return Err(CampusPolicyConfigError::DuplicateDomain(domain));
            }
            domains.push((domain, role));
        }
        let student_can_create_project = match student_can_create_project
            .trim()
            .to_ascii_lowercase()
            .as_str()
        {
            "" | "false" | "0" | "no" | "off" => false,
            "true" | "1" | "yes" | "on" => true,
            other => {
                return Err(CampusPolicyConfigError::InvalidStudentFlag(
                    other.to_string(),
                ))
            }
        };
        Ok(Self {
            domains,
            student_can_create_project,
        })
    }

    pub(crate) fn from_env() -> Result<Self, CampusPolicyConfigError> {
        Self::parse(
            &env::var("ALLOWED_EMAIL_DOMAINS").unwrap_or_default(),
            &env::var("STUDENT_CAN_CREATE_PROJECT").unwrap_or_default(),
        )
    }

    pub(crate) fn is_restricted(&self) -> bool {
        !self.domains.is_empty()
    }

    pub(crate) fn decide(&self, email: &str) -> DomainDecision {
        if !self.is_restricted() {
            return DomainDecision::Unrestricted;
        }
        let Some(domain) = email_domain(email) else {
            return DomainDecision::Rejected;
        };
        self.domains
            .iter()
            .find(|(allowed, _)| *allowed == domain)
            .map_or(DomainDecision::Rejected, |(_, role)| {
                DomainDecision::Allowed(*role)
            })
    }

    /// Accounts without a campus role (local development accounts, or any
    /// account while no allowlist is configured) keep upstream behaviour.
    pub(crate) fn can_create_projects(&self, role: Option<CampusRole>) -> bool {
        match role {
            Some(CampusRole::Mahasiswa) => self.student_can_create_project,
            Some(CampusRole::Dosen | CampusRole::Staf) | None => true,
        }
    }
}

/// Reads the policy for a request. Startup already validated the variables,
/// so a parse failure here means the environment changed underneath us:
/// fail closed by rejecting every domain and blocking student creation.
pub(crate) fn current_policy() -> CampusPolicy {
    CampusPolicy::from_env().unwrap_or_else(|error| {
        tracing::error!(%error, "campus policy configuration is invalid; failing closed");
        CampusPolicy {
            domains: vec![(String::from("invalid.invalid"), CampusRole::Mahasiswa)],
            student_can_create_project: false,
        }
    })
}

fn email_domain(email: &str) -> Option<String> {
    let (local, domain) = email.trim().rsplit_once('@')?;
    if local.is_empty() || domain.is_empty() {
        return None;
    }
    Some(domain.to_ascii_lowercase())
}

fn valid_domain(domain: &str) -> bool {
    !domain.is_empty()
        && domain.len() <= 253
        && domain.contains('.')
        && domain.split('.').all(|label| {
            !label.is_empty()
                && !label.starts_with('-')
                && !label.ends_with('-')
                && label
                    .chars()
                    .all(|character| character.is_ascii_alphanumeric() || character == '-')
        })
}

#[derive(Debug, Error)]
pub(crate) enum ProjectCreationPolicyError {
    #[error(transparent)]
    Authentication(#[from] RequestAuthenticationError),
    #[error("campus role lookup failed")]
    Store(#[source] sqlx::Error),
    #[error("the campus role {role} may not create projects")]
    NotAllowed { role: CampusRole },
}

impl From<ProjectCreationPolicyError> for ApiError {
    fn from(source: ProjectCreationPolicyError) -> Self {
        match source {
            ProjectCreationPolicyError::Authentication(error) => error.into(),
            failure @ ProjectCreationPolicyError::Store(_) => ApiError::new(
                StatusCode::SERVICE_UNAVAILABLE,
                ApiErrorCode::AuthorizationUnavailable,
                "Authorization is temporarily unavailable",
            )
            .with_diagnostic("campus role lookup failed", failure),
            ProjectCreationPolicyError::NotAllowed { .. } => ApiError::new(
                StatusCode::FORBIDDEN,
                ApiErrorCode::Forbidden,
                STUDENT_PROJECT_CREATION_FORBIDDEN,
            ),
        }
    }
}

pub(crate) const STUDENT_PROJECT_CREATION_FORBIDDEN: &str =
    "Students cannot create their own projects. Ask your lecturer to invite you to a project";

/// Whether `user_id` may own a new project under the current campus policy.
pub(crate) async fn user_can_create_projects(
    db: &PgPool,
    policy: &CampusPolicy,
    user_id: Uuid,
) -> Result<(), ProjectCreationPolicyError> {
    let role = campus_role_persistence::campus_role(db, user_id)
        .await
        .map_err(ProjectCreationPolicyError::Store)?;
    if policy.can_create_projects(role) {
        Ok(())
    } else {
        Err(ProjectCreationPolicyError::NotAllowed {
            role: role.unwrap_or(CampusRole::Mahasiswa),
        })
    }
}

/// Facade for every HTTP handler that creates a project owned by the caller
/// (new, copy, template, Git import, PPTX import). Returns the actor.
pub(crate) async fn ensure_can_create_projects(
    db: &PgPool,
    headers: &HeaderMap,
) -> Result<Uuid, ProjectCreationPolicyError> {
    let actor = required_request_user_id(db, headers).await?;
    user_can_create_projects(db, &current_policy(), actor).await?;
    Ok(actor)
}

#[cfg(test)]
mod tests {
    use super::*;

    type TestResult = Result<(), CampusPolicyConfigError>;

    fn itk_policy(student_flag: &str) -> Result<CampusPolicy, CampusPolicyConfigError> {
        CampusPolicy::parse(
            "lecturer.itk.ac.id=dosen, staff.itk.ac.id=staf ,student.itk.ac.id=mahasiswa",
            student_flag,
        )
    }

    #[test]
    fn subdomains_map_to_campus_roles() -> TestResult {
        let policy = itk_policy("")?;
        assert_eq!(
            policy.decide("dosen@lecturer.itk.ac.id"),
            DomainDecision::Allowed(CampusRole::Dosen)
        );
        assert_eq!(
            policy.decide("tendik@staff.itk.ac.id"),
            DomainDecision::Allowed(CampusRole::Staf)
        );
        assert_eq!(
            policy.decide("11201001@student.itk.ac.id"),
            DomainDecision::Allowed(CampusRole::Mahasiswa)
        );
        assert_eq!(
            policy.decide("Dosen@LECTURER.ITK.AC.ID"),
            DomainDecision::Allowed(CampusRole::Dosen)
        );
        Ok(())
    }

    #[test]
    fn foreign_and_lookalike_domains_are_rejected() -> TestResult {
        let policy = itk_policy("")?;
        for email in [
            "someone@gmail.com",
            "x@lecturer.itk.ac.id.evil.com",
            "x@evil-lecturer.itk.ac.id",
            "x@sub.lecturer.itk.ac.id",
            "x@itk.ac.id",
            "lecturer.itk.ac.id@gmail.com",
            "x@evil.com@lecturer.itk.ac.id.evil.com",
            "no-at-sign",
            "@lecturer.itk.ac.id",
            "x@",
            "",
        ] {
            assert_eq!(policy.decide(email), DomainDecision::Rejected, "{email}");
        }
        Ok(())
    }

    #[test]
    fn an_empty_allowlist_keeps_upstream_behaviour() -> TestResult {
        let policy = CampusPolicy::parse("  ", "")?;
        assert!(!policy.is_restricted());
        assert_eq!(policy.decide("a@gmail.com"), DomainDecision::Unrestricted);
        assert!(policy.can_create_projects(None));
        Ok(())
    }

    #[test]
    fn students_create_projects_only_when_the_flag_allows_it() -> TestResult {
        let closed = itk_policy("false")?;
        assert!(closed.can_create_projects(Some(CampusRole::Dosen)));
        assert!(closed.can_create_projects(Some(CampusRole::Staf)));
        assert!(!closed.can_create_projects(Some(CampusRole::Mahasiswa)));
        assert!(itk_policy("true")?.can_create_projects(Some(CampusRole::Mahasiswa)));
        Ok(())
    }

    #[test]
    fn malformed_configuration_is_reported() {
        assert_eq!(
            CampusPolicy::parse("lecturer.itk.ac.id", ""),
            Err(CampusPolicyConfigError::MalformedEntry(
                "lecturer.itk.ac.id".to_string()
            ))
        );
        assert_eq!(
            CampusPolicy::parse("lecturer.itk.ac.id=rektor", ""),
            Err(CampusPolicyConfigError::UnknownRole("rektor".to_string()))
        );
        assert_eq!(
            CampusPolicy::parse("*.itk.ac.id=dosen", ""),
            Err(CampusPolicyConfigError::InvalidDomain(
                "*.itk.ac.id".to_string()
            ))
        );
        assert_eq!(
            CampusPolicy::parse("a.ac.id=dosen,A.ac.id=staf", ""),
            Err(CampusPolicyConfigError::DuplicateDomain(
                "a.ac.id".to_string()
            ))
        );
        assert_eq!(
            CampusPolicy::parse("", "maybe"),
            Err(CampusPolicyConfigError::InvalidStudentFlag(
                "maybe".to_string()
            ))
        );
    }

    #[test]
    fn a_leading_at_sign_in_the_configuration_is_tolerated() -> TestResult {
        let policy = CampusPolicy::parse("@lecturer.itk.ac.id=dosen", "")?;
        assert_eq!(
            policy.decide("a@lecturer.itk.ac.id"),
            DomainDecision::Allowed(CampusRole::Dosen)
        );
        Ok(())
    }

    // ── Integration tests (need TEST_DATABASE_URL or DATABASE_URL) ──────────

    type DbResult = Result<(), Box<dyn std::error::Error + Send + Sync>>;

    async fn migrated_test_pool() -> Result<Option<PgPool>, Box<dyn std::error::Error + Send + Sync>>
    {
        let database_url =
            std::env::var("TEST_DATABASE_URL").or_else(|_| std::env::var("DATABASE_URL"));
        let Ok(database_url) = database_url else {
            return Ok(None);
        };
        let pool = PgPool::connect(&database_url).await?;
        sqlx::migrate!("./migrations").run(&pool).await?;
        Ok(Some(pool))
    }

    async fn insert_user(
        pool: &PgPool,
        label: &str,
        role: Option<CampusRole>,
    ) -> Result<Uuid, sqlx::Error> {
        let user_id = Uuid::new_v4();
        let suffix = user_id.simple().to_string();
        sqlx::query(
            "insert into users (id, email, username, display_name, created_at)
             values ($1, $2, $3, $4, now())",
        )
        .bind(user_id)
        .bind(format!("{label}-{suffix}@example.test"))
        .bind(format!("{label}-{suffix}"))
        .bind(label)
        .execute(pool)
        .await?;
        campus_role_persistence::set_campus_role(pool, user_id, role).await?;
        Ok(user_id)
    }

    #[tokio::test]
    async fn the_campus_role_is_stored_and_replaced_on_sign_in() -> DbResult {
        let Some(pool) = migrated_test_pool().await? else {
            return Ok(());
        };
        let user_id = insert_user(&pool, "lulusan", Some(CampusRole::Mahasiswa)).await?;
        assert_eq!(
            campus_role_persistence::campus_role(&pool, user_id).await?,
            Some(CampusRole::Mahasiswa)
        );
        campus_role_persistence::set_campus_role(&pool, user_id, Some(CampusRole::Staf)).await?;
        assert_eq!(
            campus_role_persistence::campus_role(&pool, user_id).await?,
            Some(CampusRole::Staf)
        );
        let invalid = sqlx::query("update users set campus_role = 'rektor' where id = $1")
            .bind(user_id)
            .execute(&pool)
            .await;
        assert!(invalid.is_err(), "the database rejects unknown roles");
        Ok(())
    }

    #[tokio::test]
    async fn students_cannot_create_projects_while_the_flag_is_false() -> DbResult {
        let Some(pool) = migrated_test_pool().await? else {
            return Ok(());
        };
        let closed = itk_policy("false")?;
        let open = itk_policy("true")?;
        let dosen = insert_user(&pool, "dosen", Some(CampusRole::Dosen)).await?;
        let staf = insert_user(&pool, "staf", Some(CampusRole::Staf)).await?;
        let mahasiswa = insert_user(&pool, "mahasiswa", Some(CampusRole::Mahasiswa)).await?;
        let local = insert_user(&pool, "lokal", None).await?;

        assert!(user_can_create_projects(&pool, &closed, dosen)
            .await
            .is_ok());
        assert!(user_can_create_projects(&pool, &closed, staf).await.is_ok());
        assert!(user_can_create_projects(&pool, &closed, local)
            .await
            .is_ok());
        assert!(matches!(
            user_can_create_projects(&pool, &closed, mahasiswa).await,
            Err(ProjectCreationPolicyError::NotAllowed {
                role: CampusRole::Mahasiswa
            })
        ));
        assert!(user_can_create_projects(&pool, &open, mahasiswa)
            .await
            .is_ok());
        Ok(())
    }

    #[tokio::test]
    async fn a_site_admin_cannot_read_a_lecturers_private_project() -> DbResult {
        let Some(pool) = migrated_test_pool().await? else {
            return Ok(());
        };
        let dosen = insert_user(&pool, "dosen", Some(CampusRole::Dosen)).await?;
        let admin = insert_user(&pool, "admin", Some(CampusRole::Staf)).await?;
        let project_id = Uuid::new_v4();
        let mut transaction = pool.begin().await?;
        sqlx::query(
            "insert into projects (id, owner_user_id, name, created_at, project_type)
             values ($1, $2, 'Proposal hibah rahasia', now(), 'typst')",
        )
        .bind(project_id)
        .bind(dosen)
        .execute(&mut *transaction)
        .await?;
        super::super::grant_initial_project_owner(
            &mut transaction,
            project_id,
            dosen,
            chrono::Utc::now(),
        )
        .await?;
        super::super::grant_site_admin_membership(&mut transaction, admin, chrono::Utc::now())
            .await?;
        transaction.commit().await?;

        assert!(
            super::super::organization::organization_user_is_site_admin(&pool, admin).await?,
            "the admin really is a site administrator"
        );
        for need in [
            super::super::AccessNeed::Read,
            super::super::AccessNeed::Write,
            super::super::AccessNeed::Manage,
        ] {
            assert!(
                super::super::ensure_project_role_for_user(&pool, admin, project_id, need)
                    .await
                    .is_err(),
                "site admin must not get {need:?} access"
            );
        }
        let catalog = super::super::list_project_catalog_access(&pool, admin).await?;
        assert!(catalog.iter().all(|entry| entry.project_id() != project_id));
        assert!(super::super::ensure_project_role_for_user(
            &pool,
            dosen,
            project_id,
            super::super::AccessNeed::Manage
        )
        .await
        .is_ok());
        Ok(())
    }
}
