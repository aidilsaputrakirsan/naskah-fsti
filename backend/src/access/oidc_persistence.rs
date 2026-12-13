//! OIDC state and account persistence.

use chrono::{DateTime, Utc};
use sqlx::PgConnection;

pub(crate) async fn delete_expired_states(
    connection: &mut PgConnection,
) -> Result<(), sqlx::Error> {
    sqlx::query("delete from oidc_states where created_at < now() - interval '15 minutes'")
        .execute(connection)
        .await?;
    Ok(())
}

pub(crate) async fn upsert_state(
    connection: &mut PgConnection,
    state: &str,
    nonce: &str,
    pkce_verifier: &str,
    created_at: DateTime<Utc>,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "insert into oidc_states (state, nonce, pkce_verifier, created_at)
         values ($1, $2, $3, $4)
         on conflict (state) do update
         set nonce = excluded.nonce, pkce_verifier = excluded.pkce_verifier,
             created_at = excluded.created_at",
    )
    .bind(state)
    .bind(nonce)
    .bind(pkce_verifier)
    .bind(created_at)
    .execute(connection)
    .await?;
    Ok(())
}

pub(crate) async fn consume_state(
    connection: &mut PgConnection,
    state: &str,
) -> Result<Option<(String, Option<String>)>, sqlx::Error> {
    sqlx::query_as(
        "delete from oidc_states
         where state = $1
           and created_at > now() - interval '10 minutes'
         returning nonce, pkce_verifier",
    )
    .bind(state)
    .fetch_optional(connection)
    .await
}
