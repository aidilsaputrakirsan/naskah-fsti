//! Naskah FSTI (AUDIT M1): per-client rate limit for sign-in endpoints.
//!
//! A fixed one-minute window per client IP, kept in memory. That is enough for one
//! application process on a small server: it slows password guessing, registration
//! spam and share-link temporary-login abuse. The reverse proxy remains the place for
//! broad request limits.
//!
//! The client IP is the TCP peer unless `RATE_LIMIT_TRUST_FORWARDED_FOR=true`, which
//! makes it the right-most `X-Forwarded-For` entry: the address the deployment's own
//! proxy saw. Only enable it behind a proxy that appends to that header (Traefik on
//! Dokploy does), or clients could pick their own bucket.

use crate::http_response::ApiError;
use crate::protocol::ApiErrorCode;
use axum::extract::{ConnectInfo, Request, State};
use axum::http::{header, HeaderMap, HeaderValue, StatusCode};
use axum::middleware::Next;
use axum::response::{IntoResponse, Response};
use std::collections::HashMap;
use std::env;
use std::net::{IpAddr, SocketAddr};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

const WINDOW: Duration = Duration::from_secs(60);
const DEFAULT_AUTH_LIMIT_PER_MINUTE: u32 = 20;
/// Stale windows are swept once the table holds this many clients.
const SWEEP_THRESHOLD: usize = 4096;
/// OIDC sign-in costs two requests and the provider checks the password, while
/// a campus network may put many lecturers behind one NAT address.
const OIDC_LIMIT_MULTIPLIER: u32 = 6;

/// Endpoints share a window per bucket, so OIDC traffic from a busy campus
/// address cannot use up the stricter password budget, or the other way round.
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)]
pub(super) enum Bucket {
    /// Password login, registration and share-link temporary login.
    Credentials,
    /// OIDC login redirect and callback.
    Oidc,
}

#[derive(Clone)]
pub(super) struct AuthRateLimiter {
    inner: Arc<Inner>,
}

struct Inner {
    limit: u32,
    trust_forwarded_for: bool,
    windows: Mutex<HashMap<(Bucket, IpAddr), Window>>,
}

#[derive(Clone, Copy)]
struct Window {
    started: Instant,
    count: u32,
}

pub(super) enum Decision {
    Allowed,
    Limited { retry_after: Duration },
}

impl AuthRateLimiter {
    pub(super) fn new(limit: u32, trust_forwarded_for: bool) -> Self {
        Self {
            inner: Arc::new(Inner {
                limit,
                trust_forwarded_for,
                windows: Mutex::new(HashMap::new()),
            }),
        }
    }

    pub(super) fn from_env() -> Result<Self, String> {
        let limit = match env::var("AUTH_RATE_LIMIT_PER_MINUTE") {
            Ok(raw) if !raw.trim().is_empty() => raw.trim().parse::<u32>().map_err(|_| {
                format!("AUTH_RATE_LIMIT_PER_MINUTE must be a whole number, got {raw:?}")
            })?,
            _ => DEFAULT_AUTH_LIMIT_PER_MINUTE,
        };
        let trust_forwarded_for = env::var("RATE_LIMIT_TRUST_FORWARDED_FOR")
            .map(|value| value.trim() == "1" || value.trim().eq_ignore_ascii_case("true"))
            .unwrap_or(false);
        Ok(Self::new(limit, trust_forwarded_for))
    }

    pub(super) fn check(&self, bucket: Bucket, client: IpAddr, now: Instant) -> Decision {
        if self.inner.limit == 0 {
            return Decision::Allowed;
        }
        let limit = match bucket {
            Bucket::Credentials => self.inner.limit,
            Bucket::Oidc => self.inner.limit.saturating_mul(OIDC_LIMIT_MULTIPLIER),
        };
        let mut windows = match self.inner.windows.lock() {
            Ok(guard) => guard,
            Err(poisoned) => poisoned.into_inner(),
        };
        if windows.len() >= SWEEP_THRESHOLD {
            windows.retain(|_, window| now.duration_since(window.started) < WINDOW);
        }
        let window = windows.entry((bucket, client)).or_insert(Window {
            started: now,
            count: 0,
        });
        if now.duration_since(window.started) >= WINDOW {
            *window = Window {
                started: now,
                count: 0,
            };
        }
        if window.count >= limit {
            let elapsed = now.duration_since(window.started);
            return Decision::Limited {
                retry_after: WINDOW.saturating_sub(elapsed),
            };
        }
        window.count += 1;
        Decision::Allowed
    }

    fn client_ip(&self, headers: &HeaderMap, peer: Option<IpAddr>) -> Option<IpAddr> {
        if self.inner.trust_forwarded_for {
            if let Some(forwarded) = rightmost_forwarded_for(headers) {
                return Some(forwarded);
            }
        }
        peer
    }
}

fn rightmost_forwarded_for(headers: &HeaderMap) -> Option<IpAddr> {
    headers
        .get_all("x-forwarded-for")
        .iter()
        .filter_map(|value| value.to_str().ok())
        .flat_map(|value| value.split(','))
        .next_back()
        // Only the entry the trusted proxy appended counts; never fall back
        // to an earlier, client-supplied one.
        .and_then(|entry| entry.trim().parse::<IpAddr>().ok())
}

