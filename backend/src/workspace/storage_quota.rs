//! Naskah FSTI: storage quota per account.
//!
//! Usage is the size of everything stored in the projects an account owns:
//! document text, uploaded assets and uploaded PDF artifacts. Writes by
//! collaborators count against the project owner. Revision history is not
//! counted.
//!
//! The quota comes from the account's campus role (`STORAGE_QUOTA_DOSEN`,
//! `STORAGE_QUOTA_STAF`, `STORAGE_QUOTA_MAHASISWA`, and `STORAGE_QUOTA_DEFAULT`
//! for accounts without a role), unless a site administrator set an override.
//! A quota of `0` or `unlimited` disables the limit.

use crate::access::{user_campus_role, CampusRole};
use chrono::{DateTime, Utc};
use sqlx::{PgPool, Row};
use std::collections::HashMap;
use thiserror::Error;
use uuid::Uuid;

const KIB: u64 = 1024;
const MIB: u64 = KIB * 1024;
const GIB: u64 = MIB * 1024;
const TIB: u64 = GIB * 1024;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub(crate) struct StorageQuotaConfig {
    dosen: Option<u64>,
    staf: Option<u64>,
    mahasiswa: Option<u64>,
    default: Option<u64>,
}

impl Default for StorageQuotaConfig {
    fn default() -> Self {
        Self {
            dosen: Some(2 * GIB),
            staf: Some(GIB),
            mahasiswa: Some(500 * MIB),
            default: Some(2 * GIB),
        }
    }
}

#[derive(Debug, Error, Eq, PartialEq)]
#[error("{name} must be a size such as 2GB, 500MB, 0 or unlimited, got {value:?}")]
pub(crate) struct StorageQuotaConfigError {
    name: &'static str,
    value: String,
}

/// Parses `2GB`, `1.5 GB`, `500MB`, `1048576`, `0` or `unlimited`. Units are
/// binary (1 GB = 1024 MB). `Ok(None)` means unlimited.
pub(crate) fn parse_size(raw: &str) -> Option<Option<u64>> {
    let value = raw.trim().to_ascii_lowercase();
    if value == "unlimited" {
        return Some(None);
    }
    let split = value
        .find(|character: char| !(character.is_ascii_digit() || character == '.'))
        .unwrap_or(value.len());
    let (number, unit) = value.split_at(split);
    let multiplier = match unit.trim() {
        "" | "b" => 1,
        "k" | "kb" | "kib" => KIB,
        "m" | "mb" | "mib" => MIB,
        "g" | "gb" | "gib" => GIB,
        "t" | "tb" | "tib" => TIB,
        _ => return None,
    };
    let number: f64 = number.parse().ok()?;
    if !number.is_finite() || number < 0.0 {
        return None;
    }
    let bytes = number * multiplier as f64;
    if bytes > i64::MAX as f64 {
        return None;
    }
    // The value is finite, non-negative and below i64::MAX, so it fits.
    #[allow(
        clippy::cast_possible_truncation,
        clippy::cast_sign_loss,
        reason = "checked finite, non-negative and below i64::MAX above"
    )]
    let bytes = bytes.round() as u64;
    Some((bytes > 0).then_some(bytes))
}

impl StorageQuotaConfig {
    pub(crate) fn from_lookup(
        lookup: impl Fn(&str) -> Option<String>,
    ) -> Result<Self, StorageQuotaConfigError> {
        let defaults = Self::default();
        let read = |name: &'static str, fallback: Option<u64>| match lookup(name)
            .map(|value| value.trim().to_string())
            .filter(|value| !value.is_empty())
        {
            None => Ok(fallback),
            Some(value) => parse_size(&value).ok_or(StorageQuotaConfigError { name, value }),
        };
        Ok(Self {
            dosen: read("STORAGE_QUOTA_DOSEN", defaults.dosen)?,
            staf: read("STORAGE_QUOTA_STAF", defaults.staf)?,
            mahasiswa: read("STORAGE_QUOTA_MAHASISWA", defaults.mahasiswa)?,
            default: read("STORAGE_QUOTA_DEFAULT", defaults.default)?,
        })
    }

