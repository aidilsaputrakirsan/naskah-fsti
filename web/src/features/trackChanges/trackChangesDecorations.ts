import { StateEffect, StateField, type Extension, type Range } from "@codemirror/state";
import { Decoration, EditorView, ViewPlugin, WidgetType, type DecorationSet } from "@codemirror/view";
import type { ResolvedSuggestion } from "@/features/trackChanges/model";

/**
 * Naskah FSTI: draws tracked changes in the editor. The suggestions come from
 * an external store (fed from the Yjs document) together with the text they
 * were resolved against; they are applied only once the editor shows that same
 * text, so remote edits cannot place them at stale positions.
 */
export type TrackedChangesSnapshot = { text: string; suggestions: ResolvedSuggestion[] };

export class TrackedChangesStore {
  private snapshot: TrackedChangesSnapshot = { text: "", suggestions: [] };
  private readonly listeners = new Set<() => void>();

  get(): TrackedChangesSnapshot {
    return this.snapshot;
  }

  set(snapshot: TrackedChangesSnapshot) {
    this.snapshot = snapshot;
    for (const listener of this.listeners) listener();
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

const setTrackedChanges = StateEffect.define<DecorationSet>();

const trackedChangesField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value, transaction) {
    for (const effect of transaction.effects) {
      if (effect.is(setTrackedChanges)) return effect.value;
    }
    return transaction.docChanged ? value.map(transaction.changes) : value;
  },
  provide: (field) => EditorView.decorations.from(field)
});

const MAX_WIDGET_CHARS = 400;

class DeletedTextWidget extends WidgetType {
  constructor(
    private readonly text: string,
    private readonly title: string
  ) {
    super();
  }

  eq(other: WidgetType) {
    return other instanceof DeletedTextWidget && other.text === this.text && other.title === this.title;
  }

  toDOM() {
    const element = document.createElement("span");
    element.className = "cm-tracked-delete";
    const shown = this.text.length > MAX_WIDGET_CHARS ? `${this.text.slice(0, MAX_WIDGET_CHARS)}…` : this.text;
    element.textContent = shown.replace(/\n/g, "↵");
    element.title = this.title;
    return element;
  }

  ignoreEvent() {
    return false;
  }
}

export type TrackedChangeLabels = {
  inserted: (author: string) => string;
  deleted: (author: string) => string;
};

export function buildTrackedChangeDecorations(
  suggestions: ResolvedSuggestion[],
  docLength: number,
  labels: TrackedChangeLabels
): DecorationSet {
  const ranges: Range<Decoration>[] = [];
  for (const item of suggestions) {
    if (item.from > docLength || item.to > docLength) continue;
    if (item.kind === "insert") {
      ranges.push(
        Decoration.mark({
          class: "cm-tracked-insert",
          attributes: { title: labels.inserted(item.authorName), "data-suggestion-id": item.id }
        }).range(item.from, item.to)
      );
    } else {
      ranges.push(
        Decoration.widget({
          widget: new DeletedTextWidget(item.text, labels.deleted(item.authorName)),
          side: -1
        }).range(item.from)
      );
    }
  }
  return Decoration.set(ranges, true);
}

export function trackedChangesExtension(options: {
  store: TrackedChangesStore;
  labels: TrackedChangeLabels;
}): Extension {
  const sync = ViewPlugin.fromClass(
    class {
      private readonly unsubscribe: () => void;
      private destroyed = false;
      private pending = true;

      constructor(private readonly view: EditorView) {
        this.unsubscribe = options.store.subscribe(() => {
          this.pending = true;
          this.schedule();
        });
        this.schedule();
      }

      update(update: { docChanged: boolean }) {
        if (update.docChanged && this.pending) this.schedule();
      }

      private schedule() {
        // Dispatching inside a view update is not allowed; defer.
        queueMicrotask(() => {
          if (this.destroyed || !this.pending) return;
          const { text, suggestions } = options.store.get();
          const doc = this.view.state.doc;
          if (doc.length !== text.length || doc.toString() !== text) return;
          this.pending = false;
          this.view.dispatch({
            effects: setTrackedChanges.of(buildTrackedChangeDecorations(suggestions, doc.length, options.labels))
          });
        });
      }

      destroy() {
        this.destroyed = true;
        this.unsubscribe();
      }
    }
  );
  return [
    trackedChangesField,
    sync,
    EditorView.baseTheme({
      ".cm-tracked-insert": {
        backgroundColor: "rgba(30, 127, 79, 0.16)",
        textDecoration: "underline",
        textDecorationColor: "rgba(30, 127, 79, 0.7)",
        textUnderlineOffset: "3px"
      },
      ".cm-tracked-delete": {
        color: "#b42318",
        backgroundColor: "rgba(180, 35, 24, 0.08)",
        textDecoration: "line-through",
        borderRadius: "2px",
        padding: "0 1px"
      }
    })
  ];
}
