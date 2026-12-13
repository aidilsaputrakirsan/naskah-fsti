//! Naskah FSTI: permanent project deletion.
//!
//! Database rows go through `ON DELETE CASCADE`. Objects in external storage are
//! queued on `object_deletion_queue`, which the existing cleanup worker drains.
//! Only keys under the project's own `projects/{project_id}/` prefix are
//! queued, so an object shared with another project is never removed. The local
//! Git repository and the thumbnail file are removed after the commit.

use crate::collaboration::CollaborationContext;
use crate::object_cleanup::enqueue_object_deletions;
use sqlx::PgPool;
use std::path::Path;
use thiserror::Error;
use tracing::warn;
use uuid::Uuid;

#[derive(Debug, Error)]
pub(crate) enum DeleteProjectError {
    #[error("project {0} does not exist")]
    NotFound(Uuid),
    #[error("project deletion failed")]
    Persistence(#[from] sqlx::Error),
}

#[derive(Clone, Debug)]
pub(crate) struct DeletedProject {
    pub project_id: Uuid,
    pub name: String,
    pub queued_objects: usize,
}

const PROJECT_OBJECT_KEYS_SQL: &str = "
    select object_key from project_assets where project_id = $1
    union
    select ra.object_key from revision_assets ra
      join revisions r on r.id = ra.revision_id where r.project_id = $1
    union
    select rac.object_key from revision_asset_changes rac
      join revisions r on r.id = rac.revision_id
     where r.project_id = $1 and rac.object_key is not null
    union
    select object_key from git_bundle_artifacts where project_id = $1
    union
    select object_key from project_snapshots where project_id = $1";

pub(crate) fn project_owned_object_keys(project_id: Uuid, keys: Vec<String>) -> Vec<String> {
    let prefix = format!("projects/{project_id}/");
    keys.into_iter()
        .filter(|key| key.starts_with(&prefix))
        .collect()
}

pub(crate) async fn delete_project_permanently(
    db: &PgPool,
    collaboration: &CollaborationContext,
    data_dir: &Path,
    project_id: Uuid,
) -> Result<DeletedProject, DeleteProjectError> {
    let deleted = delete_project_rows(db, project_id).await?;
    // Open editors lose access and reload into "project not found".
    collaboration.access_changed(project_id).await;
    if let Err(error) = crate::versioning::remove_project_repository(project_id).await {
        warn!(%error, %project_id, "deleted project's Git repository could not be removed");
    }
    if let Err(error) =
        super::project_thumbnail::remove_project_thumbnail_file(data_dir, project_id).await
    {
        warn!(%error, %project_id, "deleted project's thumbnail could not be removed");
    }
    Ok(deleted)
}

/// Deletes the rows and queues the project's external objects, in one
/// transaction.
async fn delete_project_rows(
    db: &PgPool,
    project_id: Uuid,
) -> Result<DeletedProject, DeleteProjectError> {
    let mut transaction = db.begin().await?;
    let name: Option<String> =
        sqlx::query_scalar("select name from projects where id = $1 for update")
            .bind(project_id)
            .fetch_optional(&mut *transaction)
            .await?;
    let Some(name) = name else {
        return Err(DeleteProjectError::NotFound(project_id));
    };
    let keys: Vec<String> = sqlx::query_scalar(PROJECT_OBJECT_KEYS_SQL)
        .bind(project_id)
        .fetch_all(&mut *transaction)
        .await?;
    let keys = project_owned_object_keys(project_id, keys);
    enqueue_object_deletions(&mut transaction, &keys).await?;
    sqlx::query("delete from projects where id = $1")
        .bind(project_id)
        .execute(&mut *transaction)
        .await?;
    transaction.commit().await?;
    Ok(DeletedProject {
        project_id,
        name,
        queued_objects: keys.len(),
    })
}

pub(crate) async fn owned_project_ids(
    db: &PgPool,
    user_id: Uuid,
) -> Result<Vec<Uuid>, sqlx::Error> {
    sqlx::query_scalar("select id from projects where owner_user_id = $1 order by created_at")
        .bind(user_id)
        .fetch_all(db)
        .await
}

#[cfg(test)]
mod tests {
    use super::*;

    async fn migrated_test_pool() -> Result<Option<PgPool>, Box<dyn std::error::Error>> {
        let Ok(url) = std::env::var("TEST_DATABASE_URL").or_else(|_| std::env::var("DATABASE_URL"))
        else {
            return Ok(None);
        };
        let pool = PgPool::connect(&url).await?;
        sqlx::migrate!("./migrations").run(&pool).await?;
        Ok(Some(pool))
    }