    pub(crate) fn from_env() -> Result<Self, StorageQuotaConfigError> {
        Self::from_lookup(|name| std::env::var(name).ok())
    }

    fn for_role(self, role: Option<CampusRole>) -> Option<u64> {
        match role {
            Some(CampusRole::Dosen) => self.dosen,
            Some(CampusRole::Staf) => self.staf,
            Some(CampusRole::Mahasiswa) => self.mahasiswa,
            None => self.default,
        }
    }
}

fn current_config() -> StorageQuotaConfig {
    StorageQuotaConfig::from_env().unwrap_or_else(|error| {
        tracing::error!(%error, "storage quota configuration is invalid; using the defaults");
        StorageQuotaConfig::default()
    })
}

fn to_i64(value: u64) -> i64 {
    i64::try_from(value).unwrap_or(i64::MAX)
}

#[derive(Clone, Copy, Debug, Eq, PartialEq, serde::Serialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub(crate) enum StorageQuotaSource {
    /// From the campus role (or the default for accounts without one).
    Role,
    /// Set by a site administrator for this account.
    Override,
}

#[derive(Clone, Debug, serde::Serialize, utoipa::ToSchema)]
pub(crate) struct StorageUsage {
    pub used_bytes: i64,
    /// `null` means unlimited.
    pub quota_bytes: Option<i64>,
    pub quota_source: StorageQuotaSource,
}

#[derive(Clone, Debug, serde::Deserialize, utoipa::ToSchema)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub(crate) enum StorageQuotaSetting {
    /// Remove the override and follow the campus role again.
    RoleDefault,
    Limited {
        quota_bytes: i64,
    },
    Unlimited,
}

#[derive(Debug, Error)]
pub(crate) enum StorageQuotaError {
    #[error("storage quota exceeded: {used} + {additional} bytes > {quota} bytes")]
    Exceeded {
        used: i64,
        additional: i64,
        quota: i64,
    },
    #[error("storage quota lookup failed")]
    Persistence(#[from] sqlx::Error),
}

const OWNER_USAGE_SQL: &str = "
    select
      (select coalesce(sum(octet_length(d.content)), 0)::bigint
         from documents d join projects p on p.id = d.project_id
        where p.owner_user_id = $1)
    + (select coalesce(sum(a.size_bytes), 0)::bigint
         from project_assets a join projects p on p.id = a.project_id
        where p.owner_user_id = $1)
    + (select coalesce(sum(f.size_bytes), 0)::bigint
         from project_pdf_artifacts f join projects p on p.id = f.project_id
        where p.owner_user_id = $1)";

pub(crate) async fn owner_usage_bytes(db: &PgPool, user_id: Uuid) -> Result<i64, sqlx::Error> {
    sqlx::query_scalar(OWNER_USAGE_SQL)
        .bind(user_id)
        .fetch_one(db)
        .await
}

pub(crate) async fn project_size_bytes(db: &PgPool, project_id: Uuid) -> Result<i64, sqlx::Error> {
    sqlx::query_scalar(
        "select
           (select coalesce(sum(octet_length(content)), 0)::bigint
              from documents where project_id = $1)
         + (select coalesce(sum(size_bytes), 0)::bigint
              from project_assets where project_id = $1)",
    )
    .bind(project_id)
    .fetch_one(db)
    .await
}

#[derive(Clone, Copy, Debug, Default, Eq, PartialEq)]
pub(crate) struct OwnerTotals {
    pub used_bytes: i64,
    pub project_count: i64,
}

pub(crate) async fn usage_by_owner(db: &PgPool) -> Result<HashMap<Uuid, OwnerTotals>, sqlx::Error> {
    let rows = sqlx::query(
        "with sizes as (
           select project_id, octet_length(content)::bigint as bytes from documents
           union all
           select project_id, size_bytes from project_assets
           union all
           select project_id, size_bytes from project_pdf_artifacts
         ),
         per_project as (
           select p.id, p.owner_user_id, coalesce(sum(s.bytes), 0)::bigint as bytes
           from projects p
           left join sizes s on s.project_id = p.id
           where p.owner_user_id is not null
           group by p.id, p.owner_user_id
         )
         select owner_user_id,
                count(*)::bigint as project_count,
                coalesce(sum(bytes), 0)::bigint as used_bytes
         from per_project
         group by owner_user_id",
    )
    .fetch_all(db)
    .await?;
    Ok(rows
        .into_iter()
        .map(|row| {
            (
                row.get("owner_user_id"),
                OwnerTotals {
                    used_bytes: row.get("used_bytes"),
                    project_count: row.get("project_count"),
                },
            )
        })
        .collect())
}

