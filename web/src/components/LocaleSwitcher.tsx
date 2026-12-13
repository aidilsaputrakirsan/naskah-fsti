import { UiSelect } from "@/components/ui";
import { SWITCHER_LOCALES, type Translator, type UiLocale } from "@/lib/i18n";

const LOCALE_LABEL_KEYS: Record<UiLocale, string> = {
  id: "language.indonesian",
  en: "language.english",
  "zh-CN": "language.chineseSimplified"
};

export function LocaleSwitcher({
  locale,
  onChange,
  t,
  className = ""
}: {
  locale: UiLocale;
  onChange: (locale: UiLocale) => void;
  t: Translator;
  className?: string;
}) {
  // zh-CN is hidden from the switcher but stays listed for a user who already
  // stored it, so the select never shows a blank value.
  const options = SWITCHER_LOCALES.includes(locale)
    ? SWITCHER_LOCALES
    : [...SWITCHER_LOCALES, locale];
  return (
    <UiSelect
      className={`locale-switcher ${className}`.trim()}
      value={locale}
      onChange={(event) => {
        const next = options.find((option) => option === event.target.value);
        if (next) onChange(next);
      }}
      aria-label={t("language.label")}
      title={t("language.label")}
    >
      {options.map((option) => (
        <option key={option} value={option}>{t(LOCALE_LABEL_KEYS[option])}</option>
      ))}
    </UiSelect>
  );
}