    async fn user(db: &PgPool, label: &str) -> Result<Uuid, sqlx::Error> {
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

    async fn project(db: &PgPool, owner: Uuid) -> Result<Uuid, sqlx::Error> {
        let id = Uuid::new_v4();
        sqlx::query(
            "insert into projects (id, owner_user_id, name, created_at, project_type)
             values ($1, $2, 'Hapus aku', now(), 'typst')",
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

    async fn asset(db: &PgPool, project: Uuid, key: &str, by: Uuid) -> Result<(), sqlx::Error> {
        sqlx::query(
            "insert into project_assets
               (id, project_id, path, object_key, content_type, size_bytes, uploaded_by,
                created_at, content_revision)
             values ($1, $2, $3, $4, 'image/png', 10, $5, now(), $6)",
        )
        .bind(Uuid::new_v4())
        .bind(project)
        .bind(format!("a-{}.png", Uuid::new_v4().simple()))
        .bind(key)
        .bind(by)
        .bind(Uuid::new_v4())
        .execute(db)
        .await?;
        Ok(())
    }

    #[tokio::test]
    async fn deleting_a_project_removes_rows_and_queues_only_its_objects(
    ) -> Result<(), Box<dyn std::error::Error>> {
        let Some(db) = migrated_test_pool().await? else {
            return Ok(());
        };
        let owner = user(&db, "pemilik").await?;
        let doomed = project(&db, owner).await?;
        let kept = project(&db, owner).await?;
        let own_key = format!("projects/{doomed}/assets/{}", Uuid::new_v4());
        let foreign_key = format!("projects/{kept}/assets/{}", Uuid::new_v4());
        asset(&db, doomed, &own_key, owner).await?;
        asset(&db, doomed, &foreign_key, owner).await?;
        asset(&db, doomed, "inline://x", owner).await?;

        let deleted = delete_project_rows(&db, doomed).await?;
        assert_eq!(deleted.queued_objects, 1);
        let remaining: i64 = sqlx::query_scalar("select count(*) from projects where id = $1")
            .bind(doomed)
            .fetch_one(&db)
            .await?;
        assert_eq!(remaining, 0);
        let queued: Vec<String> = sqlx::query_scalar(
            "select object_key from object_deletion_queue where object_key = any($1)",
        )
        .bind(vec![own_key.clone(), foreign_key])
        .fetch_all(&db)
        .await?;
        assert_eq!(queued, vec![own_key]);
        assert!(matches!(
            delete_project_rows(&db, doomed).await,
            Err(DeleteProjectError::NotFound(_))
        ));
        assert_eq!(owned_project_ids(&db, owner).await?, vec![kept]);
        Ok(())
    }

    #[tokio::test]
    async fn an_account_with_traces_in_other_projects_can_be_deleted(
    ) -> Result<(), Box<dyn std::error::Error>> {
        let Some(db) = migrated_test_pool().await? else {
            return Ok(());
        };
        let colleague = user(&db, "rekan").await?;
        let leaving = user(&db, "pergi").await?;
        let shared = project(&db, colleague).await?;
        sqlx::query(
            "insert into project_roles (project_id, user_id, role, granted_at)
             values ($1, $2, 'ReadWrite', now())",
        )
        .bind(shared)
        .bind(leaving)
        .execute(&db)
        .await?;
        asset(&db, shared, "inline://dari-yang-pergi", leaving).await?;
        sqlx::query(
            "insert into audit_events (id, actor_user_id, event_type, payload, created_at)
             values ($1, $2, 'document.update', '{}'::jsonb, now())",
        )
        .bind(Uuid::new_v4())
        .bind(leaving)
        .execute(&db)
        .await?;

        assert!(crate::access::delete_account(&db, leaving).await?);
        let uploader: Option<Uuid> = sqlx::query_scalar(
            "select uploaded_by from project_assets where object_key = 'inline://dari-yang-pergi'",
        )
        .fetch_one(&db)
        .await?;
        assert_eq!(uploader, None);
        let audit_rows: i64 =
            sqlx::query_scalar("select count(*) from audit_events where actor_user_id = $1")
                .bind(leaving)
                .fetch_one(&db)
                .await?;
        assert_eq!(audit_rows, 1);
        let roles: i64 =
            sqlx::query_scalar("select count(*) from project_roles where project_id = $1")
                .bind(shared)
                .fetch_one(&db)
                .await?;
        assert_eq!(roles, 1);
        Ok(())
    }

    #[test]
    fn only_keys_under_the_project_prefix_are_deleted() {
        let project = Uuid::new_v4();
        let other = Uuid::new_v4();
        let keys = vec![
            format!("projects/{project}/assets/a"),
            format!("projects/{other}/assets/b"),
            String::from("inline://c"),
            format!("shared/projects/{project}/d"),
        ];
        assert_eq!(
            project_owned_object_keys(project, keys),
            vec![format!("projects/{project}/assets/a")]
        );
    }
}