/// `None`: no override row. `Some(None)`: unlimited override.
async fn quota_override(db: &PgPool, user_id: Uuid) -> Result<Option<Option<i64>>, sqlx::Error> {
    sqlx::query_scalar("select quota_bytes from user_storage_quotas where user_id = $1")
        .bind(user_id)
        .fetch_optional(db)
        .await
}

pub(crate) async fn quota_overrides(
    db: &PgPool,
) -> Result<HashMap<Uuid, Option<i64>>, sqlx::Error> {
    let rows = sqlx::query("select user_id, quota_bytes from user_storage_quotas")
        .fetch_all(db)
        .await?;
    Ok(rows
        .into_iter()
        .map(|row| (row.get("user_id"), row.get("quota_bytes")))
        .collect())
}

pub(crate) fn effective_quota(
    role: Option<CampusRole>,
    override_value: Option<Option<i64>>,
) -> (Option<i64>, StorageQuotaSource) {
    match override_value {
        Some(value) => (value, StorageQuotaSource::Override),
        None => (
            current_config().for_role(role).map(to_i64),
            StorageQuotaSource::Role,
        ),
    }
}

async fn quota_for_user(
    db: &PgPool,
    user_id: Uuid,
) -> Result<(Option<i64>, StorageQuotaSource), sqlx::Error> {
    let override_value = quota_override(db, user_id).await?;
    let role = if override_value.is_some() {
        None
    } else {
        user_campus_role(db, user_id).await?
    };
    Ok(effective_quota(role, override_value))
}

pub(crate) async fn storage_usage(db: &PgPool, user_id: Uuid) -> Result<StorageUsage, sqlx::Error> {
    let (quota_bytes, quota_source) = quota_for_user(db, user_id).await?;
    Ok(StorageUsage {
        used_bytes: owner_usage_bytes(db, user_id).await?,
        quota_bytes,
        quota_source,
    })
}

/// Refuses a write that would take `user_id` past its quota. Pass a positive
/// `additional_bytes` for the size about to be stored; creating a new project
/// passes 1, so an account already at its quota cannot start another one.
pub(crate) async fn ensure_user_storage(
    db: &PgPool,
    user_id: Uuid,
    additional_bytes: i64,
) -> Result<(), StorageQuotaError> {
    let (quota, _) = quota_for_user(db, user_id).await?;
    let Some(quota) = quota else {
        return Ok(());
    };
    let used = owner_usage_bytes(db, user_id).await?;
    let additional = additional_bytes.max(0);
    if used.saturating_add(additional) > quota {
        return Err(StorageQuotaError::Exceeded {
            used,
            additional,
            quota,
        });
    }
    Ok(())
}

/// Like [`ensure_user_storage`], for a write into an existing project: the
/// project owner's quota applies, whoever is writing.
pub(crate) async fn ensure_project_storage(
    db: &PgPool,
    project_id: Uuid,
    additional_bytes: i64,
) -> Result<(), StorageQuotaError> {
    let owner: Option<Option<Uuid>> =
        sqlx::query_scalar("select owner_user_id from projects where id = $1")
            .bind(project_id)
            .fetch_optional(db)
            .await?;
    match owner.flatten() {
        Some(owner) => ensure_user_storage(db, owner, additional_bytes).await,
        None => Ok(()),
    }
}

