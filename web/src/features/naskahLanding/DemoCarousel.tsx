import { useEffect, useId, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { LocalizedText } from "@/lib/api";
import { localizedText } from "@/lib/experience";
import type { UiLocale } from "@/lib/i18n";
import { DEMO_ORDER, contentLocale, demoTabs, landingCopy } from "./content";
import { ProductDemo } from "./demos";

export const DEMO_INTERVAL_MS = 7000;

export type DemoHighlight = { title: LocalizedText; description: LocalizedText };

export function prefersReducedMotion() {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;
}

/**
 * Feature tour for the sign-in page: one demo at a time with tabs. It advances
 * on its own, stops while hovered or focused, can be paused, and never moves
 * by itself when the visitor asked the system to reduce motion.
 */
export function DemoCarousel({
  highlights,
  locale
}: {
  highlights: DemoHighlight[];
  locale: UiLocale;
}) {
  const lang = contentLocale(locale);
  const copy = landingCopy[lang];
  const baseId = useId();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(() => prefersReducedMotion());
  const [held, setHeld] = useState(false);
  const running = !paused && !held;

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(
      () => setActive((current) => (current + 1) % DEMO_ORDER.length),
      DEMO_INTERVAL_MS
    );
    return () => window.clearTimeout(timer);
  }, [active, running]);

  const demo = DEMO_ORDER[active];
  const highlight = highlights[active];

  return (
    <div
      className="nl-carousel"
      data-running={running ? "true" : "false"}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHeld(false);
      }}
    >
      <div className="nl-carousel-head">
        <div className="nl-carousel-tabs" role="tablist" aria-label={copy.signInShowcaseTitle}>
          {DEMO_ORDER.map((id, index) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`${baseId}-tab-${id}`}
              aria-selected={index === active}
              aria-controls={`${baseId}-panel`}
              tabIndex={index === active ? 0 : -1}
              className="nl-carousel-tab"
              onClick={() => setActive(index)}
              onKeyDown={(event) => {
                if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                event.preventDefault();
                const step = event.key === "ArrowRight" ? 1 : -1;
                const next = (index + step + DEMO_ORDER.length) % DEMO_ORDER.length;
                setActive(next);
                document.getElementById(`${baseId}-tab-${DEMO_ORDER[next]}`)?.focus();
              }}
            >
              {demoTabs[lang][id]}
              {index === active ? <span className="nl-carousel-progress" key={`${active}-${running}`} /> : null}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="nl-carousel-toggle"
          aria-label={paused ? copy.showcasePlay : copy.showcasePause}
          title={paused ? copy.showcasePlay : copy.showcasePause}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? <Play size={14} /> : <Pause size={14} />}
        </button>
      </div>
      <div
        className="nl-carousel-panel"
        role="tabpanel"
        id={`${baseId}-panel`}
        aria-labelledby={`${baseId}-tab-${demo}`}
      >
        <ProductDemo id={demo} locale={lang} key={demo} />
        {highlight ? (
          <div className="nl-carousel-caption">
            <h2>{localizedText(highlight.title, locale)}</h2>
            <p>{localizedText(highlight.description, locale)}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
