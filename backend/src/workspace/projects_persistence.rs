//! Project catalog and basic-lifecycle persistence owned by Workspace.

use super::{LatexEngine, ProjectName, ProjectType};
use chrono::{DateTime, Utc};
use sqlx::postgres::PgRow;
use sqlx::{FromRow, PgConnection, PgPool, Row};
use uuid::Uuid;

pub(crate) struct ProjectListRecord {
    pub id: Uuid,
    pub name: String,
    pub project_type: ProjectType,
    pub latex_engine: Option<LatexEngine>,
    pub owner_user_id: Option<Uuid>,
    pub is_template: bool,
    pub created_at: DateTime<Utc>,
    pub last_edited_at: DateTime<Utc>,
    pub archived_at: Option<DateTime<Utc>>,
    pub trashed_at: Option<DateTime<Utc>>,
    pub last_edited_by_user_id: Option<Uuid>,
    pub tag_ids: Vec<Uuid>,
}

impl<'row> FromRow<'row, PgRow> for ProjectListRecord {
    fn from_row(row: &'row PgRow) -> Result<Self, sqlx::Error> {
        Ok(Self {
            id: row.try_get("id")?,
            name: row.try_get("name")?,
            project_type: row.try_get("project_type")?,
            latex_engine: row.try_get("latex_engine")?,
            owner_user_id: row.try_get("owner_user_id")?,
            is_template: row.try_get("is_template")?,
            created_at: row.try_get("created_at")?,
            last_edited_at: row.try_get("last_edited_at")?,
            archived_at: row.try_get("archived_at")?,
            trashed_at: row.try_get("trashed_at")?,
            last_edited_by_user_id: row.try_get("last_edited_by_user_id")?,
            tag_ids: row.try_get("tag_ids")?,
        })
    }
}

pub(crate) async fn list_for_user(
    db: &PgPool,
    actor_user_id: Uuid,
    project_ids: &[Uuid],
    include_archived: bool,
    search_pattern: Option<&str>,
) -> Result<Vec<ProjectListRecord>, sqlx::Error> {
    sqlx::query_as::<_, ProjectListRecord>(
        "select p.id,
                p.name,
                p.project_type,
                settings.latex_engine,
                p.owner_user_id,
                p.is_template,
                p.created_at,
                greatest(
                  p.created_at,
                  coalesce(doc.changed_at, p.created_at),
                  coalesce(asset.changed_at, p.created_at),
                  coalesce(edit.edited_at, p.created_at)
                ) as last_edited_at,
                -- Naskah FSTI: the newest attributed change (a recorded edit or
                -- an upload) names the editor, unless an unattributed document
                -- change came well after it. Realtime text reaches the documents
                -- table a little after the typing, hence the allowance.
                case
                  when attributed.changed_at is null then null
                  when doc.changed_at > attributed.changed_at + interval '10 minutes' then null
                  else attributed.user_id
                end as last_edited_by_user_id,
                archive.archived_at,
                trash.trashed_at,
                -- Naskah FSTI: only the caller's own tags.
                array(
                  select assignment.tag_id
                  from project_tag_assignments assignment
                  join project_tags tag on tag.id = assignment.tag_id
                  where assignment.project_id = p.id and tag.user_id = $1
                  order by lower(tag.name)
                ) as tag_ids
         from projects p
         left join project_settings settings on settings.project_id = p.id
         left join lateral (
           select max(document.updated_at) as changed_at
           from documents document where document.project_id = p.id
         ) doc on true
         left join lateral (
           select uploaded.created_at as changed_at, uploaded.uploaded_by
           from project_assets uploaded where uploaded.project_id = p.id
           order by uploaded.created_at desc limit 1
         ) asset on true
         left join project_last_edits edit on edit.project_id = p.id
         left join lateral (
           select candidate.changed_at, candidate.user_id
           from (values
             (edit.edited_at, edit.user_id),
             (asset.changed_at, asset.uploaded_by)
           ) as candidate(changed_at, user_id)
           where candidate.changed_at is not null
           order by candidate.changed_at desc
           limit 1
         ) attributed on true
         left join project_user_archives archive
           on archive.project_id = p.id and archive.user_id = $1
         left join project_user_trash trash
           on trash.project_id = p.id and trash.user_id = $1
         where p.id = any($2)
           and ($3::boolean = true or (archive.archived_at is null and trash.trashed_at is null))
           and ($4::text is null or p.name ilike $4)
         order by last_edited_at desc",
    )
    .bind(actor_user_id)
    .bind(project_ids)
    .bind(include_archived)
    .bind(search_pattern)
    .fetch_all(db)
    .await
}

pub(crate) async fn rename(
    connection: &mut PgConnection,
    project_id: Uuid,
    name: &ProjectName,
) -> Result<bool, sqlx::Error> {
    Ok(sqlx::query("update projects set name = $2 where id = $1")
        .bind(project_id)
        .bind(name.as_str())
        .execute(connection)
        .await?
        .rows_affected()
        > 0)
}
