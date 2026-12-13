//! Localized distribution text and its file-validation policy.

use super::file_format::LocalizedTextFile;
pub(crate) use crate::localized_text::LocalizedText;

pub(super) fn validate_localized_text(
    value: LocalizedTextFile,
    field: &str,
    max_chars: usize,
) -> Result<LocalizedText, String> {
    let en = value.en.trim().to_string();
    let zh_cn = value.zh_cn.trim().to_string();
    let id = value.id.map(|text| text.trim().to_string());
    for (locale, text) in [("en", &en), ("zh-CN", &zh_cn)]
        .into_iter()
        .chain(id.as_ref().map(|text| ("id", text)))
    {
        if text.is_empty() || text.chars().count() > max_chars || text.chars().any(char::is_control)
        {
            return Err(format!(
                "{field}.{locale} must contain between 1 and {max_chars} printable characters"
            ));
        }
    }
    Ok(LocalizedText { en, zh_cn, id })
}

#[cfg(test)]
mod tests {
    use super::{validate_localized_text, LocalizedText};
    use crate::distribution::file_format::LocalizedTextFile;

    fn file(id: Option<&str>) -> LocalizedTextFile {
        LocalizedTextFile {
            en: "English".to_string(),
            zh_cn: "中文".to_string(),
            id: id.map(str::to_string),
        }
    }

    #[test]
    fn indonesian_text_is_optional_but_validated_when_present() -> Result<(), String> {
        let without = validate_localized_text(file(None), "field", 20)?;
        assert_eq!(without.id, None);
        let with = validate_localized_text(file(Some("  Bahasa Indonesia ")), "field", 20)?;
        assert_eq!(with.id.as_deref(), Some("Bahasa Indonesia"));
        assert!(validate_localized_text(file(Some(" ")), "field", 20).is_err());
        assert!(validate_localized_text(file(Some(&"a".repeat(21))), "field", 20).is_err());
        Ok(())
    }

    #[test]
    fn absent_indonesian_text_is_not_serialized() -> Result<(), serde_json::Error> {
        let value = serde_json::to_value(LocalizedText {
            en: "English".to_string(),
            zh_cn: "中文".to_string(),
            id: None,
        })?;
        assert!(value.get("id").is_none());
        let value = serde_json::to_value(LocalizedText {
            en: "English".to_string(),
            zh_cn: "中文".to_string(),
            id: Some("Indonesia".to_string()),
        })?;
        assert_eq!(
            value.get("id").and_then(|text| text.as_str()),
            Some("Indonesia")
        );
        Ok(())
    }

    #[test]
    fn localized_text_uses_the_canonical_locale_key() -> Result<(), serde_json::Error> {
        let value = serde_json::to_value(LocalizedText {
            en: "English".to_string(),
            zh_cn: "中文".to_string(),
            id: None,
        })?;
        assert_eq!(
            value.get("en").and_then(|text| text.as_str()),
            Some("English")
        );
        assert_eq!(
            value.get("zh-CN").and_then(|text| text.as_str()),
            Some("中文")
        );
        assert!(value.get("zh_cn").is_none());
        Ok(())
    }
}
