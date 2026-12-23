import { useId, useState } from "react";
import { PRODUCT_ICON_URL } from "@/lib/naskah";
import type { ContentLocale } from "./content";
import { HERO_TABS, heroCopy, highlightTypst, type HeroTab } from "./homeContent";

/**
 * The home page's product shot: an editor window drawn in HTML, with Typst
 * source on the left and its real compiled preview on the right. The tabs
 * switch between three short examples (equations, a table, citations).
 * The window chrome is decorative; the preview image carries the alt text.
 */
export function HeroEditor({ locale }: { locale: ContentLocale }) {
  const copy = heroCopy[locale];
  const [active, setActive] = useState<HeroTab>("math");
  const baseId = useId();
  const scene = copy.scenes[active];
  const lines = scene.code.split("\n");

  const moveFocus = (from: HeroTab, step: number) => {
    const index = (HERO_TABS.indexOf(from) + step + HERO_TABS.length) % HERO_TABS.length;
    const next = HERO_TABS[index] ?? "math";
    setActive(next);
    document.getElementById(`${baseId}-tab-${next}`)?.focus();
  };

  return (
    <div className="nl-hero-demo">
      <div className="nl-hero-tabs" role="tablist" aria-label={copy.demoLabel}>
        {HERO_TABS.map((tab) => (
          <button
            key={tab}
            id={`${baseId}-tab-${tab}`}
            type="button"
            role="tab"
            aria-selected={tab === active}
            aria-controls={`${baseId}-panel`}
            tabIndex={tab === active ? 0 : -1}
            className={tab === active ? "is-active" : undefined}
            onClick={() => setActive(tab)}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") moveFocus(tab, 1);
              if (event.key === "ArrowLeft") moveFocus(tab, -1);
            }}
          >
            {copy.scenes[tab].label}
          </button>
        ))}
      </div>

      <div
        id={`${baseId}-panel`}
        className="nl-hero-window"
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${active}`}
      >
        <div className="nl-hero-bar" aria-hidden="true">
          <img className="nl-hero-mark" src={PRODUCT_ICON_URL} alt="" width={18} height={18} />
          <strong className="nl-hero-project">{copy.project}</strong>
          <span className="nl-hero-saved">{copy.saved}</span>
          <span className="nl-hero-avatars">
            <span>A</span>
            <span>S</span>
          </span>
          <span className="nl-hero-share">{copy.share}</span>
        </div>

        <div className="nl-hero-panes">
          <div className="nl-hero-code" aria-hidden="true">
            <div className="nl-hero-pane-head">
              <span className="nl-hero-file">main.typ</span>
            </div>
            <div className="nl-hero-lines" key={`code-${active}`}>
              {lines.map((line, index) => (
                <div className="nl-hero-line" key={index}>
                  <b>{index + 1}</b>
                  <span>
                    {highlightTypst(line).map((token, tokenIndex) => (
                      <span key={tokenIndex} className={token.kind === "plain" ? undefined : `nl-tok-${token.kind}`}>
                        {token.text}
                      </span>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="nl-hero-preview">
            <div className="nl-hero-pane-head" aria-hidden="true">
              <span>{copy.previewLabel}</span>
              <span className="nl-hero-page">1 / 1</span>
            </div>
            <div className="nl-hero-paper">
              <img key={`preview-${active}`} src={scene.preview} alt={scene.previewAlt} width={272} height={204} />
            </div>
          </div>
        </div>

        <div className="nl-hero-status" aria-hidden="true">
          <span className="nl-hero-online">{copy.connected}</span>
          <span>{copy.compiled}</span>
          <span className="nl-hero-status-end">{scene.cursor}</span>
          <span>Typst</span>
        </div>
      </div>
    </div>
  );
}
