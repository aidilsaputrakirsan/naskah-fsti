//! Naskah FSTI: keep missing build assets from falling back to the SPA page.
//!
//! The static service answers unknown paths with `index.html` so client-side routes work.
//! For hashed build files that fallback is harmful: during a deploy a browser holding the
//! new `index.html` can ask the old container for a chunk it does not have, receive HTML
//! with status 200, and a CDN in front of the app (Cloudflare on Server FSTI) caches that
//! HTML under the `.js` URL for hours. Every later visitor then gets a blank page. Missing
//! files under the build asset folders are therefore answered with an uncacheable 404.

use axum::extract::Request;
use axum::http::header::{CACHE_CONTROL, CONTENT_TYPE};
use axum::http::{HeaderValue, StatusCode};
use axum::middleware::Next;
use axum::response::{IntoResponse, Response};

/// Folders of the web build that only contain real files, never client-side routes.
const BUILD_ASSET_PREFIXES: &[&str] = &["/assets/", "/browser-assets/", "/pdfjs/", "/busytex/"];

fn is_build_asset_path(path: &str) -> bool {
    BUILD_ASSET_PREFIXES
        .iter()
        .any(|prefix| path.starts_with(prefix))
}

fn is_html(response: &Response) -> bool {
    response
        .headers()
        .get(CONTENT_TYPE)
        .and_then(|value| value.to_str().ok())
        .is_some_and(|value| value.trim_start().starts_with("text/html"))
}

pub(super) async fn missing_asset_guard(request: Request, next: Next) -> Response {
    let build_asset = is_build_asset_path(request.uri().path());
    let response = next.run(request).await;
    if build_asset && is_html(&response) {
        let mut not_found = StatusCode::NOT_FOUND.into_response();
        not_found
            .headers_mut()
            .insert(CACHE_CONTROL, HeaderValue::from_static("no-store"));
        return not_found;
    }
    response
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::body::Body;
    use axum::routing::get_service;
    use axum::{middleware, Router};
    use tower::ServiceExt;
    use tower_http::services::{ServeDir, ServeFile};

    type TestResult = Result<(), Box<dyn std::error::Error>>;

    fn app(root: &std::path::Path) -> Router {
        let static_service = get_service(
            ServeDir::new(root)
                .append_index_html_on_directories(true)
                .fallback(ServeFile::new(root.join("index.html"))),
        )
        .layer(middleware::from_fn(missing_asset_guard));
        Router::new().fallback_service(static_service)
    }

    async fn get(
        root: &std::path::Path,
        uri: &str,
    ) -> Result<Response, Box<dyn std::error::Error>> {
        Ok(app(root)
            .oneshot(Request::builder().uri(uri).body(Body::empty())?)
            .await?)
    }

    fn content_type(response: &Response) -> &str {
        response
            .headers()
            .get(CONTENT_TYPE)
            .and_then(|value| value.to_str().ok())
            .unwrap_or_default()
    }

    #[test]
    fn recognizes_build_asset_folders_only() {
        assert!(is_build_asset_path("/assets/index-abc.js"));
        assert!(is_build_asset_path("/pdfjs/cmaps/UniJIS-UTF16-H.bcmap"));
        assert!(!is_build_asset_path("/project/123"));
        assert!(!is_build_asset_path("/assets"));
        assert!(!is_build_asset_path("/signin"));
    }

    #[tokio::test]
    async fn missing_asset_is_an_uncacheable_404_while_routes_keep_the_spa() -> TestResult {
        let dir = tempfile::tempdir()?;
        std::fs::write(
            dir.path().join("index.html"),
            "<!doctype html><title>app</title>",
        )?;
        std::fs::create_dir(dir.path().join("assets"))?;
        std::fs::write(dir.path().join("assets/app-1.js"), "console.log(1)")?;

        let existing = get(dir.path(), "/assets/app-1.js").await?;
        assert_eq!(existing.status(), StatusCode::OK);
        assert!(content_type(&existing).contains("javascript"));

        let missing = get(dir.path(), "/assets/app-old.js").await?;
        assert_eq!(missing.status(), StatusCode::NOT_FOUND);
        assert_eq!(
            missing.headers().get(CACHE_CONTROL),
            Some(&HeaderValue::from_static("no-store"))
        );

        let route = get(dir.path(), "/project/abc").await?;
        assert_eq!(route.status(), StatusCode::OK);
        assert!(content_type(&route).starts_with("text/html"));
        Ok(())
    }
}
