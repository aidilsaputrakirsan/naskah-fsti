//! Authenticated account and session persistence.

use chrono::{DateTime, Utc};
use sqlx::{PgConnection, PgPool, Row};
use uuid::Uuid;

pub(crate) struct AuthenticatedUserRecord {
    pub id: Uuid,
    pub email: String,
    pub username: String,
    pub display_name: String,
}

pub(crate) async fn find_user(
    db: &PgPool,
    user_id: Uuid,
) -> Result<Option<AuthenticatedUserRecord>, sqlx::Error> {
    let row = sqlx::query(
        "select id, email, username, display_name
         from users
         where id = $1",
    )
    .bind(user_id)
    .fetch_optional(db)
    .await?;
    Ok(row.map(|value| AuthenticatedUserRecord {
        id: value.get("id"),
        email: value.get("email"),
        username: value.get("username"),
        display_name: value.get("display_name"),
    }))
}

pub(crate) struct SessionWrite<'value> {
    pub token_fingerprint: &'value [u8],
    pub user_id: Uuid,
    pub issued_at: DateTime<Utc>,
    pub expires_at: DateTime<Utc>,
    pub user_agent: &'value str,
    pub ip_address: &'value str,
}

pub(crate) async fn insert_session(
    connection: &mut PgConnection,
    session: &SessionWrite<'_>,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "insert into auth_sessions
           (session_token_fingerprint, user_id, issued_at, expires_at, user_agent, ip_address)
         values ($1, $2, $3, $4, $5, $6)",
    )
    .bind(session.token_fingerprint)
    .bind(session.user_id)
    .bind(session.issued_at)
    .bind(session.expires_at)
    .bind(session.user_agent)
    .bind(session.ip_address)
    .execute(&mut *connection)
    .await?;
    // Naskah FSTI: remembered on the account for the admin list, since
    // sessions disappear on sign-out.
    sqlx::query("update users set last_login_at = $2 where id = $1")
        .bind(session.user_id)
        .bind(session.issued_at)
        .execute(connection)
        .await?;
    Ok(())
}

pub(crate) async fn delete_session(
    connection: &mut PgConnection,
    token_fingerprint: &[u8],
) -> Result<(), sqlx::Error> {
    sqlx::query("delete from auth_sessions where session_token_fingerprint = $1")
        .bind(token_fingerprint)
        .execute(connection)
        .await?;
    Ok(())
}

pub(crate) async fn session_user_id(
    db: &PgPool,
    token_fingerprint: &[u8],
) -> Result<Option<Uuid>, sqlx::Error> {
    sqlx::query_scalar(
        "select user_id
         from auth_sessions
         where session_token_fingerprint = $1 and expires_at > now()",
    )
    .bind(token_fingerprint)
    .fetch_optional(db)
    .await
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::access::campus_role_persistence::account_summaries;
    use chrono::TimeZone;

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
    async fn issuing_a_session_records_the_last_login() -> Result<(), Box<dyn std::error::Error>> {
        let Some(db) = migrated_test_pool().await? else {
            return Ok(());
        };
        let user_id = Uuid::new_v4();
        sqlx::query(
            "insert into users (id, email, display_name, created_at, username)
             values ($1, $2, 'Masuk', now(), $3)",
        )
        .bind(user_id)
        .bind(format!("login-{}@example.test", user_id.simple()))
        .bind(format!("l{}", user_id.simple()))
        .execute(&db)
        .await?;
        let last_login = |db: PgPool| async move {
            Ok::<_, sqlx::Error>(
                account_summaries(&db)
                    .await?
                    .into_iter()
                    .find(|account| account.user_id == user_id)
                    .and_then(|account| account.last_login_at),
            )
        };
        assert_eq!(last_login(db.clone()).await?, None);

        let issued_at = Utc
            .with_ymd_and_hms(2026, 12, 22, 8, 30, 0)
            .single()
            .ok_or("time")?;
        let fingerprint = [user_id.as_bytes().as_slice(), user_id.as_bytes().as_slice()].concat();
        let mut connection = db.acquire().await?;
        insert_session(
            &mut connection,
            &SessionWrite {
                token_fingerprint: &fingerprint,
                user_id,
                issued_at,
                expires_at: issued_at + chrono::Duration::hours(12),
                user_agent: "test",
                ip_address: "127.0.0.1",
            },
        )
        .await?;
        // Signing out removes the session but keeps the time on the account.
        delete_session(&mut connection, &fingerprint).await?;
        drop(connection);
        assert_eq!(last_login(db.clone()).await?, Some(issued_at));
        Ok(())
    }
}
