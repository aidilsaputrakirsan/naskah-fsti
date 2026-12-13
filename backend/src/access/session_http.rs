use super::authenticated_user_id;
use super::campus_policy::{current_policy, CampusRole};
use super::campus_role_persistence;
use super::session::{self, IssueSessionCommand, IssueSessionError};
use crate::app_state::AppState;
use crate::http_response::ApiError;
use crate::protocol::ApiErrorCode;
use axum::extract::State;
use axum::http::{header, HeaderMap, StatusCode};
use axum::response::IntoResponse;
use axum::Json;
use axum_extra::extract::cookie::{Cookie, CookieJar, SameSite};
use chrono::Utc;
use sqlx::PgPool;
use std::env;
use uuid::Uuid;

#[derive(serde::Serialize, utoipa::ToSchema)]
pub(crate) struct SessionResponse {
    pub session_token: String,
    pub user_id: Uuid,
}

#[derive(serde::Serialize, utoipa::ToSchema)]
pub(crate) struct AuthMeResponse {
    pub user_id: Uuid,
    pub email: String,
    pub username: String,
    pub display_name: String,
    pub session_expires_at: chrono::DateTime<Utc>,
    /// Naskah FSTI campus role from the verified email domain; null when the
    /// deployment has no domain allowlist or for local accounts.
    pub campus_role: Option<CampusRole>,
    /// Presentation hint only; every project-creating endpoint enforces it.
    pub can_create_projects: bool,
}

pub(crate) async fn auth_me(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
) -> Result<Json<AuthMeResponse>, ApiError> {
    let user_id = authenticated_user_id(&state.db, &headers, &jar).await?;
    let user = match session::authenticated_user(&state.db, user_id).await {
        Ok(Some(user)) => user,
        Ok(None) => {
            return Err(ApiError::new(
                StatusCode::UNAUTHORIZED,
                ApiErrorCode::AuthRequired,
                "Authentication required",
            ));
        }
        Err(database_error) => {
            return Err(ApiError::new(
                StatusCode::INTERNAL_SERVER_ERROR,
                ApiErrorCode::InternalError,
                "Failed to load the authenticated user",
            )
            .with_diagnostic("authenticated user lookup failed", database_error));
        }
    };
    let campus_role = campus_role_persistence::campus_role(&state.db, user.id)
        .await
        .map_err(|database_error| {
            ApiError::new(
                StatusCode::INTERNAL_SERVER_ERROR,
                ApiErrorCode::InternalError,
                "Failed to load the authenticated user",
            )
            .with_diagnostic("campus role lookup failed", database_error)
        })?;
    Ok(Json(AuthMeResponse {
        campus_role,
        can_create_projects: current_policy().can_create_projects(campus_role),
        user_id: user.id,
        email: user.email,
        username: user.username,
        display_name: user.display_name,
        session_expires_at: Utc::now() + chrono::Duration::hours(12),
    }))
}

pub(crate) async fn auth_logout(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
) -> axum::response::Response {
    // Naskah FSTI: audit sign-outs of a known account.
    if let Ok(Some(user_id)) = super::principal::request_user_id(&state.db, &headers).await {
        crate::audit::record_event(
            &state.db,
            Some(user_id),
            "auth.logout",
            serde_json::json!({}),
        )
        .await;
    }
    if let Some(token) = jar
        .get(&auth_cookie_name(SESSION_COOKIE))
        .map(|cookie| cookie.value().to_string())
    {
        if let Err(database_error) = session::revoke_session(&state.db, &token).await {
            tracing::error!(%database_error, "session revocation failed");
        }
    }
    let jar = jar.remove(auth_cookie_removal(SESSION_COOKIE));
    (jar, StatusCode::NO_CONTENT).into_response()
}

pub(crate) async fn issue_session_response(
    db: &PgPool,
    headers: &HeaderMap,
    user_id: Uuid,
) -> Result<axum::response::Response, IssueSessionError> {
    let token = issue_session_for_request(db, headers, user_id).await?;
    let session_cookie = session_cookie(token.clone());
    let mut jar = CookieJar::new();
    jar = jar.add(session_cookie);
    Ok((
        jar,
        Json(SessionResponse {
            session_token: token,
            user_id,
        }),
    )
        .into_response())
}

pub(crate) async fn issue_session_for_request(
    db: &PgPool,
    headers: &HeaderMap,
    user_id: Uuid,
) -> Result<String, IssueSessionError> {
    let user_agent = headers
        .get(header::USER_AGENT)
        .and_then(|header| header.to_str().ok())
        .unwrap_or("unknown");
    let ip_address = headers
        .get("x-forwarded-for")
        .and_then(|header| header.to_str().ok())
        .unwrap_or("unknown");
    session::issue_session(
        db,
        IssueSessionCommand {
            user_id,
            user_agent,
            ip_address,
        },
    )
    .await
}

pub(crate) const SESSION_COOKIE: &str = "typst_session";

/// Name of an authentication cookie. With `COOKIE_SECURE` the `__Host-` prefix makes
/// browsers reject the cookie unless it is Secure, host-only and `Path=/`, so sibling
/// subdomains on a shared parent domain cannot plant or overwrite it.
pub(crate) fn auth_cookie_name(base: &str) -> String {
    auth_cookie_name_for(base, auth_cookie_secure())
}

fn auth_cookie_name_for(base: &str, secure: bool) -> String {
    if secure {
        format!("__Host-{base}")
    } else {
        base.to_string()
    }
}

/// An authentication cookie with the attributes every auth cookie shares.
pub(crate) fn auth_cookie(base: &str, value: String) -> Cookie<'static> {
    Cookie::build((auth_cookie_name(base), value))
        .path("/")
        .http_only(true)
        .secure(auth_cookie_secure())
        .same_site(SameSite::Lax)
        .build()
}

/// A cookie for `CookieJar::remove` that matches the attributes the cookie was set with;
/// browsers ignore removals whose path (or, for `__Host-`, Secure flag) differs.
pub(crate) fn auth_cookie_removal(base: &str) -> Cookie<'static> {
    auth_cookie(base, String::new())
}

pub(crate) fn session_cookie(token: String) -> Cookie<'static> {
    auth_cookie(SESSION_COOKIE, token)
}

pub(crate) fn auth_cookie_secure() -> bool {
    env::var("COOKIE_SECURE")
        .map(|value| value == "1" || value.eq_ignore_ascii_case("true"))
        .unwrap_or(false)
}

#[cfg(test)]
mod tests {
    use super::auth_cookie_name_for;

    #[test]
    fn secure_auth_cookies_use_the_host_prefix() {
        assert_eq!(
            auth_cookie_name_for("typst_session", true),
            "__Host-typst_session"
        );
        assert_eq!(
            auth_cookie_name_for("typst_session", false),
            "typst_session"
        );
    }
}
