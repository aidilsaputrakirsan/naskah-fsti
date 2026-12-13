import { StateEffect, StateField, type Extension } from "@codemirror/state";
import { EditorView, GutterMarker, ViewPlugin, gutter } from "@codemirror/view";
import type { CommentLineMarker } from "@/features/comments/commentThreads";

/**
 * Naskah FSTI: comment markers beside the line numbers. Markers come from a
 * small external store so React can update them without rebuilding the
 * editor's extension list; clicking the gutter opens or starts a thread.
 */
export class CommentMarkerStore {
  private markers: CommentLineMarker[] = [];
  private readonly listeners = new Set<() => void>();

  get(): CommentLineMarker[] {
    return this.markers;
  }

  set(markers: CommentLineMarker[]) {
    this.markers = markers;
    for (const listener of this.listeners) listener();
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

const setCommentMarkers = StateEffect.define<CommentLineMarker[]>();

const commentMarkerField = StateField.define<Map<number, CommentLineMarker>>({
  create: () => new Map(),
  update(value, transaction) {
    for (const effect of transaction.effects) {
      if (effect.is(setCommentMarkers)) {
        return new Map(effect.value.map((marker) => [marker.line, marker]));
      }
    }
    return value;
  }
});

class ThreadMarker extends GutterMarker {
  constructor(
    private readonly marker: CommentLineMarker,
    private readonly label: string
  ) {
    super();
  }

  eq(other: GutterMarker): boolean {
    return (
      other instanceof ThreadMarker &&
      other.marker.open === this.marker.open &&
      other.marker.resolved === this.marker.resolved &&
      other.label === this.label
    );
  }

  toDOM() {
    const element = document.createElement("span");
    const open = this.marker.open > 0;
    element.className = `cm-comment-marker ${open ? "cm-comment-marker--open" : "cm-comment-marker--resolved"}`;
    element.textContent = String(open ? this.marker.open : this.marker.resolved);
    element.title = this.label;
    return element;
  }
}

class AddMarker extends GutterMarker {
  constructor(private readonly label: string) {
    super();
  }

  eq(other: GutterMarker): boolean {
    return other instanceof AddMarker && other.label === this.label;
  }

  toDOM() {
    const element = document.createElement("span");
    element.className = "cm-comment-add";
    element.textContent = "+";
    element.title = this.label;
    return element;
  }
}

export function commentGutterExtension(options: {
  store: CommentMarkerStore;
  canAdd: boolean;
  labels: { thread: string; add: string };
  onLineClick: (line: number, hasThreads: boolean) => void;
}): Extension {
  const addMarker = new AddMarker(options.labels.add);
  const sync = ViewPlugin.fromClass(
    class {
      private readonly unsubscribe: () => void;
      private destroyed = false;

      constructor(private readonly view: EditorView) {
        const push = () => {
          // Dispatching while the view is being constructed or updated is not
          // allowed, so defer to the next microtask.
          queueMicrotask(() => {
            if (!this.destroyed) {
              this.view.dispatch({ effects: setCommentMarkers.of(options.store.get()) });
            }
          });
        };
        this.unsubscribe = options.store.subscribe(push);
        push();
      }

      destroy() {
        this.destroyed = true;
        this.unsubscribe();
      }
    }
  );
  return [
    commentMarkerField,
    sync,
    gutter({
      class: "cm-comment-gutter",
      lineMarker(view, block) {
        const lineNumber = view.state.doc.lineAt(block.from).number;
        const marker = view.state.field(commentMarkerField).get(lineNumber);
        if (marker) return new ThreadMarker(marker, options.labels.thread);
        return options.canAdd ? addMarker : null;
      },
      lineMarkerChange: (update) =>
        update.transactions.some((transaction) =>
          transaction.effects.some((effect) => effect.is(setCommentMarkers))
        ),
      initialSpacer: () => addMarker,
      domEventHandlers: {
        mousedown(view, block, event) {
          if (!(event instanceof MouseEvent) || event.button !== 0) return false;
          const lineNumber = view.state.doc.lineAt(block.from).number;
          const hasThreads = view.state.field(commentMarkerField).has(lineNumber);
          if (!hasThreads && !options.canAdd) return false;
          event.preventDefault();
          options.onLineClick(lineNumber, hasThreads);
          return true;
        }
      }
    }),
    EditorView.baseTheme({
      ".cm-comment-gutter .cm-gutterElement": {
        width: "18px",
        padding: "0 2px",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
      },
      ".cm-comment-marker": {
        minWidth: "14px",
        height: "14px",
        padding: "0 3px",
        borderRadius: "7px",
        fontSize: "9px",
        lineHeight: "14px",
        textAlign: "center",
        fontWeight: "700",
        color: "#fff"
      },
      ".cm-comment-marker--open": { background: "#d97706" },
      ".cm-comment-marker--resolved": { background: "#94a3b8" },
      ".cm-comment-add": {
        opacity: "0",
        fontWeight: "700",
        color: "#64748b"
      },
      ".cm-comment-gutter .cm-gutterElement:hover .cm-comment-add": { opacity: "1" }
    })
  ];
}
