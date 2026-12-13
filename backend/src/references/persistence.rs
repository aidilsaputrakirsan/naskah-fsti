//! Storage of Zotero connections and project .bib links.

use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::postgres::PgRow;
use sqlx::{FromRow, PgPool, Row};
use uuid::Uuid;

pub(super) struct ConnectionRecord {
    pub zotero_user_id: i64,
    pub zotero_username: String,
    pub encrypted_api_key: Vec<u8>,
    pub created_at: DateTime<Utc>,
}

impl<'row> FromRow<'row, PgRow> for ConnectionRecord {
    fn from_row(row: &'row PgRow) -> Result<Self, sqlx::Error> {
        Ok(Self {
            zotero_user_id: row.try_get("zotero_user_id")?,
            zotero_username: row.try_get("zotero_username")?,
            encrypted_api_key: row.try_get("encrypted_api_key")?,
            created_at: row.try_get("created_at")?,
        })
    }
}

pub(super) async fn find_connection(
    db: &PgPool,
    user_id: Uuid,
) -> Result<Option<ConnectionRecord>, sqlx::Error> {
    sqlx::query_as::<_, ConnectionRecord>(
        "select zotero_user_id, zotero_username, encrypted_api_key, created_at
         from zotero_connections where user_id = $1",
    )
    .bind(user_id)
    .fetch_optional(db)
    .await
}

pub(super) async fn upsert_connection(
    db: &PgPool,
    user_id: Uuid,
    zotero_user_id: i64,
    zotero_username: &str,
    encrypted_api_key: &[u8],
) -> Result<ConnectionRecord, sqlx::Error> {
    sqlx::query_as::<_, ConnectionRecord>(
        "insert into zotero_connections (
             user_id, zotero_user_id, zotero_username, encrypted_api_key, created_at, updated_at
         ) values ($1, $2, $3, $4, now(), now())
         on conflict (user_id) do update set
             zotero_user_id = excluded.zotero_user_id,
             zotero_username = excluded.zotero_username,
             encrypted_api_key = excluded.encrypted_api_key,
             updated_at = now()
         returning zotero_user_id, zotero_username, encrypted_api_key, created_at",
    )
    .bind(user_id)
    .bind(zotero_user_id)
    .bind(zotero_username)
    .bind(encrypted_api_key)
    .fetch_one(db)
    .await
}

pub(super) async fn delete_connection(db: &PgPool, user_id: Uuid) -> Result<bool, sqlx::Error> {
    Ok(
        sqlx::query("delete from zotero_connections where user_id = $1")
            .bind(user_id)
            .execute(db)
            .await?
            .rows_affected()
            > 0,
    )
}

/// A project .bib file generated from a Zotero library or collection.
#[derive(Debug, Clone, Serialize, utoipa::ToSchema)]
pub(crate) struct ProjectZoteroLink {
    pub path: String,
    /// `user` or `group`.
    pub library_type: String,
    pub library_id: i64,
    pub library_name: String,
    pub collection_key: Option<String>,
    pub collection_name: Option<String>,
    pub linked_by: Option<Uuid>,
    pub last_synced_by: Option<Uuid>,
    pub last_synced_at: DateTime<Utc>,
    pub entry_count: i32,
}

impl<'row> FromRow<'row, PgRow> for ProjectZoteroLink {
    fn from_row(row: &'row PgRow) -> Result<Self, sqlx::Error> {
        Ok(Self {
            path: row.try_get("path")?,
            library_type: row.try_get("library_type")?,
            library_id: row.try_get("library_id")?,
            library_name: row.try_get("library_name")?,
            collection_key: row.try_get("collection_key")?,
            collection_name: row.try_get("collection_name")?,
            linked_by: row.try_get("linked_by")?,
            last_synced_by: row.try_get("last_synced_by")?,
            last_synced_at: row.try_get("last_synced_at")?,
            entry_count: row.try_get("entry_count")?,
        })
    }
}

pub(super) async fn list_links(
    db: &PgPool,
    project_id: Uuid,
) -> Result<Vec<ProjectZoteroLink>, sqlx::Error> {
    sqlx::query_as::<_, ProjectZoteroLink>(
        "select path, library_type, library_id, library_name, collection_key,
                collection_name, linked_by, last_synced_by, last_synced_at, entry_count
         from project_zotero_links where project_id = $1 order by path",
    )
    .bind(project_id)
    .fetch_all(db)
    .await
}

pub(super) struct LinkWrite<'value> {
    pub project_id: Uuid,
    pub path: &'value str,
    pub library_type: &'value str,
    pub library_id: i64,
    pub library_name: &'value str,
    pub collection_key: Option<&'value str>,
    pub collection_name: Option<&'value str>,
    pub actor: Uuid,
    pub entry_count: i32,
}

pub(super) async fn upsert_link(
    db: &PgPool,
    link: &LinkWrite<'_>,
) -> Result<ProjectZoteroLink, sqlx::Error> {
    sqlx::query_as::<_, ProjectZoteroLink>(
        "insert into project_zotero_links (
             project_id, path, library_type, library_id, library_name, collection_key,
             collection_name, linked_by, last_synced_by, last_synced_at, entry_count
         ) values ($1, $2, $3, $4, $5, $6, $7, $8, $8, now(), $9)
         on conflict (project_id, path) do update set
             library_type = excluded.library_type,
             library_id = excluded.library_id,
             library_name = excluded.library_name,
             collection_key = excluded.collection_key,
             collection_name = excluded.collection_name,
             last_synced_by = excluded.last_synced_by,
             last_synced_at = excluded.last_synced_at,
             entry_count = excluded.entry_count
         returning path, library_type, library_id, library_name, collection_key,
                   collection_name, linked_by, last_synced_by, last_synced_at, entry_count",
    )
    .bind(link.project_id)
    .bind(link.path)
    .bind(link.library_type)
    .bind(link.library_id)
    .bind(link.library_name)
    .bind(link.collection_key)
    .bind(link.collection_name)
    .bind(link.actor)
    .bind(link.entry_count)
    .fetch_one(db)
    .await
}

pub(super) async fn delete_link(
    db: &PgPool,
    project_id: Uuid,
    path: &str,
) -> Result<bool, sqlx::Error> {
    Ok(
        sqlx::query("delete from project_zotero_links where project_id = $1 and path = $2")
            .bind(project_id)
            .bind(path)
            .execute(db)
            .await?
            .rows_affected()
            > 0,
    )
}
