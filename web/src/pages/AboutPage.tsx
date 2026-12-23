import { Info } from "lucide-react";
import { UiPageHeading } from "@/components/ui";
import type { Translator } from "@/lib/i18n";
import {
  NASKAH_CREDIT_NAME,
  NASKAH_LOGO_URL,
  NASKAH_TYPST_URL,
  NASKAH_UPSTREAM_URL
} from "@/lib/naskah";
import lambangItk from "@/assets/naskah/lambang-itk.webp";
import logoFstiPrestasi from "@/assets/naskah/logo-fsti-prestasi.png";
import "@/pages/about.css";

function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export function AboutPage({ t }: { t: Translator }) {
  return (
    <section className="about-page app-page">
      <UiPageHeading icon={<Info size={24} />} title={t("about.title")} description={t("about.subtitle")} />

      <img className="about-logo" src={NASKAH_LOGO_URL} alt={t("brand.name")} width={433} height={518} />

      <div className="about-institution">
        <img src={lambangItk} alt={t("about.itkLogoAlt")} width={56} height={56} />
        <img
          className="about-fsti-logo"
          src={logoFstiPrestasi}
          alt={t("about.fstiLogoAlt")}
          width={500}
          height={149}
        />
        <p>{t("about.institution")}</p>
      </div>

      <article className="about-sections">
        <section>
          <h2>{t("about.whatTitle")}</h2>
          <p>{t("about.whatBody")}</p>
        </section>
        <section>
          <h2>{t("about.typstTitle")}</h2>
          <p>
            {t("about.typstBody")}{" "}
            <ExternalLink href={NASKAH_TYPST_URL}>typst.app</ExternalLink>
          </p>
        </section>
        <section>
          <h2>{t("about.privacyTitle")}</h2>
          <p>{t("about.privacyBody")}</p>
        </section>
        <section>
          <h2>{t("about.licenseTitle")}</h2>
          <p>{t("about.licenseBody")}</p>
          <ul>
            {/* Naskah FSTI: only the upstream project is linked; the faculty
                repository is not advertised (decision of the faculty admin). */}
            <li>
              <ExternalLink href={NASKAH_UPSTREAM_URL}>{t("about.upstream")}</ExternalLink>
            </li>
          </ul>
        </section>
        <section>
          <h2>{t("about.creditTitle")}</h2>
          <p>{`${t("about.creditBody")} ${NASKAH_CREDIT_NAME}.`}</p>
        </section>
      </article>
    </section>
  );
}
