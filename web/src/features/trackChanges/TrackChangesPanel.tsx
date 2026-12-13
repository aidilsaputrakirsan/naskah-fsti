import { Check, GitPullRequestArrow, X } from "lucide-react";
import { UiButton } from "@/components/ui";
import { formatDateTime, type Translator, type UiLocale } from "@/lib/i18n";
import type { ResolvedSuggestion } from "@/features/trackChanges/model";
import type { TrackedChangesController } from "@/features/trackChanges/useTrackedChanges";

const SNIPPET_CHARS = 160;

function lineOf(text: string, offset: number) {
  let line = 1;
  const end = Math.min(offset, text.length);
  for (let index = 0; index < end; index += 1) {
    if (text.charCodeAt(index) === 10) line += 1;
  }
  return line;
}

function snippet(text: string) {
  const shown = text.length > SNIPPET_CHARS ? `${text.slice(0, SNIPPET_CHARS)}…` : text;
  return shown.replace(/\n/g, "↵ ");
}

/**
 * Groups a deletion and an insertion by the same author at the same place,
 * so a replacement is reviewed as one item.
 */
export type SuggestionGroup = { key: string; items: ResolvedSuggestion[] };

export function groupSuggestions(suggestions: ResolvedSuggestion[]): SuggestionGroup[] {
  const groups: SuggestionGroup[] = [];
  for (const item of suggestions) {
    const previous = groups.length > 0 ? groups[groups.length - 1] : undefined;
    const last = previous?.items[previous.items.length - 1];
    if (
      previous &&
      last &&
      last.kind === "delete" &&
      item.kind === "insert" &&
      last.from === item.from &&
      last.authorId === item.authorId
    ) {
      previous.items.push(item);
      continue;
    }
    groups.push({ key: item.id, items: [item] });
  }
  return groups;
}

export function TrackChangesPanel({
  width,
  controller,
  trackingEnabled,
  onTrackingChange,
  canWrite,
  available,
  activePath,
  activeText,
  onReveal,
  locale,
  t
}: {
  width: number;
  controller: TrackedChangesController;
  trackingEnabled: boolean;
  onTrackingChange: (enabled: boolean) => void;
  canWrite: boolean;
  available: boolean;
  activePath: string;
  activeText: string;
  onReveal: (path: string, line: number) => void;
  locale: UiLocale;
  t: Translator;
}) {
  const groups = groupSuggestions(controller.suggestions);
  return (
    <aside className="panel panel-right track-changes-panel" style={{ width }}>
      <div className="panel-header">
        <h2 className="track-changes-title">
          <GitPullRequestArrow size={14} aria-hidden />
          {t("trackChanges.title")}
        </h2>
        <span className="panel-header-count">{groups.length}</span>
      </div>
      <div className="track-changes-body">
        {canWrite && (
          <label className="track-changes-toggle">
            <input
              type="checkbox"
              checked={trackingEnabled}
              onChange={(event) => onTrackingChange(event.target.checked)}
            />
            <span>
              <strong>{t("trackChanges.toggle")}</strong>
              <small>{t("trackChanges.toggleHint")}</small>
            </span>
          </label>
        )}
        {!available ? (
          <p className="track-changes-hint">{t("trackChanges.openTextFile")}</p>
        ) : groups.length === 0 ? (
          <p className="track-changes-hint">{t("trackChanges.empty", { path: activePath })}</p>
        ) : (
          <>
            <p className="track-changes-hint">{t("trackChanges.fileSummary", { path: activePath, count: groups.length })}</p>
            {canWrite && (
              <div className="track-changes-bulk">
                <UiButton size="sm" variant="secondary" onClick={() => controller.acceptAll()}>
                  <Check size={13} aria-hidden /> {t("trackChanges.acceptAll")}
                </UiButton>
                <UiButton
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    if (window.confirm(t("trackChanges.rejectAllConfirm", { count: groups.length }))) {
                      controller.rejectAll();
                    }
                  }}
                >
                  <X size={13} aria-hidden /> {t("trackChanges.rejectAll")}
                </UiButton>
              </div>
            )}
            <ul className="track-changes-list">
              {groups.map((group) => {
                const first = group.items[0];
                const line = lineOf(activeText, first.from);
                const kind =
                  group.items.length > 1 ? "replace" : first.kind === "insert" ? "insert" : "delete";
                return (
                  <li key={group.key} className="track-change-item">
                    <button
                      type="button"
                      className="track-change-jump"
                      onClick={() => onReveal(activePath, line)}
                      title={t("trackChanges.jump")}
                    >
                      <span className="track-change-meta">
                        <span className={`track-change-kind track-change-kind--${kind}`}>
                          {t(`trackChanges.kind.${kind}`)}
                        </span>
                        <strong>{first.authorName || t("trackChanges.unknownAuthor")}</strong>
                        <span>{t("trackChanges.line", { line })}</span>
                      </span>
                      <span className="track-change-text">
                        {group.items.map((item) =>
                          item.kind === "insert" ? (
                            <ins key={item.id}>{snippet(item.text)}</ins>
                          ) : (
                            <del key={item.id}>{snippet(item.text)}</del>
                          )
                        )}
                      </span>
                      <time dateTime={first.createdAt}>{formatDateTime(locale, first.createdAt)}</time>
                    </button>
                    {canWrite && (
                      <div className="track-change-actions">
                        <UiButton
                          size="sm"
                          variant="secondary"
                          onClick={() => group.items.forEach((item) => controller.accept(item.id))}
                        >
                          <Check size={13} aria-hidden /> {t("trackChanges.accept")}
                        </UiButton>
                        <UiButton
                          size="sm"
                          variant="ghost"
                          onClick={() => [...group.items].reverse().forEach((item) => controller.reject(item.id))}
                        >
                          <X size={13} aria-hidden /> {t("trackChanges.reject")}
                        </UiButton>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <p className="track-changes-note">{t("trackChanges.note")}</p>
      </div>
    </aside>
  );
}
