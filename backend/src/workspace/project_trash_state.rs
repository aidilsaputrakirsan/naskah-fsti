//! Naskah FSTI: per-user project trash.
//!
//! Like the archive, trash is a place in one user's project list. Permanent
//! deletion is only allowed for a project that is already in the owner's
//! trash, so a single mis-click can no longer destroy a project.

use chrono::Utc;
use sqlx::PgPool;
use uuid::Uuid;

pub(super) async fn set_project_trashed(
    db: &PgPool,
    project_id: Uuid,
    user_id: Uuid,
    trashed: bool,
) -> Result<(), sqlx::Error> {
    if trashed {
        sqlx::query(
            "insert into project_user_trash (project_id, user_id, trashed_at)
             values ($1, $2, $3)
             on conflict (project_id, user_id)
             do update set trashed_at = excluded.trashed_at",
        )
        .bind(project_id)
        .bind(user_id)
        .bind(Utc::now())
        .execute(db)
        .await?;
    } else {
        sqlx::query("delete from project_user_trash where project_id = $1 and user_id = $2")
            .bind(project_id)
            .bind(user_id)
            .execute(db)
            .await?;
    }
    Ok(())
}

pub(super) async fn is_project_trashed_by(
    db: &PgPool,
    project_id: Uuid,
    user_id: Uuid,
) -> Result<bool, sqlx::Error> {
    sqlx::query_scalar(
        "select exists(
           select 1 from project_user_trash where project_id = $1 and user_id = $2
         )",
    )
    .bind(project_id)
    .bind(user_id)
    .fetch_one(db)
    .await
}

#[cfg(test)]
pub(super) mod tests {
    use super::*;
    use crate::workspace::projects_persistence::list_for_user;

    pub(in crate::workspace) async fn migrated_test_pool(
    ) -> Result<Option<PgPool>, Box<dyn std::error::Error>> {
        let Ok(url) = std::env::var("TEST_DATABASE_URL").or_else(|_| std::env::var("DATABASE_URL"))
        else {
            return Ok(None);
        };
        let pool = PgPool::connect(&url).await?;
        sqlx::migrate!("./migrations").run(&pool).await?;
        Ok(Some(pool))
    }

    pub(in crate::workspace) async fn user(db: &PgPool, label: &str) -> Result<Uuid, sqlx::Error> {
        let id = Uuid::new_v4();
        sqlx::query(
            "insert into users (id, email, display_name, created_at, username)
             values ($1, $2, $3, now(), $4)",
        )
        .bind(id)
        .bind(format!("{label}-{}@example.test", id.simple()))
        .bind(label)
        .bind(format!("u{}", id.simple()))
        .execute(db)
        .await?;
        Ok(id)
    }

    pub(in crate::workspace) async fn project(
        db: &PgPool,
        owner: Uuid,
    ) -> Result<Uuid, sqlx::Error> {
        let id = Uuid::new_v4();
        sqlx::query(
            "insert into projects (id, owner_user_id, name, created_at, project_type)
             values ($1, $2, 'Naskah uji', now() - interval '1 day', 'typst')",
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

    #[tokio::test]
    async fn trash_is_per_user_and_hidden_unless_archived_projects_are_listed(
    ) -> Result<(), Box<dyn std::error::Error>> {
        let Some(db) = migrated_test_pool().await? else {
            return Ok(());
        };
        let owner = user(&db, "pemilik").await?;
        let other = user(&db, "rekan").await?;
        let id = project(&db, owner).await?;
        assert!(!is_project_trashed_by(&db, id, owner).await?);

        set_project_trashed(&db, id, owner, true).await?;
        set_project_trashed(&db, id, owner, true).await?;
        assert!(is_project_trashed_by(&db, id, owner).await?);
        assert!(!is_project_trashed_by(&db, id, other).await?);

        let listed = list_for_user(&db, owner, &[id], true, None).await?;
        assert!(listed
            .first()
            .is_some_and(|record| record.trashed_at.is_some()));
        assert!(list_for_user(&db, owner, &[id], false, None)
            .await?
            .is_empty());
        let for_other = list_for_user(&db, other, &[id], false, None).await?;
        assert!(for_other
            .first()
            .is_some_and(|record| record.trashed_at.is_none()));

        set_project_trashed(&db, id, owner, false).await?;
        assert!(!is_project_trashed_by(&db, id, owner).await?);
        assert_eq!(
            list_for_user(&db, owner, &[id], false, None).await?.len(),
            1
        );
        Ok(())
    }
}
