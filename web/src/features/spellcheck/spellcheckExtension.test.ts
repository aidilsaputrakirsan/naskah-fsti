// @vitest-environment jsdom

import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SpellService } from "./service";
import { misspelledRanges, openSpellMenu, SPELL_CHECK_DELAY_MS, spellcheckExtension } from "./spellcheckExtension";

const labels = {
  loading: "loading",
  noSuggestions: "none",
  addToDictionary: "add",
  ignore: "ignore",
  menu: "menu"
};

function fakeService(wrong: string[]): SpellService {
  return {
    check: vi.fn(async (words: string[]) => new Set(words.filter((word) => wrong.includes(word)))),
    isWrong: (word) => wrong.includes(word),
    suggest: vi.fn(async () => ["bertujuan"])
  };
}

async function flush() {
  await vi.advanceTimersByTimeAsync(SPELL_CHECK_DELAY_MS + 10);
}

function setup(doc: string, extra: Partial<Parameters<typeof spellcheckExtension>[0]> = {}) {
  const service = fakeService(["bertujaun", "tidk"]);
  const onAddWord = vi.fn();
  const parent = document.createElement("div");
  document.body.append(parent);
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc,
      extensions: [spellcheckExtension({ mode: "latex", service, personalWords: [], onAddWord, labels, ...extra })]
    })
  });
  return { view, service, onAddWord };
}

afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe("spellcheckExtension", () => {
  it("underlines misspelled prose words but not commands or citations", async () => {
    vi.useFakeTimers();
    const doc = "Penelitian ini bertujaun \\cite{bertujaun} dan tidk.";
    const { view } = setup(doc);
    await flush();
    expect(misspelledRanges(view).map(({ from, to }) => doc.slice(from, to))).toEqual(["bertujaun", "tidk"]);
    expect(view.dom.querySelectorAll(".nf-misspelled")).toHaveLength(2);
  });

  it("rechecks after typing pauses and keeps marks in place while typing", async () => {
    vi.useFakeTimers();
    const { view } = setup("kata bertujaun");
    await flush();
    view.dispatch({ changes: { from: 0, insert: "Ini " } });
    expect(misspelledRanges(view)).toEqual([{ from: 9, to: 18 }]);
    view.dispatch({ changes: { from: view.state.doc.length, insert: " tidk" } });
    await flush();
    expect(misspelledRanges(view)).toHaveLength(2);
  });

  it("leaves the word being typed alone until the cursor moves away", async () => {
    vi.useFakeTimers();
    const { view } = setup("");
    view.focus();
    view.dispatch({ changes: { from: 0, insert: "kata tidk" }, selection: { anchor: 9 } });
    vi.spyOn(view, "hasFocus", "get").mockReturnValue(true);
    await flush();
    expect(misspelledRanges(view)).toEqual([]);
    view.dispatch({ selection: { anchor: 0 } });
    await flush();
    expect(misspelledRanges(view)).toEqual([{ from: 5, to: 9 }]);
  });

  it("respects the personal dictionary", async () => {
    vi.useFakeTimers();
    const { view } = setup("kata Bertujaun tidk", { personalWords: ["bertujaun"] });
    await flush();
    expect(misspelledRanges(view)).toEqual([{ from: 15, to: 19 }]);
  });

  it("replaces a word from the suggestion menu", async () => {
    vi.useFakeTimers();
    const { view } = setup("Ini bertujaun.");
    await flush();
    expect(openSpellMenu(view, 6)).toBe(true);
    await vi.advanceTimersByTimeAsync(0);
    const menu = document.querySelector(".nf-spell-menu");
    expect(menu).not.toBeNull();
    const suggestion = [...document.querySelectorAll<HTMLButtonElement>(".nf-spell-menu-suggestion")].find(
      (button) => button.textContent === "bertujuan"
    );
    suggestion?.click();
    expect(view.state.doc.toString()).toBe("Ini bertujuan.");
    expect(document.querySelector(".nf-spell-menu")).toBeNull();
  });

  it("adds to the dictionary and ignores from the menu", async () => {
    vi.useFakeTimers();
    const { view, onAddWord } = setup("bertujaun tidk bertujaun");
    await flush();
    openSpellMenu(view, 2);
    await vi.advanceTimersByTimeAsync(0);
    [...document.querySelectorAll<HTMLButtonElement>(".nf-spell-menu-action")].find((b) => b.textContent === "ignore")?.click();
    expect(misspelledRanges(view)).toEqual([{ from: 10, to: 14 }]);
    openSpellMenu(view, 11);
    await vi.advanceTimersByTimeAsync(0);
    [...document.querySelectorAll<HTMLButtonElement>(".nf-spell-menu-action")].find((b) => b.textContent === "add")?.click();
    expect(onAddWord).toHaveBeenCalledWith("tidk");
  });

  it("does nothing on words that are spelled correctly", async () => {
    vi.useFakeTimers();
    const { view } = setup("kata benar");
    await flush();
    expect(openSpellMenu(view, 2)).toBe(false);
  });
});
