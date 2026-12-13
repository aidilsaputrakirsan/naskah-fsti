import type { ProjectComment } from "@/lib/api/types";

export type CommentThread = {
  root: ProjectComment;
  replies: ProjectComment[];
};

export type PlacedCommentThread = CommentThread & {
  /** Current line of the anchor, or null when the quoted line is gone. */
  currentLine: number | null;
};

export type CommentLineMarker = {
  line: number;
  open: number;
  resolved: number;
};

/** Groups the flat comment list into threads, oldest thread first. */
export function groupCommentThreads(comments: readonly ProjectComment[]): CommentThread[] {
  const threads = new Map<string, CommentThread>();
  for (const comment of comments) {
    if (!comment.parent_id) threads.set(comment.id, { root: comment, replies: [] });
  }
  for (const comment of comments) {
    if (!comment.parent_id) continue;
    threads.get(comment.parent_id)?.replies.push(comment);
  }
  const byTime = (left: ProjectComment, right: ProjectComment) =>
    left.created_at.localeCompare(right.created_at) || left.id.localeCompare(right.id);
  const result = [...threads.values()];
  for (const thread of result) thread.replies.sort(byTime);
  return result.sort((left, right) => byTime(left.root, right.root));
}

/**
 * Finds the line a thread points at after the document changed. The stored
 * line wins when it still holds the quoted text; otherwise the nearest line
 * with exactly that text is used. Returns null when the text is gone.
 */
export function locateCommentLine(
  lines: readonly string[],
  storedLine: number,
  quotedText: string | null | undefined
): number | null {
  if (lines.length === 0) return null;
  const clamped = Math.min(Math.max(1, storedLine), lines.length);
  if (quotedText === null || quotedText === undefined) return clamped;
  const matches = (lineNumber: number) => {
    const text = lines[lineNumber - 1];
    return text !== undefined && text.trimEnd() === quotedText.trimEnd();
  };
  if (storedLine >= 1 && storedLine <= lines.length && matches(storedLine)) return storedLine;
  if (quotedText.trim() === "") return clamped;
  for (let distance = 1; distance < lines.length; distance += 1) {
    const before = storedLine - distance;
    const after = storedLine + distance;
    if (before >= 1 && before <= lines.length && matches(before)) return before;
    if (after >= 1 && after <= lines.length && matches(after)) return after;
    if (before < 1 && after > lines.length) break;
  }
  return null;
}

/** Places the threads of one document on its current text. */
export function placeCommentThreads(
  threads: readonly CommentThread[],
  path: string,
  text: string
): PlacedCommentThread[] {
  const lines = text.split("\n");
  return threads
    .filter((thread) => thread.root.document_path === path)
    .map((thread) => ({
      ...thread,
      currentLine: locateCommentLine(
        lines,
        thread.root.line_number ?? 1,
        thread.root.quoted_text
      )
    }));
}

/** Gutter markers, one per line that carries at least one thread. */
export function commentLineMarkers(threads: readonly PlacedCommentThread[]): CommentLineMarker[] {
  const markers = new Map<number, CommentLineMarker>();
  for (const thread of threads) {
    if (thread.currentLine === null) continue;
    const marker = markers.get(thread.currentLine) ?? {
      line: thread.currentLine,
      open: 0,
      resolved: 0
    };
    if (thread.root.resolved_at) marker.resolved += 1;
    else marker.open += 1;
    markers.set(thread.currentLine, marker);
  }
  return [...markers.values()].sort((left, right) => left.line - right.line);
}
