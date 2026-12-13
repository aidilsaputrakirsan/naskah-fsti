//! Minimal Zotero Web API v3 client: key check, libraries, and BibTeX export.
//!
//! The API key travels only in the `Zotero-API-Key` header, never in a URL,
//! so it cannot end up in proxy or access logs.

use super::config::ZoteroConfig;
use reqwest::header::HeaderMap;
use reqwest::StatusCode;
use serde::Deserialize;

const PAGE_SIZE: usize = 100;
/// Upper bounds that keep one sync within the 1 CPU / 1 GB server budget.
pub(crate) const MAX_EXPORTED_ITEMS: usize = 5000;
pub(crate) const MAX_COLLECTIONS: usize = 1000;
pub(crate) const MAX_GROUPS: usize = 200;
pub(crate) const MAX_BIBTEX_BYTES: usize = 8 * 1024 * 1024;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum ZoteroLibrary {
    User(i64),
    Group(i64),
}

impl ZoteroLibrary {
    fn prefix(self) -> String {
        match self {
            Self::User(id) => format!("users/{id}"),
            Self::Group(id) => format!("groups/{id}"),
        }
    }
}

#[derive(Debug, thiserror::Error)]
pub(crate) enum ZoteroApiError {
    #[error("the Zotero key was refused")]
    Unauthorized,
    #[error("the Zotero library or collection was not found")]
    NotFound,
    #[error("Zotero asked to slow down")]
    RateLimited,
    #[error("Zotero answered with status {0}")]
    Upstream(StatusCode),
    #[error("Zotero could not be reached")]
    Transport(#[source] reqwest::Error),
    #[error("Zotero sent an unexpected response")]
    InvalidResponse,
    #[error("the library is larger than this server exports at once")]
    TooLarge,
}

#[derive(Debug)]
pub(crate) struct ZoteroKeyInfo {
    pub user_id: i64,
    pub username: String,
}

#[derive(Debug, Clone)]
pub(crate) struct ZoteroGroup {
    pub id: i64,
    pub name: String,
}

#[derive(Debug, Clone)]
pub(crate) struct ZoteroCollection {
    pub key: String,
    pub name: String,
    pub parent_key: Option<String>,
}

#[derive(Debug)]
pub(crate) struct ZoteroExport {
    pub bibtex: String,
    pub item_count: usize,
}

/// Zotero API keys are 24 ASCII letters and digits.
pub(crate) fn is_valid_api_key(key: &str) -> bool {
    key.len() == 24 && key.bytes().all(|byte| byte.is_ascii_alphanumeric())
}

/// Collection keys are 8 upper-case letters and digits.
pub(crate) fn is_valid_collection_key(key: &str) -> bool {
    key.len() == 8
        && key
            .bytes()
            .all(|byte| byte.is_ascii_uppercase() || byte.is_ascii_digit())
}

async fn get(
    config: &ZoteroConfig,
    api_key: &str,
    path_and_query: &str,
) -> Result<reqwest::Response, ZoteroApiError> {
    let response = config
        .http
        .get(format!("{}/{path_and_query}", config.api_base_url))
        .header("Zotero-API-Version", "3")
        .header("Zotero-API-Key", api_key)
        .send()
        .await
        .map_err(ZoteroApiError::Transport)?;
    match response.status() {
        status if status.is_success() => Ok(response),
        StatusCode::FORBIDDEN | StatusCode::UNAUTHORIZED => Err(ZoteroApiError::Unauthorized),
        StatusCode::NOT_FOUND => Err(ZoteroApiError::NotFound),
        StatusCode::TOO_MANY_REQUESTS | StatusCode::SERVICE_UNAVAILABLE => {
            Err(ZoteroApiError::RateLimited)
        }
        status => Err(ZoteroApiError::Upstream(status)),
    }
}

fn total_results(headers: &HeaderMap) -> Option<usize> {
    headers
        .get("Total-Results")
        .and_then(|value| value.to_str().ok())
        .and_then(|value| value.trim().parse().ok())
}

pub(crate) async fn verify_key(
    config: &ZoteroConfig,
    api_key: &str,
) -> Result<ZoteroKeyInfo, ZoteroApiError> {
    #[derive(Deserialize)]
    struct KeyResponse {
        #[serde(rename = "userID")]
        user_id: i64,
        username: String,
    }
    let response = get(config, api_key, "keys/current").await?;
    let key: KeyResponse = response
        .json()
        .await
        .map_err(|_| ZoteroApiError::InvalidResponse)?;
    Ok(ZoteroKeyInfo {
        user_id: key.user_id,
        username: key.username,
    })
}

pub(crate) async fn list_groups(
    config: &ZoteroConfig,
    api_key: &str,
    user_id: i64,
) -> Result<Vec<ZoteroGroup>, ZoteroApiError> {
    #[derive(Deserialize)]
    struct GroupData {
        name: String,
    }
    #[derive(Deserialize)]
    struct Group {
        id: i64,
        data: GroupData,
    }
    let mut groups = Vec::new();
    let mut start = 0;
    loop {
        let response = get(
            config,
            api_key,
            &format!("users/{user_id}/groups?limit={PAGE_SIZE}&start={start}"),
        )
        .await?;
        let total = total_results(response.headers());
        let page: Vec<Group> = response
            .json()
            .await
            .map_err(|_| ZoteroApiError::InvalidResponse)?;
        let received = page.len();
        groups.extend(page.into_iter().map(|group| ZoteroGroup {
            id: group.id,
            name: group.data.name,
        }));
        start += received;
        if received == 0 || groups.len() >= MAX_GROUPS || total.is_none_or(|total| start >= total) {
            break;
        }
    }
    groups.truncate(MAX_GROUPS);
    Ok(groups)
}

pub(crate) async fn list_collections(
    config: &ZoteroConfig,
    api_key: &str,
    library: ZoteroLibrary,
) -> Result<Vec<ZoteroCollection>, ZoteroApiError> {
    #[derive(Deserialize)]
    struct CollectionData {
        name: String,
        #[serde(rename = "parentCollection", default)]
        parent_collection: serde_json::Value,
    }
    #[derive(Deserialize)]
    struct Collection {
        key: String,
        data: CollectionData,
    }
    let mut collections = Vec::new();
    let mut start = 0;
    loop {
        let response = get(
            config,
            api_key,
            &format!(
                "{}/collections?limit={PAGE_SIZE}&start={start}",
                library.prefix()
            ),
        )
        .await?;
        let total = total_results(response.headers());
        let page: Vec<Collection> = response
            .json()
            .await
            .map_err(|_| ZoteroApiError::InvalidResponse)?;
        let received = page.len();
        collections.extend(page.into_iter().map(|collection| {
            ZoteroCollection {
                key: collection.key,
                name: collection.data.name,
                // Zotero sends `false` for top-level collections.
                parent_key: collection
                    .data
                    .parent_collection
                    .as_str()
                    .map(str::to_owned),
            }
        }));
        start += received;
        if received == 0
            || collections.len() >= MAX_COLLECTIONS
            || total.is_none_or(|total| start >= total)
        {
            break;
        }
    }
    collections.truncate(MAX_COLLECTIONS);
    Ok(collections)
}

/// Exports the top-level items of a library or collection as BibTeX.
pub(crate) async fn export_bibtex(
    config: &ZoteroConfig,
    api_key: &str,
    library: ZoteroLibrary,
    collection_key: Option<&str>,
) -> Result<ZoteroExport, ZoteroApiError> {
    let base = match collection_key {
        Some(key) => format!("{}/collections/{key}/items/top", library.prefix()),
        None => format!("{}/items/top", library.prefix()),
    };
    let mut bibtex = String::new();
    let mut start = 0;
    let mut item_count = 0;
    loop {
        let response = get(
            config,
            api_key,
            &format!("{base}?format=bibtex&limit={PAGE_SIZE}&start={start}"),
        )
        .await?;
        let total = total_results(response.headers());
        if total.is_some_and(|total| total > MAX_EXPORTED_ITEMS) {
            return Err(ZoteroApiError::TooLarge);
        }
        let page = response
            .text()
            .await
            .map_err(|_| ZoteroApiError::InvalidResponse)?;
        if bibtex.len() + page.len() > MAX_BIBTEX_BYTES {
            return Err(ZoteroApiError::TooLarge);
        }
        let entries = count_entries(&page);
        if !page.trim().is_empty() {
            if !bibtex.is_empty() {
                bibtex.push_str("\n\n");
            }
            bibtex.push_str(page.trim());
        }
        item_count += entries;
        start += PAGE_SIZE;
        match total {
            Some(total) if start < total => continue,
            None if entries == PAGE_SIZE => continue,
            _ => break,
        }
    }
    Ok(ZoteroExport { bibtex, item_count })
}

/// Number of BibTeX entries (`@type{`) at the start of a line.
pub(crate) fn count_entries(bibtex: &str) -> usize {
    bibtex
        .lines()
        .filter(|line| {
            let line = line.trim_start();
            line.starts_with('@')
                && !line.to_ascii_lowercase().starts_with("@comment")
                && line.contains('{')
        })
        .count()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_key_shapes() {
        assert!(is_valid_api_key("AbCdEfGhIjKlMnOpQrStUvWx"));
        assert!(!is_valid_api_key("pendek"));
        assert!(!is_valid_api_key("AbCdEfGhIjKlMnOpQrStUv/x"));
        assert!(is_valid_collection_key("ABCD2345"));
        assert!(!is_valid_collection_key("abcd2345"));
        assert!(!is_valid_collection_key("ABCD234/"));
    }

    #[test]
    fn counts_entries_but_not_comments() {
        let bib = "@comment{dibuat otomatis}\n\n@article{a,\n title={x}\n}\n\n  @book{b,\n}\n";
        assert_eq!(count_entries(bib), 2);
    }

    /// A local stand-in for api.zotero.org.
    async fn mock_zotero() -> Result<ZoteroConfig, Box<dyn std::error::Error>> {
        use axum::extract::{Path, Query};
        use axum::http::{HeaderMap as AxumHeaders, StatusCode as AxumStatus};
        use axum::response::IntoResponse;
        use axum::routing::get;
        use std::collections::HashMap;

        const KEY: &str = "AbCdEfGhIjKlMnOpQrStUvWx";
        fn authorized(headers: &AxumHeaders) -> bool {
            headers.get("Zotero-API-Key").and_then(|v| v.to_str().ok()) == Some(KEY)
                && headers
                    .get("Zotero-API-Version")
                    .and_then(|v| v.to_str().ok())
                    == Some("3")
        }
        let app = axum::Router::new()
            .route(
                "/keys/current",
                get(|headers: AxumHeaders| async move {
                    if !authorized(&headers) {
                        return AxumStatus::FORBIDDEN.into_response();
                    }
                    axum::Json(serde_json::json!({"userID": 42, "username": "dosen"}))
                        .into_response()
                }),
            )
            .route(
                "/users/{id}/groups",
                get(|headers: AxumHeaders| async move {
                    if !authorized(&headers) {
                        return AxumStatus::FORBIDDEN.into_response();
                    }
                    (
                        [("Total-Results", "1")],
                        axum::Json(serde_json::json!([{"id": 7, "data": {"name": "Riset IoT"}}])),
                    )
                        .into_response()
                }),
            )
            .route(
                "/groups/{id}/collections",
                get(|headers: AxumHeaders| async move {
                    if !authorized(&headers) {
                        return AxumStatus::FORBIDDEN.into_response();
                    }
                    (
                        [("Total-Results", "2")],
                        axum::Json(serde_json::json!([
                            {"key": "ABCD2345", "data": {"name": "Bab 2", "parentCollection": false}},
                            {"key": "WXYZ6789", "data": {"name": "Sensor", "parentCollection": "ABCD2345"}}
                        ])),
                    )
                        .into_response()
                }),
            )
            .route(
                "/groups/{id}/items/top",
                get(
                    |headers: AxumHeaders,
                     Path(id): Path<i64>,
                     Query(query): Query<HashMap<String, String>>| async move {
                        if !authorized(&headers) || query.get("format").map(String::as_str) != Some("bibtex") {
                            return AxumStatus::FORBIDDEN.into_response();
                        }
                        // Group 9 pretends to be too large.
                        let total = if id == 9 { 9000 } else { 150 };
                        let start: usize = query.get("start").and_then(|v| v.parse().ok()).unwrap_or(0);
                        let count = 100.min(150usize.saturating_sub(start));
                        let page: String = (start..start + count)
                            .map(|n| format!("@article{{item{n},\n title = {{Judul {n}}}\n}}\n"))
                            .collect::<Vec<_>>()
                            .join("\n");
                        ([("Total-Results", total.to_string())], page).into_response()
                    },
                ),
            );
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await?;
        let address = listener.local_addr()?;
        tokio::spawn(async move {
            let _ = axum::serve(listener, app).await;
        });
        let url = format!("http://{address}");
        let config = ZoteroConfig::from_environment(&|name| match name {
            "ZOTERO_API_KEY_ENCRYPTION_KEY" => {
                Some("BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc=".to_owned())
            }
            "ZOTERO_API_URL" => Some(url.clone()),
            _ => None,
        })?
        .ok_or("config missing")?;
        Ok(config)
    }

    #[tokio::test]
    async fn talks_to_the_zotero_api() -> Result<(), Box<dyn std::error::Error>> {
        let config = mock_zotero().await?;
        let key = "AbCdEfGhIjKlMnOpQrStUvWx";

        let info = verify_key(&config, key).await?;
        assert_eq!((info.user_id, info.username.as_str()), (42, "dosen"));
        assert!(matches!(
            verify_key(&config, "ZZZZZZZZZZZZZZZZZZZZZZZZ").await,
            Err(ZoteroApiError::Unauthorized)
        ));

        let groups = list_groups(&config, key, 42).await?;
        assert_eq!(groups.len(), 1);
        assert_eq!(
            groups.first().map(|group| group.name.as_str()),
            Some("Riset IoT")
        );

        let collections = list_collections(&config, key, ZoteroLibrary::Group(7)).await?;
        assert_eq!(collections.len(), 2);
        assert_eq!(
            collections.get(1).and_then(|c| c.parent_key.as_deref()),
            Some("ABCD2345")
        );
        assert!(collections.first().is_some_and(|c| c.parent_key.is_none()));

        // Two pages are fetched and joined.
        let export = export_bibtex(&config, key, ZoteroLibrary::Group(7), None).await?;
        assert_eq!(export.item_count, 150);
        assert!(export.bibtex.contains("item0,") && export.bibtex.contains("item149,"));

        assert!(matches!(
            export_bibtex(&config, key, ZoteroLibrary::Group(9), None).await,
            Err(ZoteroApiError::TooLarge)
        ));
        Ok(())
    }
}
