import { GitPullRequestArrow } from "lucide-react";
import type { Translator } from "@/lib/i18n";
import type { WorkspaceOptionalPanelDescriptor } from "@/pages/workspace/types";
import "@/features/trackChanges/trackChanges.css";

export const TRACK_CHANGES_PANEL_ID = "feature:track-changes" as const;

export function trackChangesWorkspacePanel(
  active: boolean,
  pending: number,
  t: Translator
): WorkspaceOptionalPanelDescriptor {
  return {
    panel: TRACK_CHANGES_PANEL_ID,
    label: pending > 0 ? t("trackChanges.panelLabelCount", { count: pending }) : t("trackChanges.panelLabel"),
    icon: <GitPullRequestArrow size={14} aria-hidden />,
    active
  };
}

/** Editor-header switch that shows and changes the suggestion mode. */
export function TrackChangesToggle({
  enabled,
  onChange,
  t
}: {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
  t: Translator;
}) {
  return (
    <button
      type="button"
      className={`track-changes-switch${enabled ? " is-on" : ""}`}
      aria-pressed={enabled}
      title={t("trackChanges.toggleHint")}
      onClick={() => onChange(!enabled)}
    >
      <span className="track-changes-switch-dot" aria-hidden />
      {enabled ? t("trackChanges.switchOn") : t("trackChanges.switchOff")}
    </button>
  );
}

export { TrackChangesPanel, groupSuggestions } from "@/features/trackChanges/TrackChangesPanel";
export { trackedChangesExtension } from "@/features/trackChanges/trackChangesDecorations";
export { useTrackChangesPreference, useTrackedChanges } from "@/features/trackChanges/useTrackedChanges";
