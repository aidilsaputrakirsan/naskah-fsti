//! Naskah FSTI: line comment threads owned by Workspace.
//!
//! A thread is a root comment anchored to one line of a text document; replies
//! hang off the root. Rows keep the author id only; display names are resolved
//! through the Access identity facade when a list is returned.

use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::postgres::PgRow;
use sqlx::{FromRow, PgPool, Row};
use uuid::Uuid;

pub(crate) const MAX_COMMENT_BODY_CHARS: usize = 5000;
pub(crate) const MAX_QUOTED_TEXT_CHARS: usize = 500;
pub(crate) const MAX_PROJECT_COMMENTS: i64 = 5000;
pub(crate) const MAX_LINE_NUMBER: i32 = 1_000_000;

#[derive(Clone, Debug)]
pub(super) struct CommentRecord {
    pub id: Uuid,
    pub parent_id: Option<Uuid>,
    pub actor_user_id: Option<Uuid>,
    pub body: String,
    pub document_path: Option<String>,
    pub line_number: Option<i32>,
    pub quoted_text: Option<String>,
    pub created_at: DateTime<Utc>,
    pub edited_at: Option<DateTime<Utc>>,
    pub resolved_at: Option<DateTime<Utc>>,
    pub resolved_by: Option<Uuid>,
}

impl<'row> FromRow<'row, PgRow> for CommentRecord {
    fn from_row(row: &'row PgRow) -> Result<Self, sqlx::Error> {
        Ok(Self {
            id: row.try_get("id")?,
            parent_id: row.try_get("parent_id")?,
            actor_user_id: row.try_get("actor_user_id")?,
            body: row.try_get("body")?,
            document_path: row.try_get("document_path")?,
            line_number: row.try_get("line_number")?,
            quoted_text: row.try_get("quoted_text")?,
            created_at: row.try_get("created_at")?,
            edited_at: row.try_get("edited_at")?,
            resolved_at: row.try_get("resolved_at")?,
            resolved_by: row.try_get("resolved_by")?,
        })
    }
}

macro_rules! comment_columns {
    () => {
        "id, parent_id, actor_user_id, body, document_path, line_number, \
         quoted_text, created_at, edited_at, resolved_at, resolved_by"
    };
}

/// One comment as returned to a project member, with what the viewer may do.
#[derive(Clone, Debug, Serialize, utoipa::ToSchema)]
pub(crate) struct ProjectComment {
    pub id: Uuid,
    /// Root comment of the thread; absent on the root itself.
    pub parent_id: Option<Uuid>,
    pub document_path: Option<String>,
    pub line_number: Option<i32>,
    pub quoted_text: Option<String>,
    pub body: String,
    pub author_user_id: Option<Uuid>,
    /// Absent when the author deleted their account.
    pub author_name: Option<String>,
    pub created_at: DateTime<Utc>,
    pub edited_at: Option<DateTime<Utc>>,
    pub resolved_at: Option<DateTime<Utc>>,
    pub resolved_by_name: Option<String>,
    pub can_edit: bool,
    pub can_delete: bool,
    pub can_resolve: bool,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub(crate) struct ProjectCommentListResponse {
    pub comments: Vec<ProjectComment>,
}

/// What the viewing member may do, decided by the HTTP edge from the role.
#[derive(Clone, Copy, Debug)]
pub(crate) struct CommentViewer {
    pub user_id: Uuid,
    pub can_write: bool,
    pub can_manage: bool,
}

impl CommentViewer {
    /// Authors edit their own words; nobody edits someone else's.
    pub(crate) fn may_edit(&self, author: Option<Uuid>) -> bool {
        author == Some(self.user_id)
    }

    /// Authors and project managers may delete a comment.
    pub(crate) fn may_delete(&self, author: Option<Uuid>) -> bool {
        self.may_edit(author) || self.can_manage
    }

    /// The thread author and anyone who can edit the project may resolve it.
    pub(crate) fn may_resolve(&self, root_author: Option<Uuid>) -> bool {
        self.may_edit(root_author) || self.can_write
    }
}

#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub(crate) enum CommentInputError {
    #[error("comment body must not be empty")]
    EmptyBody,
    #[error("comment body is too long")]
    BodyTooLong,
    #[error("line number is out of range")]
    InvalidLine,
}

/// Trims and checks a comment body.
pub(crate) fn normalize_body(body: &str) -> Result<String, CommentInputError> {
    let body = body.trim();
    if body.is_empty() {
        return Err(CommentInputError::EmptyBody);
    }
    if body.chars().count() > MAX_COMMENT_BODY_CHARS {
        return Err(CommentInputError::BodyTooLong);
    }
    Ok(body.to_owned())
}

