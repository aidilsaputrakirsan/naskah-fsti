//! Deployment configuration for the Zotero integration.

use base64::engine::general_purpose;
use base64::Engine;
use std::sync::Arc;
use std::time::Duration;

pub(crate) const ZOTERO_KEY_ENVIRONMENT: &str = "ZOTERO_API_KEY_ENCRYPTION_KEY";
pub(crate) const ZOTERO_URL_ENVIRONMENT: &str = "ZOTERO_API_URL";
const DEFAULT_ZOTERO_API_URL: &str = "https://api.zotero.org";

/// Present only when the deployment set an encryption key; without one the
/// integration is off and no API key can be stored.
#[derive(Clone)]
pub(crate) struct ZoteroConfig {
    pub(super) api_base_url: Arc<str>,
    pub(super) encryption_key: Arc<[u8; 32]>,
    pub(super) http: reqwest::Client,
}

impl std::fmt::Debug for ZoteroConfig {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        formatter
            .debug_struct("ZoteroConfig")
            .field("api_base_url", &self.api_base_url)
            .finish_non_exhaustive()
    }
}

impl ZoteroConfig {
    pub(crate) fn from_environment(
        environment: &dyn Fn(&str) -> Option<String>,
    ) -> Result<Option<Self>, String> {
        let Some(encoded) = environment(ZOTERO_KEY_ENVIRONMENT)
            .map(|value| value.trim().to_owned())
            .filter(|value| !value.is_empty())
        else {
            return Ok(None);
        };
        let decoded = general_purpose::STANDARD
            .decode(encoded)
            .map_err(|_| format!("{ZOTERO_KEY_ENVIRONMENT} must be base64 encoded"))?;
        let key: [u8; 32] = decoded
            .try_into()
            .map_err(|_| format!("{ZOTERO_KEY_ENVIRONMENT} must decode to exactly 32 bytes"))?;
        let raw_url = environment(ZOTERO_URL_ENVIRONMENT)
            .map(|value| value.trim().to_owned())
            .filter(|value| !value.is_empty())
            .unwrap_or_else(|| DEFAULT_ZOTERO_API_URL.to_owned());
        let url = reqwest::Url::parse(&raw_url)
            .map_err(|_| format!("{ZOTERO_URL_ENVIRONMENT} is not a valid URL"))?;
        if !matches!(url.scheme(), "http" | "https")
            || url.host_str().is_none()
            || !url.username().is_empty()
            || url.password().is_some()
            || url.query().is_some()
        {
            return Err(format!(
                "{ZOTERO_URL_ENVIRONMENT} must be an http(s) URL without credentials or query"
            ));
        }
        let http = reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .connect_timeout(Duration::from_secs(5))
            .timeout(Duration::from_secs(30))
            .user_agent("naskah-fsti-zotero/1.0")
            .build()
            .map_err(|error| format!("failed to initialize the Zotero HTTP client: {error}"))?;
        Ok(Some(Self {
            api_base_url: Arc::from(raw_url.trim_end_matches('/')),
            encryption_key: Arc::new(key),
            http,
        }))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn env<'a>(pairs: &'a [(&'a str, &'a str)]) -> impl Fn(&str) -> Option<String> + 'a {
        move |name| {
            pairs
                .iter()
                .find(|(key, _)| *key == name)
                .map(|(_, value)| (*value).to_owned())
        }
    }

    const KEY: &str = "BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc=";

    #[test]
    fn disabled_without_a_key() {
        assert!(matches!(
            ZoteroConfig::from_environment(&env(&[])),
            Ok(None)
        ));
    }

    #[test]
    fn defaults_to_the_public_api_and_rejects_bad_values() {
        let config = ZoteroConfig::from_environment(&env(&[(ZOTERO_KEY_ENVIRONMENT, KEY)]));
        assert!(config.as_ref().is_ok_and(|config| config
            .as_ref()
            .is_some_and(|config| { &*config.api_base_url == "https://api.zotero.org" })));
        assert!(
            ZoteroConfig::from_environment(&env(&[(ZOTERO_KEY_ENVIRONMENT, "cGVuZGVr")])).is_err()
        );
        assert!(ZoteroConfig::from_environment(&env(&[
            (ZOTERO_KEY_ENVIRONMENT, KEY),
            (ZOTERO_URL_ENVIRONMENT, "ftp://zotero.example")
        ]))
        .is_err());
    }
}
