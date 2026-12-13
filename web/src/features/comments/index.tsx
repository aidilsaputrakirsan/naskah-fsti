import { MessageSquare } from "lucide-react";
import type { Translator } from "@/lib/i18n";
import type { WorkspaceOptionalPanelDescriptor } from "@/pages/workspace/types";
import "@/features/comments/comments.css";

export const COMMENTS_PANEL_ID = "feature:comments" as const;

export function commentsWorkspacePanel(
  active: boolean,
  openThreads: number,
  t: Translator
): WorkspaceOptionalPanelDescriptor {
  return {
    panel: COMMENTS_PANEL_ID,
    label: openThreads > 0
      ? t("comments.panelLabelCount", { count: openThreads })
      : t("comments.panelLabel"),
    icon: <MessageSquare size={14} aria-hidden />,
    active
  };
}

export { CommentsPanel, type CommentDraft } from "@/features/comments/CommentsPanel";
export { CommentMarkerStore, commentGutterExtension } from "@/features/comments/commentGutter";
export {
  commentLineMarkers,
  placeCommentThreads
} from "@/features/comments/commentThreads";
export { useProjectComments } from "@/features/comments/useProjectComments";
