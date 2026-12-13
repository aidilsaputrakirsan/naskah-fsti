import { ChevronDown } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { Translator, UiLocale } from "@/lib/i18n";
import "@/components/naskah-account-menu.css";

const MENU_ID = "naskah-account-menu";

/** Two-letter initials from a display name ("Dosen Satu" → "DS", "dosen.satu" → "DS"). */
export function accountInitials(name: string) {
  const parts = name
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean);
  const letters = parts.length >= 2 ? `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}` : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

/**
 * Top-bar account menu: profile, help, about, language, and sign out in one
 * place (replaces the separate language select, name label, and sign-out
 * button).
 */
export function NaskahAccountMenu({
  displayName,
  email,
  locale,
  onLocaleChange,
  onLogout,
  t
}: {
  displayName: string;
  email: string | null | undefined;
  locale: UiLocale;
  onLocaleChange: (locale: UiLocale) => void;
  onLogout: () => Promise<void>;
  t: Translator;
}) {
  const navigate = useNavigate();
  const close = () => document.getElementById(MENU_ID)?.hidePopover?.();
  const go = (to: string) => {
    close();
    navigate(to);
  };
  return (
    <div className="naskah-account">
      <nve-button
        role="button"
        container="flat"
        size="sm"
        popovertarget={MENU_ID}
        className="naskah-account-trigger"
        aria-label={t("account.menu")}
        title={displayName}
      >
        <span className="naskah-account-avatar" aria-hidden>
          {accountInitials(displayName)}
        </span>
        <span className="naskah-account-name">{displayName}</span>
        <ChevronDown size={14} aria-hidden />
      </nve-button>
      <nve-dropdown id={MENU_ID} className="naskah-account-dropdown" position="bottom" alignment="end">
        <div className="naskah-account-header">
          <strong>{displayName}</strong>
          {email && <span>{email}</span>}
        </div>
        <nve-menu className="naskah-account-items">
          <nve-menu-item role="menuitem" onClick={() => go("/profile")}>
            {t("nav.profile")}
          </nve-menu-item>
          <nve-menu-item role="menuitem" onClick={() => go("/help")}>
            {t("nav.help")}
          </nve-menu-item>
          <nve-menu-item role="menuitem" onClick={() => go("/about")}>
            {t("footer.about")}
          </nve-menu-item>
          <nve-divider />
          <span className="naskah-account-section">{t("language.label")}</span>
          {(["id", "en"] as const).map((option) => (
            <nve-menu-item
              key={option}
              role="menuitemradio"
              aria-checked={locale === option}
              current={locale === option ? "page" : undefined}
              onClick={() => {
                close();
                onLocaleChange(option);
              }}
            >
              {t(option === "id" ? "language.indonesian" : "language.english")}
            </nve-menu-item>
          ))}
          <nve-divider />
          <nve-menu-item
            role="menuitem"
            onClick={() => {
              close();
              void onLogout();
            }}
          >
            {t("nav.logout")}
          </nve-menu-item>
        </nve-menu>
      </nve-dropdown>
    </div>
  );
}
