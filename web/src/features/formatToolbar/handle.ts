// Naskah FSTI: the bridge between the format toolbar and the live CodeMirror
// view. The toolbar sits outside the editor, so it reaches the view through
// this handle and re-renders when the cursor moves (heading dropdown).

import { Prec, type EditorState, type Extension, type TransactionSpec } from "@codemirror/state";
import { EditorView, ViewPlugin, keymap } from "@codemirror/view";
import { toggleInline, type FormatLanguage } from "./formatting";

export type FormatHandle = {
  extension: Extension;
  /** Applies `build(state)` to the live editor; false when there is none or it is read-only. */
  run: (build: (state: EditorState) => TransactionSpec | null) => boolean;
  /** Runs a CodeMirror command (undo, search) on the live editor. */
  command: (command: (view: EditorView) => boolean) => boolean;
  view: () => EditorView | null;
  subscribe: (listener: () => void) => () => void;
  /** Bumps whenever the selection or document changes; for useSyncExternalStore. */
  version: () => number;
};

export function createFormatHandle(): FormatHandle {
  let current: EditorView | null = null;
  let version = 0;
  const listeners = new Set<() => void>();
  const notify = () => {
    version += 1;
    for (const listener of listeners) listener();
  };
  const plugin = ViewPlugin.define((view) => {
    current = view;
    queueMicrotask(notify);
    return {
      update(update) {
        current = update.view;
        if (update.selectionSet || update.docChanged) notify();
      },
      destroy() {
        if (current === view) {
          current = null;
          queueMicrotask(notify);
        }
      }
    };
  });
  const run: FormatHandle["run"] = (build) => {
    const view = current;
    if (!view || view.state.readOnly) return false;
    const spec = build(view.state);
    if (!spec) return false;
    view.dispatch(spec);
    view.focus();
    return true;
  };
  const command: FormatHandle["command"] = (fn) => {
    const view = current;
    if (!view) return false;
    const handled = fn(view);
    view.focus();
    return handled;
  };
  return {
    extension: plugin,
    run,
    command,
    view: () => current,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    version: () => version
  };
}

/** Ctrl/Cmd+B and Ctrl/Cmd+I for bold and italic, ahead of the default keymap. */
export function formatKeymap(language: FormatLanguage): Extension {
  const style = (kind: "bold" | "italic") => (view: EditorView) => {
    if (view.state.readOnly) return false;
    view.dispatch(toggleInline(view.state, language, kind));
    return true;
  };
  return Prec.high(
    keymap.of([
      { key: "Mod-b", preventDefault: true, run: style("bold") },
      { key: "Mod-i", preventDefault: true, run: style("italic") }
    ])
  );
}