/// Which stored document a text write replaces, if any.
pub(crate) enum ReplacedDocument<'a> {
    Id(Uuid),
    Path(&'a str),
}

/// Checks a REST text write, counting only the growth over the replaced
/// document, so shrinking or same-size edits are never refused.
pub(crate) async fn ensure_document_storage(
    db: &PgPool,
    project_id: Uuid,
    replaced: ReplacedDocument<'_>,
    new_len: usize,
) -> Result<(), StorageQuotaError> {
    let current: Option<i64> = match replaced {
        ReplacedDocument::Id(document_id) => {
            sqlx::query_scalar(
                "select octet_length(content)::bigint from documents
                 where project_id = $1 and id = $2",
            )
            .bind(project_id)
            .bind(document_id)
            .fetch_optional(db)
            .await?
        }
        ReplacedDocument::Path(path) => {
            sqlx::query_scalar(
                "select octet_length(content)::bigint from documents
                 where project_id = $1 and path = $2",
            )
            .bind(project_id)
            .bind(path)
            .fetch_optional(db)
            .await?
        }
    };
    let growth = i64::try_from(new_len)
        .unwrap_or(i64::MAX)
        .saturating_sub(current.unwrap_or(0));
    if growth <= 0 {
        return Ok(());
    }
    ensure_project_storage(db, project_id, growth).await
}