/// Keeps the quoted line short; it only helps relocate the line.
pub(crate) fn normalize_quote(quote: Option<&str>) -> Option<String> {
    let quote = quote?.trim_end_matches(['\r', '\n']);
    Some(quote.chars().take(MAX_QUOTED_TEXT_CHARS).collect())
}

pub(crate) fn validate_line(line: i32) -> Result<i32, CommentInputError> {
    if (1..=MAX_LINE_NUMBER).contains(&line) {
        Ok(line)
    } else {
        Err(CommentInputError::InvalidLine)
    }
}

pub(super) async fn list_comments(
    db: &PgPool,
    project_id: Uuid,
) -> Result<Vec<CommentRecord>, sqlx::Error> {
    sqlx::query_as::<_, CommentRecord>(concat!(
        "select ",
        comment_columns!(),
        " from comments
         where project_id = $1
         order by created_at, id
         limit $2"
    ))
    .bind(project_id)
    .bind(MAX_PROJECT_COMMENTS)
    .fetch_all(db)
    .await
}

pub(super) async fn find_comment(
    db: &PgPool,
    project_id: Uuid,
    comment_id: Uuid,
) -> Result<Option<CommentRecord>, sqlx::Error> {
    sqlx::query_as::<_, CommentRecord>(concat!(
        "select ",
        comment_columns!(),
        " from comments where project_id = $1 and id = $2"
    ))
    .bind(project_id)
    .bind(comment_id)
    .fetch_optional(db)
    .await
}

pub(super) async fn document_exists(
    db: &PgPool,
    project_id: Uuid,
    path: &str,
) -> Result<bool, sqlx::Error> {
    sqlx::query_scalar::<_, bool>(
        "select exists(select 1 from documents where project_id = $1 and path = $2)",
    )
    .bind(project_id)
    .bind(path)
    .fetch_one(db)
    .await
}

pub(super) async fn count_comments(db: &PgPool, project_id: Uuid) -> Result<i64, sqlx::Error> {
    sqlx::query_scalar::<_, i64>("select count(*) from comments where project_id = $1")
        .bind(project_id)
        .fetch_one(db)
        .await
}

pub(super) struct NewComment<'value> {
    pub project_id: Uuid,
    pub parent_id: Option<Uuid>,
    pub actor_user_id: Uuid,
    pub body: &'value str,
    pub document_path: Option<&'value str>,
    pub line_number: Option<i32>,
    pub quoted_text: Option<&'value str>,
}

pub(super) async fn insert_comment(
    db: &PgPool,
    comment: &NewComment<'_>,
) -> Result<CommentRecord, sqlx::Error> {
    sqlx::query_as::<_, CommentRecord>(concat!(
        "insert into comments (
             id, project_id, parent_id, actor_user_id, body, document_path,
             line_number, quoted_text, created_at
         ) values ($1, $2, $3, $4, $5, $6, $7, $8, now())
         returning ",
        comment_columns!(),
        ""
    ))
    .bind(Uuid::new_v4())
    .bind(comment.project_id)
    .bind(comment.parent_id)
    .bind(comment.actor_user_id)
    .bind(comment.body)
    .bind(comment.document_path)
    .bind(comment.line_number)
    .bind(comment.quoted_text)
    .fetch_one(db)
    .await
}

pub(super) async fn update_body(
    db: &PgPool,
    project_id: Uuid,
    comment_id: Uuid,
    body: &str,
) -> Result<Option<CommentRecord>, sqlx::Error> {
    sqlx::query_as::<_, CommentRecord>(concat!(
        "update comments set body = $3, edited_at = now()
         where project_id = $1 and id = $2
         returning ",
        comment_columns!(),
        ""
    ))
    .bind(project_id)
    .bind(comment_id)
    .bind(body)
    .fetch_optional(db)
    .await
}

pub(super) async fn set_resolution(
    db: &PgPool,
    project_id: Uuid,
    comment_id: Uuid,
    resolved_by: Option<Uuid>,
) -> Result<Option<CommentRecord>, sqlx::Error> {
    sqlx::query_as::<_, CommentRecord>(concat!(
        "update comments
         set resolved_at = case when $3::uuid is null then null else now() end,
             resolved_by = $3
         where project_id = $1 and id = $2 and parent_id is null
         returning ",
        comment_columns!(),
        ""
    ))
    .bind(project_id)
    .bind(comment_id)
    .bind(resolved_by)
    .fetch_optional(db)
    .await
}

pub(super) async fn delete_comment(
    db: &PgPool,
    project_id: Uuid,
    comment_id: Uuid,
) -> Result<bool, sqlx::Error> {
    Ok(
        sqlx::query("delete from comments where project_id = $1 and id = $2")
            .bind(project_id)
            .bind(comment_id)
            .execute(db)
            .await?
            .rows_affected()
            > 0,
    )
}

