//! Encryption of stored Zotero API keys (AES-256-GCM, account-bound AAD).

use aes_gcm::aead::{Aead, KeyInit, Payload};
use aes_gcm::{Aes256Gcm, Nonce};
use uuid::Uuid;

const BLOB_VERSION: u8 = 1;
const NONCE_BYTES: usize = 12;

#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub(crate) enum ZoteroCipherError {
    #[error("the encryption key is invalid")]
    InvalidKey,
    #[error("encryption failed")]
    Encryption,
    #[error("the stored key is malformed")]
    Malformed,
    #[error("decryption failed")]
    Decryption,
}

fn aad(user_id: Uuid) -> String {
    format!("naskah-fsti:zotero-api-key:{user_id}")
}

pub(super) fn encrypt_api_key(
    key: &[u8; 32],
    user_id: Uuid,
    api_key: &str,
) -> Result<Vec<u8>, ZoteroCipherError> {
    let cipher = Aes256Gcm::new_from_slice(key).map_err(|_| ZoteroCipherError::InvalidKey)?;
    let mut nonce_bytes = [0u8; NONCE_BYTES];
    rand::fill(&mut nonce_bytes);
    let aad = aad(user_id);
    let ciphertext = cipher
        .encrypt(
            &Nonce::from(nonce_bytes),
            Payload {
                msg: api_key.as_bytes(),
                aad: aad.as_bytes(),
            },
        )
        .map_err(|_| ZoteroCipherError::Encryption)?;
    let mut blob = Vec::with_capacity(1 + NONCE_BYTES + ciphertext.len());
    blob.push(BLOB_VERSION);
    blob.extend_from_slice(&nonce_bytes);
    blob.extend_from_slice(&ciphertext);
    Ok(blob)
}

pub(super) fn decrypt_api_key(
    key: &[u8; 32],
    user_id: Uuid,
    blob: &[u8],
) -> Result<String, ZoteroCipherError> {
    let Some((&BLOB_VERSION, payload)) = blob.split_first() else {
        return Err(ZoteroCipherError::Malformed);
    };
    let Some((nonce_slice, ciphertext)) = payload.split_at_checked(NONCE_BYTES) else {
        return Err(ZoteroCipherError::Malformed);
    };
    if ciphertext.is_empty() {
        return Err(ZoteroCipherError::Malformed);
    }
    let cipher = Aes256Gcm::new_from_slice(key).map_err(|_| ZoteroCipherError::InvalidKey)?;
    let mut nonce_bytes = [0u8; NONCE_BYTES];
    nonce_bytes.copy_from_slice(nonce_slice);
    let aad = aad(user_id);
    let plaintext = cipher
        .decrypt(
            &Nonce::from(nonce_bytes),
            Payload {
                msg: ciphertext,
                aad: aad.as_bytes(),
            },
        )
        .map_err(|_| ZoteroCipherError::Decryption)?;
    String::from_utf8(plaintext).map_err(|_| ZoteroCipherError::Decryption)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn round_trips_and_is_bound_to_the_account() {
        let key = [7u8; 32];
        let owner = Uuid::new_v4();
        let blob = encrypt_api_key(&key, owner, "AbCdEfGhIjKlMnOpQrStUvWx");
        let blob = blob.unwrap_or_default();
        assert!(!blob.is_empty());
        assert!(!String::from_utf8_lossy(&blob).contains("AbCdEf"));
        assert_eq!(
            decrypt_api_key(&key, owner, &blob),
            Ok("AbCdEfGhIjKlMnOpQrStUvWx".to_owned())
        );
        assert_eq!(
            decrypt_api_key(&key, Uuid::new_v4(), &blob),
            Err(ZoteroCipherError::Decryption)
        );
        assert_eq!(
            decrypt_api_key(&[8u8; 32], owner, &blob),
            Err(ZoteroCipherError::Decryption)
        );
        assert_eq!(
            decrypt_api_key(&key, owner, &[]),
            Err(ZoteroCipherError::Malformed)
        );
    }
}
