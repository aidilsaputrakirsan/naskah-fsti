import * as Y from "yjs";

/**
 * Naskah FSTI: tracked changes ("mode saran").
 *
 * Suggestions live in the same Yjs document as the text, in a map next to the
 * "main" text, so they sync to every collaborator in real time and are stored
 * by the server together with the document state. The server only projects the
 * "main" text, so compilation always uses the text as it stands: suggested
 * insertions are included and suggested deletions are already removed, as in
 * other review tools.
 *
 * - An insertion keeps its text in the document and records the range.
 * - A deletion removes the text and records it at the position where it was.
 * - Accepting drops the record; rejecting undoes the text change.
 *
 * Positions are Yjs relative positions, so they follow concurrent edits.
 */

export const SUGGESTIONS_MAP_NAME = "naskah:suggestions";

export type SuggestionAuthor = { id: string; name: string };

type StoredSuggestion =
  | {
      kind: "insert";
      start: unknown;
      end: unknown;
      authorId: string;
      authorName: string;
      createdAt: string;
    }
  | {
      kind: "delete";
      at: unknown;
      text: string;
      authorId: string;
      authorName: string;
      createdAt: string;
    };

export type ResolvedSuggestion =
  | {
      id: string;
      kind: "insert";
      from: number;
      to: number;
      text: string;
      authorId: string;
      authorName: string;
      createdAt: string;
    }
  | {
      id: string;
      kind: "delete";
      from: number;
      to: number;
      text: string;
      authorId: string;
      authorName: string;
      createdAt: string;
    };

export type TextChange = { from: number; to: number; insert: string };

export function suggestionsMap(ydoc: Y.Doc): Y.Map<StoredSuggestion> {
  return ydoc.getMap<StoredSuggestion>(SUGGESTIONS_MAP_NAME);
}

function newSuggestionId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function relative(ytext: Y.Text, index: number, assoc: number) {
  return Y.relativePositionToJSON(Y.createRelativePositionFromTypeIndex(ytext, index, assoc));
}

function absolute(ydoc: Y.Doc, ytext: Y.Text, stored: unknown): number | null {
  if (!stored || typeof stored !== "object") return null;
  try {
    const position = Y.createAbsolutePositionFromRelativePosition(
      Y.createRelativePositionFromJSON(stored),
      ydoc
    );
    if (!position || position.type !== ytext) return null;
    return Math.max(0, Math.min(position.index, ytext.length));
  } catch {
    return null;
  }
}

function isStoredSuggestion(value: unknown): value is StoredSuggestion {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  if (typeof record.authorId !== "string" || typeof record.createdAt !== "string") return false;
  if (record.kind === "insert") return "start" in record && "end" in record;
  if (record.kind === "delete") return "at" in record && typeof record.text === "string";
  return false;
}

/** Suggestions with absolute positions in the current text, in text order. */
export function resolveSuggestions(ydoc: Y.Doc, ytext: Y.Text = ydoc.getText("main")): ResolvedSuggestion[] {
  const text = ytext.toString();
  const resolved: ResolvedSuggestion[] = [];
  suggestionsMap(ydoc).forEach((value, id) => {
    if (!isStoredSuggestion(value)) return;
    const authorName = typeof value.authorName === "string" ? value.authorName : "";
    if (value.kind === "insert") {
      const from = absolute(ydoc, ytext, value.start);
      const to = absolute(ydoc, ytext, value.end);
      if (from === null || to === null || to <= from) return;
      resolved.push({
        id,
        kind: "insert",
        from,
        to,
        text: text.slice(from, to),
        authorId: value.authorId,
        authorName,
        createdAt: value.createdAt
      });
      return;
    }
    const at = absolute(ydoc, ytext, value.at);
    if (at === null || value.text.length === 0) return;
    resolved.push({
      id,
      kind: "delete",
      from: at,
      to: at,
      text: value.text,
      authorId: value.authorId,
      authorName,
      createdAt: value.createdAt
    });
  });
  return resolved.sort(
    (left, right) =>
      left.from - right.from ||
      (left.kind === right.kind ? 0 : left.kind === "delete" ? -1 : 1) ||
      left.createdAt.localeCompare(right.createdAt)
  );
}

function storeInsert(
  map: Y.Map<StoredSuggestion>,
  ytext: Y.Text,
  id: string,
  from: number,
  to: number,
  author: SuggestionAuthor,
  createdAt: string
) {
  map.set(id, {
    kind: "insert",
    // The range starts at its first character and ends after its last one,
    // so text typed inside it stays inside and text typed at its edges stays
    // outside unless the same author extends it on purpose.
    start: relative(ytext, from, 0),
    end: relative(ytext, to, -1),
    authorId: author.id,
    authorName: author.name,
    createdAt
  });
}

function storeDelete(
  map: Y.Map<StoredSuggestion>,
  ytext: Y.Text,
  id: string,
  at: number,
  text: string,
  author: SuggestionAuthor,
  createdAt: string
) {
  map.set(id, {
    kind: "delete",
    // Anchor to the character before the gap, so a replacement typed at the
    // same place reads "old → new" rather than "new → old".
    at: relative(ytext, at, -1),
    text,
    authorId: author.id,
    authorName: author.name,
    createdAt
  });
}

