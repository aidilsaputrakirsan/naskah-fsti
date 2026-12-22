//! Storage of the Naskah FSTI campus role on the user account.

use super::campus_policy::CampusRole;
use sqlx::PgPool;
use uuid::Uuid;

pub(crate) async fn campus_role(
    db: &PgPool,
    user_id: Uuid,
) -> Result<Option<CampusRole>, sqlx::Error> {
    let stored: Option<Option<String>> =
        sqlx::query_scalar("select campus_role from users where id = $1")
            .bind(user_id)
            .fetch_optional(db)
            .await?;
    Ok(stored.flatten().as_deref().and_then(CampusRole::parse))
}

/// Records the role derived from the latest verified sign-in, so a moved
/// account (for example a graduate who becomes staff) follows its email domain.
pub(crate) async fn set_campus_role(
    db: &PgPool,
    user_id: Uuid,
    role: Option<CampusRole>,
) -> Result<(), sqlx::Error> {
    sqlx::query("update users set campus_role = $2 where id = $1")
        .bind(user_id)
        .bind(role.map(CampusRole::as_str))
        .execute(db)
        .await?;
    Ok(())
}

/// Account metadata an administrator may see. Never includes document content.
#[derive(Clone, Debug)]
pub(crate) struct AccountSummary {
    pub user_id: Uuid,
    pub email: String,
    pub display_name: String,
    pub campus_role: Option<CampusRole>,
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub last_login_at: Option<chrono::DateTime<chrono::Utc>>,
}

pub(crate) async fn account_summaries(db: &PgPool) -> Result<Vec<AccountSummary>, sqlx::Error> {
    use sqlx::Row;
    let rows = sqlx::query(
        "select id, email, display_name, campus_role, created_at, last_login_at
         from users
         order by lower(email)",
    )
    .fetch_all(db)
    .await?;
    Ok(rows
        .into_iter()
        .map(|row| AccountSummary {
            user_id: row.get("id"),
            email: row.get("email"),
            display_name: row.get("display_name"),
            campus_role: row
                .get::<Option<String>, _>("campus_role")
                .as_deref()
                .and_then(CampusRole::parse),
            created_at: row.get("created_at"),
            last_login_at: row.get("last_login_at"),
        })
        .collect())
}

pub(crate) async fn account_summary(
    db: &PgPool,
    user_id: Uuid,
) -> Result<Option<AccountSummary>, sqlx::Error> {
    Ok(account_summaries(db)
        .await?
        .into_iter()
        .find(|account| account.user_id == user_id))
}

/// Naskah FSTI: removes the account row. The caller deletes the account's own
/// projects first; sessions, tokens, memberships and grants cascade.
pub(crate) async fn delete_account(db: &PgPool, user_id: Uuid) -> Result<bool, sqlx::Error> {
    let result = sqlx::query("delete from users where id = $1")
        .bind(user_id)
        .execute(db)
        .await?;
    Ok(result.rows_affected() > 0)
}
