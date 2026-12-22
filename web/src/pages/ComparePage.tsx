// Naskah FSTI: public comparison with Overleaf's free and premium plans.
import { Download, Scale } from "lucide-react";
import comparisonPdfUrl from "@/assets/naskah/naskah-fsti-vs-overleaf.pdf?url";
import { UiPageHeading } from "@/components/ui";
import { ComparisonLegend, ComparisonTable } from "@/features/naskahLanding/ComparisonTable";
import {
  OVERLEAF_SOURCES,
  comparisonGroups,
  contentLocale,
  landingCopy,
  overleafPlans
} from "@/features/naskahLanding/content";
import { formatCheckedOn } from "@/features/naskahLanding/sections";
import type { UiLocale } from "@/lib/i18n";
import "@/features/naskahLanding/landing.css";

export function ComparePage({ locale }: { locale: UiLocale }) {
  const lang = contentLocale(locale);
  const copy = landingCopy[lang];
  return (
    <section className="nl-compare-page app-page">
      <UiPageHeading icon={<Scale size={24} />} title={copy.comparePageTitle} description={copy.comparePageLead} />

      <div className="nl-compare-actions">
        <a className="nl-download" href={comparisonPdfUrl} download="naskah-fsti-vs-overleaf.pdf">
          <Download size={16} aria-hidden />
          <span>
            <strong>{copy.downloadPdf}</strong>
            <small>{copy.downloadPdfHint}</small>
          </span>
        </a>
      </div>

      <ComparisonLegend locale={lang} />
      <ComparisonTable groups={comparisonGroups(lang)} locale={lang} caption={copy.comparePageTitle} />

      <section className="nl-section nl-prices" aria-labelledby="nl-prices-title">
        <header className="nl-section-head">
          <h2 id="nl-prices-title">{copy.pricesTitle}</h2>
          <p>{copy.pricesLead}</p>
        </header>
        <div className="nl-table-wrap">
          <table className="nl-table nl-table-plain">
            <thead>
              <tr>
                <th scope="col">{copy.pricesPlan}</th>
                <th scope="col">{copy.pricesYear}</th>
                <th scope="col">{copy.pricesMonth}</th>
                <th scope="col">{copy.pricesIncludes}</th>
              </tr>
            </thead>
            <tbody>
              {overleafPlans[lang].map((plan) => (
                <tr key={plan.name}>
                  <th scope="row">{plan.name}</th>
                  <td data-label={copy.pricesYear}>{plan.perYear}</td>
                  <td data-label={copy.pricesMonth}>{plan.perMonth}</td>
                  <td data-label={copy.pricesIncludes}>{plan.includes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="nl-note">{copy.pricesNote}</p>
      </section>

      <section className="nl-sources" aria-labelledby="nl-sources-title">
        <h2 id="nl-sources-title">{copy.sourcesTitle}</h2>
        <p>{copy.sourceNote(formatCheckedOn(locale))}</p>
        <ul>
          {OVERLEAF_SOURCES.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noopener noreferrer">
                {source.label}
              </a>
            </li>
          ))}
        </ul>
        <p>{copy.sourcesNote}</p>
      </section>
    </section>
  );
}
