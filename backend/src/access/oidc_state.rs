//! One-time OIDC callback state lifecycle.

use super::oidc_persistence;
use chrono::Utc;
use sqlx::PgPool;
use thiserror::Error;

#[derive(Clone, Copy, Debug)]
pub(crate) enum OidcStateOperation {
    Create,
    Consume,
}

#[derive(Clone, Copy, Debug)]
pub(crate) enum OidcStateStage {
    Begin,
    DeleteExpired,
    Write,
    Commit,
}

#[derive(Debug, Error)]
#[error("OIDC state {operation:?} failed during {stage:?}")]
pub(crate) struct OidcStateStoreError {
    operation: OidcStateOperation,
    stage: OidcStateStage,
    #[source]
    source: sqlx::Error,
}

pub(crate) async fn create_oidc_state(
    db: &PgPool,
    state: &str,
    nonce: &str,
    pkce_verifier: &str,
) -> Result<(), OidcStateStoreError> {
    let mut transaction = db.begin().await.map_err(|source| OidcStateStoreError {
        operation: OidcStateOperation::Create,
        stage: OidcStateStage::Begin,
        source,
    })?;
    oidc_persistence::delete_expired_states(&mut transaction)
        .await
        .map_err(|source| OidcStateStoreError {
            operation: OidcStateOperation::Create,
            stage: OidcStateStage::DeleteExpired,
            source,
        })?;
    oidc_persistence::upsert_state(&mut transaction, state, nonce, pkce_verifier, Utc::now())
        .await
        .map_err(|source| OidcStateStoreError {
            operation: OidcStateOperation::Create,
            stage: OidcStateStage::Write,
            source,
        })?;
    transaction
        .commit()
        .await
        .map_err(|source| OidcStateStoreError {
            operation: OidcStateOperation::Create,
            stage: OidcStateStage::Commit,
            source,
        })
}

pub(crate) async fn consume_oidc_state(
    db: &PgPool,
    state: &str,
) -> Result<Option<ConsumedOidcState>, OidcStateStoreError> {
    let mut transaction = db.begin().await.map_err(|source| OidcStateStoreError {
        operation: OidcStateOperation::Consume,
        stage: OidcStateStage::Begin,
        source,
    })?;
    let consumed = oidc_persistence::consume_state(&mut transaction, state)
        .await
        .map_err(|source| OidcStateStoreError {
            operation: OidcStateOperation::Consume,
            stage: OidcStateStage::Write,
            source,
        })?;
    transaction
        .commit()
        .await
        .map_err(|source| OidcStateStoreError {
            operation: OidcStateOperation::Consume,
            stage: OidcStateStage::Commit,
            source,
        })?;
    Ok(consumed.map(|(nonce, pkce_verifier)| ConsumedOidcState {
        nonce,
        pkce_verifier,
    }))
}

/// The secrets stored for one OIDC login while the user is at the provider.
pub(crate) struct ConsumedOidcState {
    pub nonce: String,
    /// `None` only for logins started before PKCE was introduced.
    pub pkce_verifier: Option<String>,
}
