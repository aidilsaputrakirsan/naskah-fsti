import { ArrowRight, Check } from "lucide-react";
import { Link } from "react-router-dom";
import "@/pages/home.css";
import "@/pages/public-pages.css";
import { ExperienceResourceLink } from "@/components/ExperienceResourceLink";
import { UiButton } from "@/components/ui";
import { contentLocale, landingCopy } from "@/features/naskahLanding/content";
import { HeroEditor } from "@/features/naskahLanding/HeroEditor";
import { heroCopy } from "@/features/naskahLanding/homeContent";
import {
  ClosingCta,
  ComparisonSummary,
  FaqSection,
  FeatureRows,
  InstitutionBand,
  TemplateShowcase
} from "@/features/naskahLanding/sections";
import type { Experience } from "@/lib/api";
import { localizedText } from "@/lib/experience";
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
  const lang = contentLocale(locale);
  const copy = landingCopy[lang];
  const hero = heroCopy[lang];
  return (
    <section className="home-page">
      <div className="home-hero">
        <div className="home-hero-copy">
          <Link className="nl-hero-badge" to={`/help?topic=${hero.badgeTopic}`}>
            <span className="nl-hero-badge-tag">{hero.badge}</span>
            <span>{hero.badgeText}</span>
            <ArrowRight size={14} aria-hidden />
          </Link>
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
        <div className="home-product-visual">
          <HeroEditor locale={lang} />
        </div>
      </div>

      <InstitutionBand locale={locale} />

      <TemplateShowcase locale={locale} onSignIn={onSignIn} />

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

      <FaqSection locale={locale} />

      <ClosingCta locale={locale} onSignIn={onSignIn} />
    </section>
  );
}
