//! Canonical localized text shared by bounded-context read models.

#[derive(Clone, Debug, serde::Serialize, utoipa::ToSchema)]
pub(crate) struct LocalizedText {
    pub en: String,
    #[serde(rename = "zh-CN")]
    pub zh_cn: String,
    /// Indonesian (Naskah FSTI). Optional so upstream distributions stay valid;
    /// clients fall back to `en` when it is absent.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub id: Option<String>,
}