pub(crate) async fn set_quota(
    db: &PgPool,
    user_id: Uuid,
    setting: &StorageQuotaSetting,
    updated_by: Uuid,
    now: DateTime<Utc>,
) -> Result<(), sqlx::Error> {
    let quota = match setting {
        StorageQuotaSetting::RoleDefault => {
            sqlx::query("delete from user_storage_quotas where user_id = $1")
                .bind(user_id)
                .execute(db)
                .await?;
            return Ok(());
        }
        StorageQuotaSetting::Limited { quota_bytes } => Some((*quota_bytes).max(0)),
        StorageQuotaSetting::Unlimited => None,
    };
    sqlx::query(
        "insert into user_storage_quotas (user_id, quota_bytes, updated_by, updated_at)
         values ($1, $2, $3, $4)
         on conflict (user_id) do update
         set quota_bytes = excluded.quota_bytes,
             updated_by = excluded.updated_by,
             updated_at = excluded.updated_at",
    )
    .bind(user_id)
    .bind(quota)
    .bind(updated_by)
    .bind(now)
    .execute(db)
    .await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_sizes() {
        assert_eq!(parse_size("2GB"), Some(Some(2 * GIB)));
        assert_eq!(parse_size(" 1.5 gb "), Some(Some(GIB + GIB / 2)));
        assert_eq!(parse_size("500MB"), Some(Some(500 * MIB)));
        assert_eq!(parse_size("1048576"), Some(Some(MIB)));
        assert_eq!(parse_size("0"), Some(None));
        assert_eq!(parse_size("unlimited"), Some(None));
        for invalid in ["", "-1GB", "dua GB", "2PB", "1e3", "GB"] {
            assert_eq!(parse_size(invalid), None, "{invalid}");
        }
    }

    #[test]
    fn role_defaults_follow_the_faculty_plan() -> Result<(), StorageQuotaConfigError> {
        let config = StorageQuotaConfig::from_lookup(|_| None)?;
        assert_eq!(config.for_role(Some(CampusRole::Dosen)), Some(2 * GIB));
        assert_eq!(config.for_role(Some(CampusRole::Staf)), Some(GIB));
        assert_eq!(
            config.for_role(Some(CampusRole::Mahasiswa)),
            Some(500 * MIB)
        );
        assert_eq!(config.for_role(None), Some(2 * GIB));

        let custom = StorageQuotaConfig::from_lookup(|name| match name {
            "STORAGE_QUOTA_DOSEN" => Some(String::from("5GB")),
            "STORAGE_QUOTA_DEFAULT" => Some(String::from("0")),
            _ => None,
        })?;
        assert_eq!(custom.for_role(Some(CampusRole::Dosen)), Some(5 * GIB));
        assert_eq!(custom.for_role(None), None);

        let invalid = StorageQuotaConfig::from_lookup(|name| {
            (name == "STORAGE_QUOTA_STAF").then(|| String::from("banyak"))
        });
        assert!(invalid.is_err());
        Ok(())
    }

    #[test]
    fn overrides_win_over_the_role() {
        assert_eq!(
            effective_quota(Some(CampusRole::Dosen), Some(Some(10))),
            (Some(10), StorageQuotaSource::Override)
        );
        assert_eq!(
            effective_quota(Some(CampusRole::Dosen), Some(None)),
            (None, StorageQuotaSource::Override)
        );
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

    #[tokio::test]
    async fn usage_counts_owned_projects_and_quota_blocks_growth(
    ) -> Result<(), Box<dyn std::error::Error>> {
        let Some(db) = migrated_test_pool().await? else {
            return Ok(());
        };
        let owner = Uuid::new_v4();
        sqlx::query(
            "insert into users (id, email, display_name, created_at, username)
             values ($1, $2, 'Pemilik', now(), $3)",
        )
        .bind(owner)
        .bind(format!("kuota-{}@example.test", owner.simple()))
        .bind(format!("k{}", owner.simple()))
        .execute(&db)
        .await?;
        let project = Uuid::new_v4();
        sqlx::query(
            "insert into projects (id, owner_user_id, name, created_at, project_type)
             values ($1, $2, 'Kuota', now(), 'typst')",
        )
        .bind(project)
        .bind(owner)
        .execute(&db)
        .await?;
        sqlx::query(
            "insert into documents (id, project_id, path, content, updated_at, change_sequence)
             values ($1, $2, 'main.typ', $3, now(), 1)",
        )
        .bind(Uuid::new_v4())
        .bind(project)
        .bind("a".repeat(100))
        .execute(&db)
        .await?;
        sqlx::query(
            "insert into project_assets
               (id, project_id, path, object_key, content_type, size_bytes, created_at,
                inline_data, content_revision)
             values ($1, $2, 'gambar.png', 'k', 'image/png', 400, now(), $3, $4)",
        )
        .bind(Uuid::new_v4())
        .bind(project)
        .bind(vec![0_u8; 400])
        .bind(Uuid::new_v4())
        .execute(&db)
        .await?;

        assert_eq!(owner_usage_bytes(&db, owner).await?, 500);
        assert_eq!(project_size_bytes(&db, project).await?, 500);
        let totals = usage_by_owner(&db).await?;
        assert_eq!(
            totals.get(&owner),
            Some(&OwnerTotals {
                used_bytes: 500,
                project_count: 1
            })
        );

        set_quota(
            &db,
            owner,
            &StorageQuotaSetting::Limited { quota_bytes: 600 },
            owner,
            Utc::now(),
        )
        .await?;
        let usage = storage_usage(&db, owner).await?;
        assert_eq!(usage.quota_bytes, Some(600));
        assert_eq!(usage.quota_source, StorageQuotaSource::Override);
        ensure_project_storage(&db, project, 100).await?;
        assert!(matches!(
            ensure_project_storage(&db, project, 101).await,
            Err(StorageQuotaError::Exceeded { used: 500, .. })
        ));

        set_quota(
            &db,
            owner,
            &StorageQuotaSetting::Unlimited,
            owner,
            Utc::now(),
        )
        .await?;
        ensure_user_storage(&db, owner, i64::MAX).await?;

        set_quota(
            &db,
            owner,
            &StorageQuotaSetting::RoleDefault,
            owner,
            Utc::now(),
        )
        .await?;
        let usage = storage_usage(&db, owner).await?;
        assert_eq!(usage.quota_source, StorageQuotaSource::Role);
        Ok(())
    }
}