/// The bucket of a sign-in endpoint that accepts credentials or mints
/// sessions; `None` for every other path.
pub(super) fn rate_limit_bucket(path: &str) -> Option<Bucket> {
    if path == "/v1/auth/local/login"
        || path == "/v1/auth/local/register"
        || (path.starts_with("/v1/share/") && path.ends_with("/temporary-login"))
    {
        Some(Bucket::Credentials)
    } else if path.starts_with("/v1/auth/oidc/") {
        Some(Bucket::Oidc)
    } else {
        None
    }
}

pub(super) async fn auth_rate_limit(
    State(limiter): State<AuthRateLimiter>,
    request: Request,
    next: Next,
) -> Response {
    let Some(bucket) = rate_limit_bucket(request.uri().path()) else {
        return next.run(request).await;
    };
    let peer = request
        .extensions()
        .get::<ConnectInfo<SocketAddr>>()
        .map(|info| info.0.ip());
    let Some(client) = limiter.client_ip(request.headers(), peer) else {
        return next.run(request).await;
    };
    match limiter.check(bucket, client, Instant::now()) {
        Decision::Allowed => next.run(request).await,
        Decision::Limited { retry_after } => {
            let mut response = ApiError::new(
                StatusCode::TOO_MANY_REQUESTS,
                ApiErrorCode::TooManyRequests,
                "Too many sign-in attempts. Wait a minute and try again",
            )
            .into_response();
            let seconds = retry_after.as_secs().max(1);
            if let Ok(value) = HeaderValue::from_str(&seconds.to_string()) {
                response.headers_mut().insert(header::RETRY_AFTER, value);
            }
            response
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{rate_limit_bucket, rightmost_forwarded_for, AuthRateLimiter, Bucket, Decision};
    use axum::http::{HeaderMap, HeaderValue};
    use std::net::{IpAddr, Ipv4Addr};
    use std::time::{Duration, Instant};

    const CLIENT: IpAddr = IpAddr::V4(Ipv4Addr::new(10, 0, 0, 7));
    const OTHER: IpAddr = IpAddr::V4(Ipv4Addr::new(10, 0, 0, 8));

    #[test]
    fn limits_each_client_within_one_window() {
        let limiter = AuthRateLimiter::new(2, false);
        let start = Instant::now();
        assert!(matches!(
            limiter.check(Bucket::Credentials, CLIENT, start),
            Decision::Allowed
        ));
        assert!(matches!(
            limiter.check(Bucket::Credentials, CLIENT, start),
            Decision::Allowed
        ));
        assert!(matches!(
            limiter.check(Bucket::Credentials, CLIENT, start + Duration::from_secs(10)),
            Decision::Limited { retry_after } if retry_after == Duration::from_secs(50)
        ));
        assert!(matches!(
            limiter.check(Bucket::Credentials, OTHER, start),
            Decision::Allowed
        ));
        assert!(matches!(
            limiter.check(Bucket::Credentials, CLIENT, start + Duration::from_secs(60)),
            Decision::Allowed
        ));
    }

    #[test]
    fn oidc_has_its_own_larger_budget() {
        let limiter = AuthRateLimiter::new(1, false);
        let now = Instant::now();
        assert!(matches!(
            limiter.check(Bucket::Credentials, CLIENT, now),
            Decision::Allowed
        ));
        assert!(matches!(
            limiter.check(Bucket::Credentials, CLIENT, now),
            Decision::Limited { .. }
        ));
        for _ in 0..6 {
            assert!(matches!(
                limiter.check(Bucket::Oidc, CLIENT, now),
                Decision::Allowed
            ));
        }
        assert!(matches!(
            limiter.check(Bucket::Oidc, CLIENT, now),
            Decision::Limited { .. }
        ));
    }

    #[test]
    fn zero_disables_the_limit() {
        let limiter = AuthRateLimiter::new(0, false);
        let now = Instant::now();
        for _ in 0..100 {
            assert!(matches!(
                limiter.check(Bucket::Credentials, CLIENT, now),
                Decision::Allowed
            ));
        }
    }

    #[test]
    fn forwarded_for_is_used_only_when_trusted() -> Result<(), Box<dyn std::error::Error>> {
        let mut headers = HeaderMap::new();
        headers.insert(
            "x-forwarded-for",
            HeaderValue::from_static("1.2.3.4, 10.0.0.7"),
        );
        assert_eq!(rightmost_forwarded_for(&headers), Some(CLIENT));
        let peer = Some(OTHER);
        assert_eq!(
            AuthRateLimiter::new(5, false).client_ip(&headers, peer),
            peer
        );
        assert_eq!(
            AuthRateLimiter::new(5, true).client_ip(&headers, peer),
            Some(CLIENT)
        );
        assert_eq!(
            AuthRateLimiter::new(5, true).client_ip(&HeaderMap::new(), peer),
            peer
        );
        Ok(())
    }

    #[test]
    fn only_sign_in_paths_are_limited() {
        let credentials = Some(Bucket::Credentials);
        assert_eq!(rate_limit_bucket("/v1/auth/local/login"), credentials);
        assert_eq!(rate_limit_bucket("/v1/auth/local/register"), credentials);
        assert_eq!(
            rate_limit_bucket("/v1/share/abc/temporary-login"),
            credentials
        );
        assert_eq!(
            rate_limit_bucket("/v1/auth/oidc/callback"),
            Some(Bucket::Oidc)
        );
        assert_eq!(rate_limit_bucket("/v1/auth/me"), None);
        assert_eq!(rate_limit_bucket("/v1/projects"), None);
        assert_eq!(rate_limit_bucket("/v1/share/abc"), None);
    }
}
