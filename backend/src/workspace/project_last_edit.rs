//! Naskah FSTI: who last edited a project, for "edited 5 minutes ago by …".
//!
//! One row per project. Realtime typing records here inside its update
//! transaction; file, document, and upload requests record after they
//! succeed. A run of edits by the same person only rewrites the row every few
//! seconds, so typing does not add a write per keystroke batch.

use chrono::{DateTime, Utc};
use sqlx::{PgConnection, PgPool};
use tracing::warn;
use uuid::Uuid;

pub(crate) async fn record_project_edit_in(
    connection: &mut PgConnection,
    project_id: Uuid,
    user_id: Option<Uuid>,
    edited_at: DateTime<Utc>,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "insert into project_last_edits (project_id, user_id, edited_at)
         values ($1, $2, $3)
         on conflict (project_id) do update
         set user_id = excluded.user_id,
             edited_at = excluded.edited_at
         where project_last_edits.user_id is distinct from excluded.user_id
            or project_last_edits.edited_at < excluded.edited_at - interval '10 seconds'",
    )
    .bind(project_id)
    .bind(user_id)
    .bind(edited_at)
    .execute(connection)
    .await?;
    Ok(())
}

/// Records an edit made through a request that has already succeeded. The
/// attribution is a convenience, so a failure is logged and not returned.
pub(crate) async fn record_project_edit(db: &PgPool, project_id: Uuid, user_id: Option<Uuid>) {
    let result = async {
        let mut connection = db.acquire().await?;
        record_project_edit_in(&mut connection, project_id, user_id, Utc::now()).await
    }
    .await;
    if let Err(error) = result {
        warn!(%error, %project_id, "project last-edit attribution was not recorded");
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::workspace::project_trash_state::tests::{migrated_test_pool, project, user};
    use crate::workspace::projects_persistence::list_for_user;
    use chrono::Duration;

    async fn editor(db: &PgPool, user: Uuid, id: Uuid) -> Result<Option<Uuid>, sqlx::Error> {
        Ok(list_for_user(db, user, &[id], true, None)
            .await?
            .first()
            .and_then(|record| record.last_edited_by_user_id))
    }

    async fn touch_document(db: &PgPool, id: Uuid, at: DateTime<Utc>) -> Result<(), sqlx::Error> {
        sqlx::query(
            "insert into documents (id, project_id, path, content, updated_at)
             values ($1, $2, $3, '', $4)",
        )
        .bind(Uuid::new_v4())
        .bind(id)
        .bind(format!("bab-{}.typ", Uuid::new_v4().simple()))
        .bind(at)
        .execute(db)
        .await?;
        Ok(())
    }

    #[tokio::test]
    async fn the_latest_attributed_change_names_the_editor(
    ) -> Result<(), Box<dyn std::error::Error>> {
        let Some(db) = migrated_test_pool().await? else {
            return Ok(());
        };
        let owner = user(&db, "pemilik").await?;
        let colleague = user(&db, "rekan").await?;
        let id = project(&db, owner).await?;
        assert_eq!(editor(&db, owner, id).await?, None);

        let now = Utc::now();
        let mut connection = db.acquire().await?;
        record_project_edit_in(&mut connection, id, Some(owner), now - Duration::minutes(5))
            .await?;
        assert_eq!(editor(&db, owner, id).await?, Some(owner));

        // Another person takes over at once; the same person within a few
        // seconds does not rewrite the row.
        record_project_edit_in(
            &mut connection,
            id,
            Some(colleague),
            now - Duration::minutes(4),
        )
        .await?;
        record_project_edit_in(
            &mut connection,
            id,
            Some(colleague),
            now - Duration::minutes(4) + Duration::seconds(3),
        )
        .await?;
        let stored: DateTime<Utc> =
            sqlx::query_scalar("select edited_at from project_last_edits where project_id = $1")
                .bind(id)
                .fetch_one(&db)
                .await?;
        assert!(stored < now - Duration::minutes(4) + Duration::seconds(1));
        assert_eq!(editor(&db, owner, id).await?, Some(colleague));

        // The realtime text lands in documents a little later: still attributed.
        touch_document(&db, id, now - Duration::minutes(2)).await?;
        assert_eq!(editor(&db, owner, id).await?, Some(colleague));

        // A much later change nobody recorded hides the name rather than guess.
        touch_document(&db, id, now + Duration::minutes(20)).await?;
        assert_eq!(editor(&db, owner, id).await?, None);

        // Guests are recorded without an account.
        record_project_edit_in(&mut connection, id, None, now + Duration::minutes(21)).await?;
        assert_eq!(editor(&db, owner, id).await?, None);
        Ok(())
    }
}
