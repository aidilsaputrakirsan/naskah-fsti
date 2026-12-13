//! Naskah FSTI: share links always expire.
//!
//! `SHARE_LINK_MAX_DAYS` (default 90) caps how long a share link may live. A
//! link created without an expiry gets [`DEFAULT_SHARE_LINK_DAYS`] days, or the
//! cap when that is shorter. `SHARE_LINK_MAX_DAYS=0` restores the upstream
//! behaviour, where links without an expiry never expire.

use chrono::{DateTime, Duration, Utc};
use thiserror::Error;

pub(crate) const DEFAULT_SHARE_LINK_MAX_DAYS: u32 = 90;
pub(crate) const DEFAULT_SHARE_LINK_DAYS: u32 = 30;
const MAX_CONFIGURABLE_DAYS: u32 = 3650;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub(crate) struct ShareLinkPolicy {
    /// `None` means links may be created without any expiry.
    max_days: Option<u32>,
}

#[derive(Debug, Error, Eq, PartialEq)]
pub(crate) enum ShareLinkPolicyConfigError {
    #[error("SHARE_LINK_MAX_DAYS must be a whole number of days between 0 and {MAX_CONFIGURABLE_DAYS}, got {0:?}")]
    Invalid(String),
}

#[derive(Debug, Error, Eq, PartialEq)]
pub(crate) enum ShareLinkExpiryError {
    #[error("the requested share-link expiry is later than the configured maximum")]
    TooLong,
}

impl ShareLinkPolicy {
    pub(crate) fn parse(raw: Option<&str>) -> Result<Self, ShareLinkPolicyConfigError> {
        let Some(value) = raw.map(str::trim).filter(|value| !value.is_empty()) else {
            return Ok(Self {
                max_days: Some(DEFAULT_SHARE_LINK_MAX_DAYS),
            });
        };
        let days = value
            .parse::<u32>()
            .ok()
            .filter(|days| *days <= MAX_CONFIGURABLE_DAYS)
            .ok_or_else(|| ShareLinkPolicyConfigError::Invalid(value.to_string()))?;
        Ok(Self {
            max_days: (days > 0).then_some(days),
        })
    }

    pub(crate) fn from_env() -> Result<Self, ShareLinkPolicyConfigError> {
        Self::parse(std::env::var("SHARE_LINK_MAX_DAYS").ok().as_deref())
    }

    /// Picks the expiry stored for a new or re-enabled share link.
    pub(crate) fn resolve_expiry(
        self,
        requested: Option<DateTime<Utc>>,
        now: DateTime<Utc>,
    ) -> Result<Option<DateTime<Utc>>, ShareLinkExpiryError> {
        let Some(max_days) = self.max_days else {
            return Ok(requested);
        };
        let latest = now + Duration::days(i64::from(max_days));
        match requested {
            Some(value) if value > latest => Err(ShareLinkExpiryError::TooLong),
            Some(value) => Ok(Some(value)),
            None => Ok(Some(
                now + Duration::days(i64::from(DEFAULT_SHARE_LINK_DAYS.min(max_days))),
            )),
        }
    }
}

/// The policy in force; an invalid value fails closed to the default cap.
pub(crate) fn current_share_link_policy() -> ShareLinkPolicy {
    ShareLinkPolicy::from_env().unwrap_or_else(|error| {
        tracing::error!(%error, "share-link policy configuration is invalid; using the default");
        ShareLinkPolicy {
            max_days: Some(DEFAULT_SHARE_LINK_MAX_DAYS),
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn now() -> DateTime<Utc> {
        DateTime::from_timestamp(1_800_000_000, 0).unwrap_or_default()
    }

    #[test]
    fn parses_the_configured_maximum() {
        assert_eq!(
            ShareLinkPolicy::parse(None),
            Ok(ShareLinkPolicy { max_days: Some(90) })
        );
        assert_eq!(
            ShareLinkPolicy::parse(Some(" 14 ")),
            Ok(ShareLinkPolicy { max_days: Some(14) })
        );
        assert_eq!(
            ShareLinkPolicy::parse(Some("0")),
            Ok(ShareLinkPolicy { max_days: None })
        );
        for invalid in ["-1", "tiga", "1.5", "3651"] {
            assert!(ShareLinkPolicy::parse(Some(invalid)).is_err(), "{invalid}");
        }
    }

    #[test]
    fn links_without_expiry_get_a_default_within_the_cap() {
        let policy = ShareLinkPolicy { max_days: Some(90) };
        assert_eq!(
            policy.resolve_expiry(None, now()),
            Ok(Some(now() + Duration::days(30)))
        );
        let short = ShareLinkPolicy { max_days: Some(7) };
        assert_eq!(
            short.resolve_expiry(None, now()),
            Ok(Some(now() + Duration::days(7)))
        );
        let unlimited = ShareLinkPolicy { max_days: None };
        assert_eq!(unlimited.resolve_expiry(None, now()), Ok(None));
    }

    #[test]
    fn requested_expiry_must_respect_the_cap() {
        let policy = ShareLinkPolicy { max_days: Some(90) };
        let ninety = now() + Duration::days(90);
        assert_eq!(policy.resolve_expiry(Some(ninety), now()), Ok(Some(ninety)));
        assert_eq!(
            policy.resolve_expiry(Some(ninety + Duration::seconds(1)), now()),
            Err(ShareLinkExpiryError::TooLong)
        );
        let unlimited = ShareLinkPolicy { max_days: None };
        let far = now() + Duration::days(4000);
        assert_eq!(unlimited.resolve_expiry(Some(far), now()), Ok(Some(far)));
    }
}
