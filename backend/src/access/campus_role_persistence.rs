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