function applyTrackedDeletion(
  ydoc: Y.Doc,
  ytext: Y.Text,
  from: number,
  to: number,
  author: SuggestionAuthor,
  now: string
) {
  const map = suggestionsMap(ydoc);
  const current = ytext.toString();
  const suggestions = resolveSuggestions(ydoc, ytext);
  const inserts = suggestions.filter((item) => item.kind === "insert" && item.to > from && item.from < to);
  const deletes = suggestions.filter(
    (item) =>
      item.kind === "delete" &&
      item.from >= from &&
      item.from <= to &&
      // Markers at the edges are merged only with the same author's
      // deletions (typing backspace or delete repeatedly).
      (item.from > from && item.from < to ? true : item.authorId === author.id)
  );

  // Rebuild the original text of the range: characters that were not
  // suggested insertions, plus earlier deletions at their positions.
  let removed = "";
  const markersAt = (position: number) =>
    deletes.filter((item) => item.from === position).map((item) => item.text).join("");
  removed += markersAt(from);
  for (let index = from; index < to; index += 1) {
    if (index > from) removed += markersAt(index);
    const insideInsertion = inserts.some((item) => index >= item.from && index < item.to);
    if (!insideInsertion) removed += current.charAt(index);
  }
  if (to > from) removed += markersAt(to);

  for (const item of deletes) map.delete(item.id);
  ytext.delete(from, to - from);
  if (removed.length > 0) {
    const existing = deletes.find((item) => item.authorId === author.id);
    storeDelete(map, ytext, existing?.id ?? newSuggestionId(), from, removed, author, existing?.createdAt ?? now);
  }
}

function applyTrackedInsertion(
  ydoc: Y.Doc,
  ytext: Y.Text,
  at: number,
  text: string,
  author: SuggestionAuthor,
  now: string
) {
  const map = suggestionsMap(ydoc);
  const suggestions = resolveSuggestions(ydoc, ytext);
  // Typing back exactly what this author just deleted (for example an undo)
  // cancels the deletion instead of suggesting the same text again.
  const cancelled = suggestions.find(
    (item) => item.kind === "delete" && item.from === at && item.authorId === author.id && item.text === text
  );
  ytext.insert(at, text);
  if (cancelled) {
    map.delete(cancelled.id);
    return;
  }
  const end = at + text.length;
  const containing = suggestions.find((item) => item.kind === "insert" && item.from < at && at < item.to);
  if (containing) return; // the existing range grows by itself
  const adjacent = suggestions.find(
    (item) => item.kind === "insert" && item.authorId === author.id && (item.to === at || item.from === at)
  );
  if (adjacent?.kind === "insert") {
    const from = adjacent.to === at ? adjacent.from : at;
    const to = adjacent.to === at ? end : adjacent.to + text.length;
    storeInsert(map, ytext, adjacent.id, from, to, author, adjacent.createdAt);
    return;
  }
  storeInsert(map, ytext, newSuggestionId(), at, end, author, now);
}

/**
 * Applies editor changes (positions relative to the text before the edit) as
 * tracked suggestions, in one Yjs transaction.
 */
export function applyTrackedChanges(
  ydoc: Y.Doc,
  ytext: Y.Text,
  changes: TextChange[],
  author: SuggestionAuthor,
  now: string = new Date().toISOString()
) {
  const ordered = [...changes].sort((left, right) => right.from - left.from || right.to - left.to);
  ydoc.transact(() => {
    for (const change of ordered) {
      const from = Math.max(0, Math.min(change.from, ytext.length));
      const to = Math.max(from, Math.min(change.to, ytext.length));
      if (to > from) applyTrackedDeletion(ydoc, ytext, from, to, author, now);
      if (change.insert) applyTrackedInsertion(ydoc, ytext, from, change.insert, author, now);
    }
    pruneEmptySuggestions(ydoc, ytext);
  });
}

function pruneEmptySuggestions(ydoc: Y.Doc, ytext: Y.Text) {
  const live = new Set(resolveSuggestions(ydoc, ytext).map((item) => item.id));
  const map = suggestionsMap(ydoc);
  for (const id of Array.from(map.keys())) {
    if (!live.has(id)) map.delete(id);
  }
}

/** Keeps the text change and forgets the suggestion. */
export function acceptSuggestion(ydoc: Y.Doc, id: string) {
  ydoc.transact(() => {
    suggestionsMap(ydoc).delete(id);
  });
}

/** Undoes the suggested text change and forgets the suggestion. */
export function rejectSuggestion(ydoc: Y.Doc, id: string, ytext: Y.Text = ydoc.getText("main")) {
  const target = resolveSuggestions(ydoc, ytext).find((item) => item.id === id);
  ydoc.transact(() => {
    const map = suggestionsMap(ydoc);
    map.delete(id);
    if (!target) return;
    if (target.kind === "insert") ytext.delete(target.from, target.to - target.from);
    else ytext.insert(target.from, target.text);
  });
}

export function acceptAllSuggestions(ydoc: Y.Doc) {
  ydoc.transact(() => {
    suggestionsMap(ydoc).clear();
  });
}

export function rejectAllSuggestions(ydoc: Y.Doc, ytext: Y.Text = ydoc.getText("main")) {
  // Undo from the end of the text so earlier positions stay valid.
  const ordered = resolveSuggestions(ydoc, ytext).reverse();
  ydoc.transact(() => {
    for (const item of ordered) {
      if (item.kind === "insert") ytext.delete(item.from, item.to - item.from);
      else ytext.insert(item.from, item.text);
    }
    suggestionsMap(ydoc).clear();
  });
}
