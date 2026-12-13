import { Link } from "react-router-dom";
import type { Translator } from "@/lib/i18n";
import {
  NASKAH_CREDIT_NAME,
  NASKAH_CREDIT_URL,
  NASKAH_SOURCE_CODE_URL
} from "@/lib/naskah";
import "@/components/naskah-footer.css";

/** Site footer with the AGPL-3.0 source offer and the developer credit. */
export function NaskahFooter({ t }: { t: Translator }) {
  return (
    <footer className="naskah-footer">
      <nav className="naskah-footer-links" aria-label={t("footer.label")}>
        <Link to="/about">{t("footer.about")}</Link>
        <a href={NASKAH_SOURCE_CODE_URL} target="_blank" rel="noopener noreferrer">
          {t("footer.sourceCode")}
        </a>
        <span>{t("footer.license")}</span>
      </nav>
      <p className="naskah-footer-credit">
        {t("footer.creditPrefix")}{" "}
        <a href={NASKAH_CREDIT_URL} target="_blank" rel="noopener noreferrer">
          {NASKAH_CREDIT_NAME} (myst-tech.com)
        </a>
      </p>
    </footer>
  );
}