/// Comments written by one account, for "download my data".
#[derive(Serialize)]
pub(super) struct AuthoredComment {
    pub project_id: Uuid,
    pub document_path: Option<String>,
    pub line_number: Option<i32>,
    pub body: String,
    pub created_at: DateTime<Utc>,
}

pub(super) async fn list_authored_comments(
    db: &PgPool,
    user_id: Uuid,
) -> Result<Vec<AuthoredComment>, sqlx::Error> {
    let rows = sqlx::query(
        "select c.project_id,
                coalesce(c.document_path, root.document_path) as document_path,
                coalesce(c.line_number, root.line_number) as line_number,
                c.body, c.created_at
         from comments c
         left join comments root on root.id = c.parent_id
         where c.actor_user_id = $1
         order by c.created_at",
    )
    .bind(user_id)
    .fetch_all(db)
    .await?;
    rows.iter()
        .map(|row| {
            Ok(AuthoredComment {
                project_id: row.try_get("project_id")?,
                document_path: row.try_get("document_path")?,
                line_number: row.try_get("line_number")?,
                body: row.try_get("body")?,
                created_at: row.try_get("created_at")?,
            })
        })
        .collect()
}

/// Builds the member view. `names` maps user ids to display names.
pub(super) fn present(
    records: Vec<CommentRecord>,
    viewer: CommentViewer,
    names: &std::collections::HashMap<Uuid, String>,
) -> Vec<ProjectComment> {
    let root_authors: std::collections::HashMap<Uuid, Option<Uuid>> = records
        .iter()
        .filter(|record| record.parent_id.is_none())
        .map(|record| (record.id, record.actor_user_id))
        .collect();
    records
        .into_iter()
        .map(|record| {
            let is_root = record.parent_id.is_none();
            let root_author = match record.parent_id {
                None => record.actor_user_id,
                Some(parent) => root_authors.get(&parent).copied().flatten(),
            };
            ProjectComment {
                id: record.id,
                parent_id: record.parent_id,
                document_path: record.document_path,
                line_number: record.line_number,
                quoted_text: record.quoted_text,
                author_name: record
                    .actor_user_id
                    .and_then(|user| names.get(&user).cloned()),
                resolved_by_name: record
                    .resolved_by
                    .and_then(|user| names.get(&user).cloned()),
                can_edit: viewer.may_edit(record.actor_user_id),
                can_delete: viewer.may_delete(record.actor_user_id),
                can_resolve: is_root && viewer.may_resolve(root_author),
                author_user_id: record.actor_user_id,
                body: record.body,
                created_at: record.created_at,
                edited_at: record.edited_at,
                resolved_at: record.resolved_at,
            }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn viewer(can_write: bool, can_manage: bool) -> (Uuid, CommentViewer) {
        let user_id = Uuid::new_v4();
        (
            user_id,
            CommentViewer {
                user_id,
                can_write,
                can_manage,
            },
        )
    }

    #[test]
    fn readers_may_only_touch_their_own_comments() {
        let (me, reader) = viewer(false, false);
        let other = Some(Uuid::new_v4());
        assert!(reader.may_edit(Some(me)));
        assert!(reader.may_delete(Some(me)));
        assert!(reader.may_resolve(Some(me)));
        assert!(!reader.may_edit(other));
        assert!(!reader.may_delete(other));
        assert!(!reader.may_resolve(other));
        assert!(!reader.may_delete(None));
    }

    #[test]
    fn writers_resolve_and_managers_delete_any_thread() {
        let other = Some(Uuid::new_v4());
        let (_, writer) = viewer(true, false);
        assert!(writer.may_resolve(other));
        assert!(!writer.may_delete(other));
        assert!(!writer.may_edit(other));
        let (_, manager) = viewer(true, true);
        assert!(manager.may_delete(other));
        assert!(!manager.may_edit(other));
    }

    #[test]
    fn body_is_trimmed_and_bounded() {
        assert_eq!(normalize_body("  halo  "), Ok("halo".to_owned()));
        assert_eq!(normalize_body("   "), Err(CommentInputError::EmptyBody));
        let long = "a".repeat(MAX_COMMENT_BODY_CHARS + 1);
        assert_eq!(normalize_body(&long), Err(CommentInputError::BodyTooLong));
        assert_eq!(validate_line(0), Err(CommentInputError::InvalidLine));
        assert_eq!(validate_line(12), Ok(12));
        let quote = "é".repeat(MAX_QUOTED_TEXT_CHARS + 10);
        assert_eq!(
            normalize_quote(Some(&quote)).map(|value| value.chars().count()),
            Some(MAX_QUOTED_TEXT_CHARS)
        );
    }

    #[test]
    fn replies_inherit_resolve_rights_from_the_root_only() {
        let (me, reader) = viewer(false, false);
        let root = CommentRecord {
            id: Uuid::new_v4(),
            parent_id: None,
            actor_user_id: Some(me),
            body: "akar".into(),
            document_path: Some("main.typ".into()),
            line_number: Some(3),
            quoted_text: None,
            created_at: Utc::now(),
            edited_at: None,
            resolved_at: None,
            resolved_by: None,
        };
        let reply = CommentRecord {
            id: Uuid::new_v4(),
            parent_id: Some(root.id),
            actor_user_id: Some(Uuid::new_v4()),
            body: "balasan".into(),
            ..root.clone()
        };
        let mut names = std::collections::HashMap::new();
        names.insert(me, "Saya".to_owned());
        let view = present(vec![root, reply], reader, &names);
        assert_eq!(view.len(), 2);
        assert!(view
            .iter()
            .any(|comment| comment.can_resolve && comment.parent_id.is_none()));
        let reply = view.iter().find(|comment| comment.parent_id.is_some());
        assert!(reply.is_some_and(|reply| !reply.can_resolve
            && !reply.can_edit
            && reply.author_name.is_none()));
    }
}

#[cfg(test)]
mod database_tests {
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

    #[tokio::test]
    async fn threads_replies_resolution_and_moves() -> Result<(), Box<dyn std::error::Error>> {
        let Some(db) = migrated_test_pool().await? else {
            return Ok(());
        };
        let user_id = Uuid::new_v4();
        let project_id = Uuid::new_v4();
        sqlx::query(
            "insert into users (id, email, display_name, created_at, username)
             values ($1, $2, 'Komentator', now(), $3)",
        )
        .bind(user_id)
        .bind(format!("c-{}@example.test", user_id.simple()))
        .bind(format!("c{}", user_id.simple()))
        .execute(&db)
        .await?;
        sqlx::query(
            "insert into projects (id, owner_user_id, name, created_at, project_type)
             values ($1, $2, 'Komentar', now(), 'typst')",
        )
        .bind(project_id)
        .bind(user_id)
        .execute(&db)
        .await?;
        sqlx::query(
            "insert into documents (id, project_id, path, content, updated_at, change_sequence)
             values ($1, $2, 'bab/satu.typ', 'a\nb', now(), nextval('documents_change_sequence_seq'))",
        )
        .bind(Uuid::new_v4())
        .bind(project_id)
        .execute(&db)
        .await?;
        assert!(document_exists(&db, project_id, "bab/satu.typ").await?);
        assert!(!document_exists(&db, project_id, "tidak-ada.typ").await?);

        let root = insert_comment(
            &db,
            &NewComment {
                project_id,
                parent_id: None,
                actor_user_id: user_id,
                body: "Perjelas kalimat ini",
                document_path: Some("bab/satu.typ"),
                line_number: Some(2),
                quoted_text: Some("b"),
            },
        )
        .await?;
        let reply = insert_comment(
            &db,
            &NewComment {
                project_id,
                parent_id: Some(root.id),
                actor_user_id: user_id,
                body: "Sudah diperbaiki",
                document_path: None,
                line_number: None,
                quoted_text: None,
            },
        )
        .await?;
        assert_eq!(count_comments(&db, project_id).await?, 2);

        // A reply cannot be resolved; the thread root can.
        assert!(set_resolution(&db, project_id, reply.id, Some(user_id))
            .await?
            .is_none());
        let resolved = set_resolution(&db, project_id, root.id, Some(user_id)).await?;
        assert!(resolved.is_some_and(|record| record.resolved_at.is_some()));
        let reopened = set_resolution(&db, project_id, root.id, None).await?;
        assert!(reopened.is_some_and(|record| record.resolved_at.is_none()));

        // Moving the folder carries the thread along.
        let mut connection = db.acquire().await?;
        super::super::files_persistence::move_subtree(
            &mut connection,
            project_id,
            "bab",
            "isi",
            Utc::now(),
        )
        .await?;
        drop(connection);
        let moved = find_comment(&db, project_id, root.id).await?;
        assert_eq!(
            moved.and_then(|record| record.document_path),
            Some("isi/satu.typ".to_owned())
        );

        let authored = list_authored_comments(&db, user_id).await?;
        assert_eq!(authored.len(), 2);
        assert!(authored
            .iter()
            .all(|comment| comment.document_path.as_deref() == Some("isi/satu.typ")));

        // Deleting the root removes its replies.
        assert!(delete_comment(&db, project_id, root.id).await?);
        assert_eq!(count_comments(&db, project_id).await?, 0);
        assert!(list_comments(&db, project_id).await?.is_empty());

        sqlx::query("delete from projects where id = $1")
            .bind(project_id)
            .execute(&db)
            .await?;
        sqlx::query("delete from users where id = $1")
            .bind(user_id)
            .execute(&db)
            .await?;
        Ok(())
    }
}
