// Naskah FSTI: citation search while typing. Inside \cite{...} (and natbib /
// biblatex variants) the editor lists keys from the project's .bib files,
// searchable by key, author or title.
//
// codemirror-lang-latex installs its own autocompletion with `override`, and
// CodeMirror refuses two different overrides. naskahLatex() therefore turns
// the package's autocompletion off and installs one that runs both sources.

import { autocompletion, completionKeymap, type Completion, type CompletionContext, type CompletionResult } from "@codemirror/autocomplete";
import { Facet, type Extension } from "@codemirror/state";
import { keymap } from "@codemirror/view";
import { latex, latexCompletionSource } from "codemirror-lang-latex";
import { shortAuthors, type BibEntry } from "./bibEntries";

export { createBibEntryCache, parseBibEntries, type BibEntry } from "./bibEntries";

export type CiteLabels = {
  /** Word for "et al.", e.g. "dkk.". */
  others: string;
};

type CiteProvider = { entries: () => BibEntry[]; labels: CiteLabels };

const citeProviderFacet = Facet.define<CiteProvider, CiteProvider | null>({
  combine: (values) => values[0] ?? null
});

/** Supplies the citation entries. `entries` is called lazily on each lookup. */
export function citationEntries(entries: () => BibEntry[], labels: CiteLabels): Extension {
  return citeProviderFacet.of({ entries, labels });
}

export const MAX_CITE_OPTIONS = 50;

// \cite, \citep, \citet, \parencite, \textcite, \autocite, \footcite, \nocite,
// \citeauthor, \Cite ... with optional starred form and [pre][post] notes.
const CITE_BEFORE = /\\[a-zA-Z]*[cC]ite[a-zA-Z]*\*?(?:\[[^\]\n]*\]){0,2}\{[^}\n]*/;

export function citationCompletionSource(context: CompletionContext): CompletionResult | null {
  const provider = context.state.facet(citeProviderFacet);
  if (!provider) return null;
  const match = context.matchBefore(CITE_BEFORE);
  if (!match) return null;
  const inside = match.text.slice(match.text.lastIndexOf("{") + 1);
  const segmentStart = inside.lastIndexOf(",") + 1;
  const rawSegment = inside.slice(segmentStart);
  const query = rawSegment.trimStart();
  const from = context.pos - query.length;
  const alreadyCited = new Set(
    inside
      .slice(0, segmentStart)
      .split(",")
      .map((key) => key.trim())
      .filter(Boolean)
  );
  const entries = provider.entries().filter((entry) => !alreadyCited.has(entry.key));
  if (entries.length === 0) return null;
  const options = rankEntries(entries, query)
    .slice(0, MAX_CITE_OPTIONS)
    .map((entry): Completion => citationOption(entry, provider.labels));
  if (options.length === 0) return null;
  return { from, to: context.pos, options, filter: false };
}

function rankEntries(entries: BibEntry[], query: string): BibEntry[] {
  const needle = query.toLowerCase();
  if (!needle) return entries;
  const scored: Array<{ entry: BibEntry; score: number }> = [];
  for (const entry of entries) {
    const key = entry.key.toLowerCase();
    let score = -1;
    if (key.startsWith(needle)) score = 0;
    else if (key.includes(needle)) score = 1;
    else if (entry.author.toLowerCase().includes(needle)) score = 2;
    else if (entry.title.toLowerCase().includes(needle)) score = 3;
    else if (entry.year.includes(needle)) score = 4;
    if (score >= 0) scored.push({ entry, score });
  }
  return scored.sort((a, b) => a.score - b.score).map((item) => item.entry);
}

function citationOption(entry: BibEntry, labels: CiteLabels): Completion {
  const author = shortAuthors(entry.author, labels.others);
  const detail = [author, entry.year && `(${entry.year})`].filter(Boolean).join(" ");
  return {
    label: entry.key,
    detail: detail || undefined,
    info: entry.title || undefined,
    type: "text",
    boost: 99
  };
}

/** The LaTeX language support used by the Naskah editor. */
export function naskahLatex(): Extension {
  return [
    latex({ enableAutocomplete: false }),
    autocompletion({
      override: [citationCompletionSource, latexCompletionSource(true)],
      defaultKeymap: true,
      activateOnTyping: true,
      icons: true
    }),
    keymap.of(completionKeymap)
  ];
}
