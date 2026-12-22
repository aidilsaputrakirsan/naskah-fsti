import { CompletionContext } from "@codemirror/autocomplete";
import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import {
  citationCompletionSource,
  citationEntries,
  createBibEntryCache,
  naskahLatex,
  parseBibEntries
} from "./index";
import { shortAuthors } from "./bibEntries";

const BIB = String.raw`
% Pustaka uji (data dummy)
@string{jur = "Jurnal Uji"}
@article{cavoukian2009,
  author  = {Cavoukian, Ann},
  title   = {Privacy by Design: The 7 Foundational Principles},
  year    = {2009}
}
@book{dwork2014,
  title = "The {Algorithmic} Foundations of Differential Privacy",
  author = "Dwork, Cynthia and Roth, Aaron",
  year = 2014,
}
@inproceedings(lee2021,
  author = {Lee, Ana and Putra, Budi and Sari, Citra},
  title = {Sensor Murah untuk \emph{Kualitas} Udara},
  date = {2021-05-01}
)
@comment{ini bukan entri}
@misc{setengah2024,
  title = {Belum selesai diketik
`;

function complete(doc: string, bib = BIB) {
  const entries = parseBibEntries(bib, "pustaka.bib");
  const state = EditorState.create({
    doc,
    extensions: [citationEntries(() => entries, { others: "dkk." })]
  });
  return citationCompletionSource(new CompletionContext(state, doc.length, false));
}

describe("parseBibEntries", () => {
  it("reads keys, authors, titles and years from common entry styles", () => {
    const entries = parseBibEntries(BIB, "pustaka.bib");
    expect(entries.map((entry) => entry.key)).toEqual(["cavoukian2009", "dwork2014", "lee2021", "setengah2024"]);
    expect(entries[1]).toMatchObject({
      type: "book",
      author: "Dwork, Cynthia and Roth, Aaron",
      title: "The Algorithmic Foundations of Differential Privacy",
      year: "2014",
      source: "pustaka.bib"
    });
    expect(entries[2]?.title).toBe("Sensor Murah untuk Kualitas Udara");
    expect(entries[2]?.year).toBe("2021");
  });

  it("never throws on garbage", () => {
    expect(parseBibEntries("@@@ { , = }} @article{")).toEqual([]);
    expect(parseBibEntries("")).toEqual([]);
  });
});

describe("shortAuthors", () => {
  it("shortens one, two and many authors", () => {
    expect(shortAuthors("Cavoukian, Ann", "dkk.")).toBe("Cavoukian");
    expect(shortAuthors("Cynthia Dwork and Aaron Roth", "dkk.")).toBe("Dwork & Roth");
    expect(shortAuthors("Lee, Ana and Putra, Budi and Sari, Citra", "dkk.")).toBe("Lee dkk.");
    expect(shortAuthors("", "dkk.")).toBe("");
  });
});

describe("citationCompletionSource", () => {
  it("lists every key right after \\cite{", () => {
    const result = complete(String.raw`Menurut \cite{`);
    expect(result?.options.map((option) => option.label)).toEqual([
      "cavoukian2009",
      "dwork2014",
      "lee2021",
      "setengah2024"
    ]);
    expect(result?.options[1]?.detail).toBe("Dwork & Roth (2014)");
    expect(result?.options[0]?.info).toBe("Privacy by Design: The 7 Foundational Principles");
  });

  it("searches by key, author and title", () => {
    expect(complete(String.raw`\cite{dw`)?.options.map((option) => option.label)).toEqual(["dwork2014"]);
    expect(complete(String.raw`\citep{putra`)?.options.map((option) => option.label)).toEqual(["lee2021"]);
    expect(complete(String.raw`\parencite[hlm.~3]{kualitas`)?.options.map((option) => option.label)).toEqual(["lee2021"]);
  });

  it("completes the key after a comma and skips keys already cited", () => {
    const doc = String.raw`\textcite{cavoukian2009, `;
    const result = complete(doc);
    expect(result?.from).toBe(doc.length);
    expect(result?.options.map((option) => option.label)).not.toContain("cavoukian2009");
  });

  it("stays quiet outside citations or without a .bib", () => {
    expect(complete("Teks biasa {")).toBeNull();
    expect(complete(String.raw`\section{`)).toBeNull();
    expect(complete(String.raw`\cite{`, "")).toBeNull();
    const state = EditorState.create({ doc: String.raw`\cite{` });
    expect(citationCompletionSource(new CompletionContext(state, 6, false))).toBeNull();
  });
});

describe("createBibEntryCache", () => {
  it("merges .bib files, keeps the first duplicate and reuses unchanged results", () => {
    const read = createBibEntryCache();
    const docs = {
      "main.tex": String.raw`\cite{a}`,
      "a.bib": "@misc{satu, title={A}}",
      "b.bib": "@misc{satu, title={B}} @misc{dua, title={C}}"
    };
    const first = read(docs);
    expect(first.map((entry) => `${entry.key}:${entry.source}`)).toEqual(["satu:a.bib", "dua:b.bib"]);
    expect(read({ ...docs })).toBe(first);
    expect(read({ ...docs, "b.bib": "" }).map((entry) => entry.key)).toEqual(["satu"]);
  });
});

describe("naskahLatex", () => {
  it("builds an editor state without autocompletion config conflicts", () => {
    const state = EditorState.create({
      doc: String.raw`\cite{`,
      extensions: [naskahLatex(), citationEntries(() => [], { others: "dkk." })]
    });
    expect(state.doc.length).toBe(6);
  });
});
