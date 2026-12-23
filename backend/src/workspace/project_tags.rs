//! Naskah FSTI: personal project tags.
//!
//! A tag belongs to one account and only that account sees it. Assigning a
//! tag needs read access to the project, checked by the caller through the
//! access facade.

use crate::text_enum::text_enum;
use chrono::Utc;
use sqlx::PgPool;
use thiserror::Error;
use uuid::Uuid;

/// Most tags one account can keep; enough for any real filing scheme.
pub(crate) const MAX_TAGS_PER_USER: i64 = 50;
const MAX_NAME_CHARS: usize = 40;

text_enum! {
    /// A fixed palette, so a tag color is always one the UI can render.
    #[schema(rename_all = "snake_case")]
    pub enum ProjectTagColor {
        Green => "green",
        Blue => "blue",
        Teal => "teal",
        Purple => "purple",
        Amber => "amber",
        Red => "red",
        Gray => "gray",
    }
}

#[derive(Debug, serde::Serialize, utoipa::ToSchema, sqlx::FromRow)]
pub(crate) struct ProjectTag {
    pub id: Uuid,
    pub name: String,
    pub color: ProjectTagColor,
}

#[derive(Debug, Error)]
pub(crate) enum ProjectTagError {
    #[error("tag name must have 1 to 40 characters")]
    InvalidName,
    #[error("a tag with this name already exists")]
    Duplicate,
    #[error("too many tags")]
    TooMany,
    #[error("tag not found")]
    NotFound,
    #[error("tag persistence failed")]
    Persistence(#[source] sqlx::Error),
}

impl From<sqlx::Error> for ProjectTagError {
    fn from(error: sqlx::Error) -> Self {
        match &error {
            sqlx::Error::Database(database) if database.code().as_deref() == Some("23505") => {
                Self::Duplicate
            }
            _ => Self::Persistence(error),
        }
    }
}

/// Trims and collapses inner whitespace; rejects empty and overlong names.
pub(crate) fn normalize_tag_name(raw: &str) -> Result<String, ProjectTagError> {
    let name = raw.split_whitespace().collect::<Vec<_>>().join(" ");
    let length = name.chars().count();
    if length == 0 || length > MAX_NAME_CHARS {
        return Err(ProjectTagError::InvalidName);
    }
    Ok(name)
}

pub(crate) async fn list_tags(db: &PgPool, user_id: Uuid) -> Result<Vec<ProjectTag>, sqlx::Error> {
    sqlx::query_as::<_, ProjectTag>(
        "select id, name, color from project_tags
         where user_id = $1
         order by lower(name), created_at",
    )
    .bind(user_id)
    .fetch_all(db)
    .await
}

pub(crate) async fn create_tag(
    db: &PgPool,
    user_id: Uuid,
    name: &str,
    color: ProjectTagColor,
) -> Result<ProjectTag, ProjectTagError> {
    let name = normalize_tag_name(name)?;
    let mut transaction = db.begin().await?;
    // One account creating tags in two tabs must not slip past the limit.
    sqlx::query("select pg_advisory_xact_lock(hashtextextended($1::text, 7))")
        .bind(user_id)
        .execute(&mut *transaction)
        .await?;
    let count: i64 = sqlx::query_scalar("select count(*) from project_tags where user_id = $1")
        .bind(user_id)
        .fetch_one(&mut *transaction)
        .await?;
    if count >= MAX_TAGS_PER_USER {
        return Err(ProjectTagError::TooMany);
    }
    let tag = sqlx::query_as::<_, ProjectTag>(
        "insert into project_tags (id, user_id, name, color, created_at)
         values ($1, $2, $3, $4, $5)
         returning id, name, color",
    )
    .bind(Uuid::new_v4())
    .bind(user_id)
    .bind(&name)
    .bind(color)
    .bind(Utc::now())
    .fetch_one(&mut *transaction)
    .await?;
    transaction.commit().await?;
    Ok(tag)
}

pub(crate) async fn update_tag(
    db: &PgPool,
    user_id: Uuid,
    tag_id: Uuid,
    name: &str,
    color: ProjectTagColor,
) -> Result<ProjectTag, ProjectTagError> {
    let name = normalize_tag_name(name)?;
    sqlx::query_as::<_, ProjectTag>(
        "update project_tags set name = $3, color = $4
         where id = $1 and user_id = $2
         returning id, name, color",
    )
    .bind(tag_id)
    .bind(user_id)
    .bind(&name)
    .bind(color)
    .fetch_optional(db)
    .await?
    .ok_or(ProjectTagError::NotFound)
}

pub(crate) async fn delete_tag(
    db: &PgPool,
    user_id: Uuid,
    tag_id: Uuid,
) -> Result<(), ProjectTagError> {
    let deleted = sqlx::query("delete from project_tags where id = $1 and user_id = $2")
        .bind(tag_id)
        .bind(user_id)
        .execute(db)
        .await?
        .rows_affected();
    if deleted == 0 {
        return Err(ProjectTagError::NotFound);
    }
    Ok(())
}

/// Adds or removes one of the user's tags on several projects at once. The
/// caller has already checked that the user may read every project.
pub(crate) async fn set_tag_on_projects(
    db: &PgPool,
    user_id: Uuid,
    tag_id: Uuid,
    project_ids: &[Uuid],
    assigned: bool,
) -> Result<(), ProjectTagError> {
    let owned: bool = sqlx::query_scalar(
        "select exists(select 1 from project_tags where id = $1 and user_id = $2)",
    )
    .bind(tag_id)
    .bind(user_id)
    .fetch_one(db)
    .await?;
    if !owned {
        return Err(ProjectTagError::NotFound);
    }
    if assigned {
        sqlx::query(
            "insert into project_tag_assignments (tag_id, project_id)
             select $1, project.id from projects project where project.id = any($2)
             on conflict do nothing",
        )
        .bind(tag_id)
        .bind(project_ids)
        .execute(db)
        .await?;
    } else {
        sqlx::query(
            "delete from project_tag_assignments where tag_id = $1 and project_id = any($2)",
        )
        .bind(tag_id)
        .bind(project_ids)
        .execute(db)
        .await?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::workspace::project_trash_state::tests::{migrated_test_pool, project, user};
    use crate::workspace::projects_persistence::list_for_user;

    #[test]
    fn tag_names_are_trimmed_and_bounded() {
        assert_eq!(
            normalize_tag_name("  Smt   Genap ").ok().as_deref(),
            Some("Smt Genap")
        );
        assert!(matches!(
            normalize_tag_name("   "),
            Err(ProjectTagError::InvalidName)
        ));
        assert!(matches!(
            normalize_tag_name(&"a".repeat(41)),
            Err(ProjectTagError::InvalidName)
        ));
        assert!(normalize_tag_name(&"é".repeat(40)).is_ok());
    }

    #[tokio::test]
    async fn tags_are_personal_and_follow_their_projects() -> Result<(), Box<dyn std::error::Error>>
    {
        let Some(db) = migrated_test_pool().await? else {
            return Ok(());
        };
        let owner = user(&db, "pemilik").await?;
        let other = user(&db, "rekan").await?;
        let first = project(&db, owner).await?;
        let second = project(&db, owner).await?;

        let research = create_tag(&db, owner, "Penelitian", ProjectTagColor::Green).await?;
        assert!(matches!(
            create_tag(&db, owner, " penelitian ", ProjectTagColor::Blue).await,
            Err(ProjectTagError::Duplicate)
        ));
        // The same name is free for someone else.
        let theirs = create_tag(&db, other, "Penelitian", ProjectTagColor::Red).await?;

        set_tag_on_projects(&db, owner, research.id, &[first, second], true).await?;
        set_tag_on_projects(&db, owner, research.id, &[first], true).await?;
        assert!(matches!(
            set_tag_on_projects(&db, owner, theirs.id, &[first], true).await,
            Err(ProjectTagError::NotFound)
        ));
        let listed = list_for_user(&db, owner, &[first, second], true, None).await?;
        assert!(listed
            .iter()
            .all(|record| record.tag_ids == vec![research.id]));
        // Another account sees none of the owner's tags on the same project.
        let for_other = list_for_user(&db, other, &[first], true, None).await?;
        assert!(for_other.iter().all(|record| record.tag_ids.is_empty()));

        set_tag_on_projects(&db, owner, research.id, &[second], false).await?;
        let renamed = update_tag(&db, owner, research.id, "Riset", ProjectTagColor::Teal).await?;
        assert_eq!(renamed.name, "Riset");
        assert!(matches!(
            update_tag(&db, other, research.id, "Curian", ProjectTagColor::Teal).await,
            Err(ProjectTagError::NotFound)
        ));
        let listed = list_for_user(&db, owner, &[first, second], true, None).await?;
        let tags_of = |id: Uuid| {
            listed
                .iter()
                .find(|record| record.id == id)
                .map(|record| record.tag_ids.clone())
        };
        assert_eq!(tags_of(first), Some(vec![research.id]));
        assert_eq!(tags_of(second), Some(vec![]));

        delete_tag(&db, owner, research.id).await?;
        assert!(list_tags(&db, owner).await?.is_empty());
        assert_eq!(list_tags(&db, other).await?.len(), 1);
        let listed = list_for_user(&db, owner, &[first], true, None).await?;
        assert!(listed.iter().all(|record| record.tag_ids.is_empty()));
        Ok(())
    }
}
