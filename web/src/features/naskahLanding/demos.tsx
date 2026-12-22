// Small, looping illustrations of real Naskah FSTI features, drawn with HTML
// and CSS so they stay sharp, light, and localized. They are decorative: the
// heading and caption next to each demo carry the meaning for screen readers.
import { Check, Download, X } from "lucide-react";
import type { ContentLocale, DemoId } from "./content";
import { demoScenes } from "./content";

function CiteDemo({ locale }: { locale: ContentLocale }) {
  const scene = demoScenes[locale].cite;
  return (
    <div className="nl-demo nl-demo-cite">
      <div className="nl-demo-bar">
        <span className="nl-demo-file">{scene.file}</span>
      </div>
      <div className="nl-code">
        <div className="nl-line">
          <b>12</b>
          <span>{scene.lines[0]}</span>
        </div>
        <div className="nl-line nl-line-active">
          <b>13</b>
          <span>
            {scene.lines[1]}
            <span className="nl-kw">{scene.prefix}</span>
            <span className="nl-typed" style={{ ["--nl-chars" as string]: scene.typed.length }}>
              {scene.typed}
            </span>
            <span className="nl-caret" />
          </span>
        </div>
        <div className="nl-line">
          <b>14</b>
          <span />
        </div>
      </div>
      <div className="nl-completions">
        {scene.options.map(([key, detail], index) => (
          <div className={`nl-option nl-option-${index}`} key={key}>
            <strong>{key}</strong>
            <span>{detail}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReviewDemo({ locale }: { locale: ContentLocale }) {
  const scene = demoScenes[locale].review;
  return (
    <div className="nl-demo nl-demo-review">
      <div className="nl-review-page">
        <p>
          {scene.before}
          <del>{scene.removed}</del> <ins>{scene.added}</ins>
          <span className="nl-review-cursor">
            <span>{scene.author}</span>
          </span>
          {scene.after}
        </p>
        <span className="nl-review-line" />
        <span className="nl-review-line short" />
      </div>
      <div className="nl-review-comment">
        <div className="nl-review-author">
          <span className="nl-avatar">{scene.author.slice(0, 1)}</span>
          <strong>{scene.author}</strong>
        </div>
        <p>{scene.comment}</p>
        <div className="nl-review-actions">
          <span className="nl-chip nl-chip-accept">
            <Check size={12} />
            {scene.accept}
          </span>
          <span className="nl-chip">
            <X size={12} />
            {scene.reject}
          </span>
        </div>
      </div>
    </div>
  );
}

function HistoryDemo({ locale }: { locale: ContentLocale }) {
  const scene = demoScenes[locale].history;
  return (
    <div className="nl-demo nl-demo-history">
      <div className="nl-demo-bar">
        <span className="nl-demo-file">{scene.title}</span>
      </div>
      <ol className="nl-history-list">
        {scene.rows.map(([time, kind, label], index) => (
          <li className={index === 1 ? "nl-history-selected" : undefined} key={`${time}-${kind}`}>
            <span className="nl-history-dot" />
            <span className="nl-history-text">
              <strong>{time}</strong>
              <span>{kind}</span>
            </span>
            {label ? <span className="nl-history-label">{label}</span> : null}
          </li>
        ))}
      </ol>
      <div className="nl-history-download">
        <span className="nl-history-button">
          <span className="nl-history-idle">
            <Download size={13} />
            {scene.download}
          </span>
          <span className="nl-history-done">
            <Check size={13} />
            {scene.done}
          </span>
        </span>
      </div>
    </div>
  );
}

export function ProductDemo({ id, locale }: { id: DemoId; locale: ContentLocale }) {
  const Demo = id === "cite" ? CiteDemo : id === "review" ? ReviewDemo : HistoryDemo;
  return (
    <div className="nl-demo-frame" aria-hidden="true" data-demo={id}>
      <Demo locale={locale} />
    </div>
  );
}
