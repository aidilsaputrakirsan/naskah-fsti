import { Check, X } from "lucide-react";
import type { Cell, ComparisonGroup, ContentLocale, Mark } from "./content";
import { landingCopy } from "./content";

/** Half-filled circle for "partial", matching lucide's 24px stroke style. */
function CircleHalf() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function markLabel(mark: Mark, locale: ContentLocale) {
  const copy = landingCopy[locale];
  return mark === "yes" ? copy.legendYes : mark === "partial" ? copy.legendPartial : copy.legendNo;
}

function MarkIcon({ mark }: { mark: Mark }) {
  if (mark === "yes") return <Check size={16} strokeWidth={2.5} />;
  if (mark === "partial") return <CircleHalf />;
  return <X size={16} strokeWidth={2.5} />;
}

function CellContent({ cell, locale }: { cell: Cell; locale: ContentLocale }) {
  return (
    <span className="nl-cell" data-mark={cell.mark}>
      <span className="nl-mark" role="img" aria-label={markLabel(cell.mark, locale)}>
        <MarkIcon mark={cell.mark} />
      </span>
      {cell.note ? <span className="nl-cell-note">{cell.note}</span> : null}
    </span>
  );
}

export function ComparisonLegend({ locale }: { locale: ContentLocale }) {
  const copy = landingCopy[locale];
  return (
    <p className="nl-legend">
      {(["yes", "partial", "no"] as const).map((mark) => (
        <span key={mark} data-mark={mark}>
          <span className="nl-mark" aria-hidden="true">
            <MarkIcon mark={mark} />
          </span>
          {markLabel(mark, locale)}
        </span>
      ))}
    </p>
  );
}

/**
 * Feature table: Overleaf Free, Overleaf Premium, and Naskah FSTI. Groups get
 * a heading row; a single untitled group renders as a plain table. On narrow
 * screens each row becomes a stacked card (see landing.css).
 */
export function ComparisonTable({
  groups,
  locale,
  caption
}: {
  groups: ComparisonGroup[];
  locale: ContentLocale;
  caption: string;
}) {
  const copy = landingCopy[locale];
  const columns = [copy.columnFree, copy.columnPremium, copy.columnNaskah];
  return (
    <div className="nl-table-wrap">
      <table className="nl-table">
        <caption className="nl-visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{copy.columnFeature}</th>
            <th scope="col">{copy.columnFree}</th>
            <th scope="col">{copy.columnPremium}</th>
            <th scope="col" className="nl-us">
              {copy.columnNaskah}
            </th>
          </tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group.title || "rows"}>
            {group.title ? (
              <tr className="nl-group">
                <th scope="colgroup" colSpan={4}>
                  {group.title}
                </th>
              </tr>
            ) : null}
            {group.rows.map((row) => (
              <tr key={row.id}>
                <th scope="row">{row.feature}</th>
                {[row.overleafFree, row.overleafPremium, row.naskah].map((cell, index) => (
                  <td key={columns[index]} data-label={columns[index]} className={index === 2 ? "nl-us" : undefined}>
                    <CellContent cell={cell} locale={locale} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
