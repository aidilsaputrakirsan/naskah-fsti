//! Same-origin fence for browser-initiated state changes and WebSocket upgrades.
//!
//! Session cookies are `SameSite=Lax`, which browsers still attach to requests from any
//! *same-site* origin, i.e. every sibling subdomain of a shared parent domain. WebSocket
//! handshakes are also exempt from CORS. Browsers always send `Origin` on both kinds of
//! request, so rejecting a foreign `Origin` stops sibling applications from acting with a
//! user's session. Requests without `Origin` (Git clients, workers, curl) are unaffected.

use crate::http_response::ApiError;
use crate::protocol::ApiErrorCode;
use axum::extract::Request;
use axum::http::{header, HeaderMap, Method, StatusCode};
use axum::middleware::Next;
use axum::response::{IntoResponse, Response};

pub(super) async fn same_origin_fence(request: Request, next: Next) -> Response {
    if requires_same_origin(request.method(), request.headers())
        && !origin_matches_host(request.headers())
    {
        return ApiError::new(
            StatusCode::FORBIDDEN,
            ApiErrorCode::Forbidden,
            "Cross-origin request rejected",
        )
        .into_response();
    }
    next.run(request).await
}

fn requires_same_origin(method: &Method, headers: &HeaderMap) -> bool {
    !method.is_safe() || is_websocket_upgrade(headers)
}

fn is_websocket_upgrade(headers: &HeaderMap) -> bool {
    headers
        .get(header::UPGRADE)
        .and_then(|value| value.to_str().ok())
        .is_some_and(|value| value.trim().eq_ignore_ascii_case("websocket"))
}

fn origin_matches_host(headers: &HeaderMap) -> bool {
    let Some(origin) = headers.get(header::ORIGIN) else {
        return true;
    };
    let Some(origin_authority) = origin.to_str().ok().and_then(origin_authority) else {
        return false;
    };
    let Some(host) = headers
        .get(header::HOST)
        .and_then(|value| value.to_str().ok())
    else {
        return false;
    };
    let host = host.trim().to_ascii_lowercase();
    origin_authority == host || origin_authority == strip_default_port(&host)
}

/// `scheme://host[:port]` of a serialized origin, lowercased; `None` for `null` or
/// anything that is not a plain http(s) origin.
fn origin_authority(origin: &str) -> Option<String> {
    let origin = origin.trim().to_ascii_lowercase();
    let (scheme, authority) = origin.split_once("://")?;
    if !matches!(scheme, "http" | "https") || authority.is_empty() || authority.contains('/') {
        return None;
    }
    let authority = match (scheme, authority.rsplit_once(':')) {
        ("http", Some((host, "80"))) | ("https", Some((host, "443"))) => host,
        _ => authority,
    };
    Some(authority.to_string())
}

fn strip_default_port(host: &str) -> &str {
    host.strip_suffix(":80")
        .or_else(|| host.strip_suffix(":443"))
        .unwrap_or(host)
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::http::HeaderValue;

    fn headers(pairs: &[(&'static str, &'static str)]) -> HeaderMap {
        let mut headers = HeaderMap::new();
        for (name, value) in pairs {
            headers.insert(*name, HeaderValue::from_static(value));
        }
        headers
    }

    #[test]
    fn only_unsafe_methods_and_websocket_upgrades_are_fenced() {
        assert!(!requires_same_origin(&Method::GET, &headers(&[])));
        assert!(!requires_same_origin(&Method::HEAD, &headers(&[])));
        assert!(requires_same_origin(&Method::POST, &headers(&[])));
        assert!(requires_same_origin(&Method::DELETE, &headers(&[])));
        assert!(requires_same_origin(
            &Method::GET,
            &headers(&[("upgrade", "WebSocket")])
        ));
    }

    #[test]
    fn same_origin_requests_pass() {
        for (origin, host) in [
            (
                "https://aidil-naskah.myst-tech.com",
                "aidil-naskah.myst-tech.com",
            ),
            (
                "https://aidil-naskah.myst-tech.com",
                "aidil-naskah.myst-tech.com:443",
            ),
            ("http://localhost:8080", "localhost:8080"),
            ("HTTP://LOCALHOST:8080", "localhost:8080"),
        ] {
            assert!(
                origin_matches_host(&headers(&[("origin", origin), ("host", host)])),
                "{origin} {host}"
            );
        }
    }

    #[test]
    fn requests_without_origin_pass() {
        assert!(origin_matches_host(&headers(&[("host", "localhost:8080")])));
    }

    #[test]
    fn sibling_null_and_malformed_origins_are_rejected() {
        for origin in [
            "https://mahasiswa-jahat.myst-tech.com",
            "https://aidil-naskah.myst-tech.com.evil.com",
            "http://localhost:3000",
            "null",
            "file://",
            "https://aidil-naskah.myst-tech.com/path",
        ] {
            assert!(
                !origin_matches_host(&headers(&[
                    ("origin", origin),
                    ("host", "aidil-naskah.myst-tech.com")
                ])),
                "{origin}"
            );
        }
        assert!(!origin_matches_host(&headers(&[(
            "origin",
            "http://localhost:8080"
        )])));
    }
}
