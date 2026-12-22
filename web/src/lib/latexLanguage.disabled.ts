import type { Extension } from "@codemirror/state";

export function latex(_config?: unknown): Extension {
  return [];
}

// Naskah FSTI: the citation completion module imports this source too.
export function latexCompletionSource(_autoCloseTags?: boolean): () => null {
  return () => null;
}
