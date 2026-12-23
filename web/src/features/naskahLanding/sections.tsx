import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { UiButton } from "@/components/ui";
import { localizedText } from "@/lib/experience";
import type { UiLocale } from "@/lib/i18n";
import { ComparisonLegend, ComparisonTable } from "./ComparisonTable";
import type { DemoHighlight } from "./DemoCarousel";
import { DEMO_ORDER, OVERLEAF_CHECKED_ON, contentLocale, landingCopy, summaryRows } from "./content";
import { ProductDemo } from "./demos";
import lambangItk from "@/assets/naskah/lambang-itk.webp";
import logoFstiPrestasi from "@/assets/naskah/logo-fsti-prestasi.png";
import "./landing.css";

export const COMPARE_PATH = "/compare";

export function formatCheckedOn(locale: UiLocale) {
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : locale, {
    dateStyle: "long",
    timeZone: "UTC"
  }).format(new Date(`${OVERLEAF_CHECKED_ON}T00:00:00Z`));
}

/** Home page: one row per highlight, text beside a live demo, alternating sides. */
export function FeatureRows({ highlights, locale }: { highlights: DemoHighlight[]; locale: UiLocale }) {
  const lang = contentLocale(locale);
  const copy = landingCopy[lang];
  return (
    <section className="nl-section" aria-labelledby="nl-features-title">
      <header className="nl-section-head">
        <h2 id="nl-features-title">{copy.featuresTitle}</h2>
        <p>{copy.featuresLead}</p>
      </header>
      <div className="nl-feature-rows">
        {DEMO_ORDER.map((id, index) => {
          const highlight = highlights[index];
          if (!highlight) return null;
          return (
            <article className="nl-feature-row" key={id}>
              <div className="nl-feature-copy">
                <span className="nl-feature-index">{String(index + 1).padStart(2, "0")}</span>
                <h3>{localizedText(highlight.title, locale)}</h3>
                <p>{localizedText(highlight.description, locale)}</p>
              </div>
              <ProductDemo id={id} locale={lang} />
            </article>
          );
        })}
      </div>
    </section>
  );
}

/** Home page: the short comparison table with a link to the full page. */
export function ComparisonSummary({ locale }: { locale: UiLocale }) {
  const lang = contentLocale(locale);
  const copy = landingCopy[lang];
  return (
    <section className="nl-section" aria-labelledby="nl-compare-title">
      <header className="nl-section-head">
        <h2 id="nl-compare-title">{copy.compareTitle}</h2>
        <p>{copy.compareLead}</p>
      </header>
      <ComparisonLegend locale={lang} />
      <ComparisonTable groups={[{ title: "", rows: summaryRows(lang) }]} locale={lang} caption={copy.compareTitle} />
      <div className="nl-compare-foot">
        <p>{copy.sourceNote(formatCheckedOn(locale))}</p>
        <Link className="nl-more-link" to={COMPARE_PATH}>
          {copy.compareMore}
          <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
    </section>
  );
}

/** Home page: closing call to action. */
/** The faculty behind the platform: ITK seal and the FSTI logo under the hero. */
export function InstitutionBand({ locale }: { locale: UiLocale }) {
  const copy = landingCopy[contentLocale(locale)];
  return (
    <section className="nl-institution" aria-label={copy.institutionBody}>
      <div className="nl-institution-logos">
        <img src={lambangItk} alt={copy.itkLogoAlt} width={60} height={60} loading="lazy" />
        <span className="nl-institution-divider" aria-hidden />
        <img
          className="nl-institution-fsti"
          src={logoFstiPrestasi}
          alt={copy.fstiLogoAlt}
          width={500}
          height={149}
          loading="lazy"
        />
      </div>
      <p>{copy.institutionBody}</p>
    </section>
  );
}

export function ClosingCta({ locale, onSignIn }: { locale: UiLocale; onSignIn: () => void }) {
  const copy = landingCopy[contentLocale(locale)];
  return (
    <section className="nl-closing" aria-labelledby="nl-closing-title">
      <div>
        <h2 id="nl-closing-title">{copy.closingTitle}</h2>
        <p>{copy.closingBody}</p>
      </div>
      <UiButton variant="primary" size="lg" onClick={onSignIn}>
        {copy.closingAction}
      </UiButton>
    </section>
  );
}
