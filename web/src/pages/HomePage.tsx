import { Check } from "lucide-react";
import "@/pages/home.css";
import "@/pages/public-pages.css";
import { ExperienceResourceLink } from "@/components/ExperienceResourceLink";
import { UiButton } from "@/components/ui";
import { contentLocale, landingCopy } from "@/features/naskahLanding/content";
import { ClosingCta, ComparisonSummary, FeatureRows, InstitutionBand } from "@/features/naskahLanding/sections";
import type { Experience } from "@/lib/api";
import { localizedText } from "@/lib/experience";
import { NASKAH_LOGO_URL, NASKAH_PRODUCT_SHOT_URL } from "@/lib/naskah";
import type { Translator, UiLocale } from "@/lib/i18n";

export function HomePage({
  experience,
  locale,
  t,
  onSignIn,
  onOpenHelp
}: {
  experience: Experience;
  locale: UiLocale;
  t: Translator;
  onSignIn: () => void;
  onOpenHelp: () => void;
}) {
  const copy = landingCopy[contentLocale(locale)];
  return (
    <section className="home-page">
      <div className="home-hero">
        <div className="home-hero-copy">
          <img className="home-logo" src={NASKAH_LOGO_URL} alt={t("brand.name")} width={433} height={518} />
          <span className="home-eyebrow">{t("home.eyebrow")}</span>
          <h1>{localizedText(experience.landing.headline, locale)}</h1>
          <p>{localizedText(experience.landing.summary, locale)}</p>
          <div className="home-hero-actions">
            <UiButton variant="primary" size="lg" onClick={onSignIn}>
              {t("home.signIn")}
            </UiButton>
            <UiButton variant="secondary" size="lg" onClick={onOpenHelp}>
              {t("home.openHelp")}
            </UiButton>
          </div>
          <ul className="nl-hero-notes">
            {copy.heroNotes.map((note) => (
              <li key={note}>
                <Check size={15} aria-hidden />
                {note}
              </li>
            ))}
          </ul>
        </div>
        <figure className="home-product-visual">
          <img
            className="home-product-shot"
            src={NASKAH_PRODUCT_SHOT_URL}
            alt={t("home.productShotAlt")}
            width={1600}
            height={950}
          />
        </figure>
      </div>

      <InstitutionBand locale={locale} />

      <FeatureRows highlights={experience.landing.highlights} locale={locale} />

      <ComparisonSummary locale={locale} />

      <section className="home-resources" aria-labelledby="home-resources-title">
        <div className="home-section-heading">
          <h2 id="home-resources-title">{t("home.resources")}</h2>
        </div>
        <div className="experience-resource-grid">
          {experience.resources.map((resource) => (
            <ExperienceResourceLink
              key={resource.id}
              resource={resource}
              locale={locale}
              t={t}
            />
          ))}
        </div>
      </section>

      <ClosingCta locale={locale} onSignIn={onSignIn} />
    </section>
  );
}
