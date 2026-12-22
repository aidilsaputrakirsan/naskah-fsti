import { Link } from "react-router-dom";
import type { Translator } from "@/lib/i18n";
import "@/components/naskah-footer.css";

/**
 * Site footer. The About page it links to carries the license notice
 * (AGPL-3.0) and the developer credit.
 */
export function NaskahFooter({ t, year = new Date().getFullYear() }: { t: Translator; year?: number }) {
  return (
    <footer className="naskah-footer">
      <span>{t("footer.copyright", { year })}</span>
      <nav className="naskah-footer-links" aria-label={t("footer.label")}>
        <Link to="/compare">{t("footer.compare")}</Link>
        <Link to="/about">{t("footer.about")}</Link>
      </nav>
    </footer>
  );
}
