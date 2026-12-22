// Naskah FSTI: CodeMirror spell checking. Misspelled words get a wavy red
// underline a moment after typing pauses; right-click one for suggestions,
// "add to dictionary", or "ignore". The word under the cursor is left alone
// while it is being typed.

import { StateEffect, StateField, type Extension, type Range } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  ViewPlugin,
  showTooltip,
  type DecorationSet,
  type Tooltip,
  type ViewUpdate
} from "@codemirror/view";
import type { SpellService } from "./service";
import { spellTokens, type SpellMode, type WordToken } from "./tokenize";

export const SPELL_CHECK_DELAY_MS = 400;

export type SpellcheckLabels = {
  loading: string;
  noSuggestions: string;
  addToDictionary: string;
  ignore: string;
  menu: string;
};

export type SpellcheckOptions = {
  mode: SpellMode;
  service: SpellService;
  personalWords: readonly string[];
  onAddWord: (word: string) => void;
  labels: SpellcheckLabels;
};

const misspelledMark = Decoration.mark({ class: "nf-misspelled" });

const setMisspelled = StateEffect.define<DecorationSet>();

const misspelledField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value, transaction) {
    let next = value.map(transaction.changes);
    for (const effect of transaction.effects) {
      if (effect.is(setMisspelled)) next = effect.value;
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field)
});

type MenuState = { from: number; to: number; word: string } | null;

const openMenu = StateEffect.define<MenuState>();

function wordAt(view: EditorView, pos: number): { from: number; to: number } | null {
  let found: { from: number; to: number } | null = null;
  view.state.field(misspelledField).between(pos, pos, (from, to) => {
    found = { from, to };
    return false;
  });
  return found;
}

function normalizedWord(word: string) {
  return word.toLocaleLowerCase();
}

export function spellcheckExtension(options: SpellcheckOptions): Extension {
  const personal = new Set(options.personalWords.map(normalizedWord));
  const ignored = new Set<string>();

  const buildMenu = (menu: NonNullable<MenuState>): Tooltip => ({
    pos: menu.from,
    above: false,
    create(view) {
      const dom = document.createElement("div");
      dom.className = "nf-spell-menu";
      dom.setAttribute("role", "menu");
      dom.setAttribute("aria-label", options.labels.menu);
      const list = document.createElement("div");
      list.className = "nf-spell-menu-suggestions";
      list.textContent = options.labels.loading;
      dom.append(list);

      const close = () => view.dispatch({ effects: openMenu.of(null) });
      const item = (label: string, className: string, onPick: () => void) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = className;
        button.setAttribute("role", "menuitem");
        button.textContent = label;
        button.addEventListener("mousedown", (event) => event.preventDefault());
        button.addEventListener("click", onPick);
        return button;
      };
      const separator = document.createElement("hr");
      dom.append(
        separator,
        item(options.labels.addToDictionary, "nf-spell-menu-action", () => {
          personal.add(normalizedWord(menu.word));
          options.onAddWord(menu.word);
          close();
        }),
        item(options.labels.ignore, "nf-spell-menu-action", () => {
          ignored.add(normalizedWord(menu.word));
          view.dispatch({
            effects: [
              openMenu.of(null),
              setMisspelled.of(
                view.state.field(misspelledField).update({
                  filter: (from, to) => normalizedWord(view.state.sliceDoc(from, to)) !== normalizedWord(menu.word)
                })
              )
            ]
          });
        })
      );

      void options.service.suggest(menu.word).then(
        (suggestions) => {
          list.textContent = "";
          if (suggestions.length === 0) {
            list.textContent = options.labels.noSuggestions;
            return;
          }
          for (const suggestion of suggestions) {
            list.append(
              item(suggestion, "nf-spell-menu-suggestion", () => {
                // Same path as typing, so suggestion mode and collaboration see it.
                view.dispatch({
                  changes: { from: menu.from, to: menu.to, insert: suggestion },
                  selection: { anchor: menu.from + suggestion.length },
                  userEvent: "input.spellcheck",
                  effects: openMenu.of(null)
                });
                view.focus();
              })
            );
          }
          (list.firstElementChild as HTMLElement | null)?.focus();
        },
        () => {
          list.textContent = options.labels.noSuggestions;
        }
      );

      const onKey = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          close();
          view.focus();
        }
      };
      dom.addEventListener("keydown", onKey);
      return { dom };
    }
  });

  const menuField = StateField.define<MenuState>({
    create: () => null,
    update(value, transaction) {
      for (const effect of transaction.effects) {
        if (effect.is(openMenu)) return effect.value;
      }
      if (value && (transaction.docChanged || transaction.selection)) return null;
      return value;
    },
    provide: (field) =>
      showTooltip.compute([field], (state) => {
        const menu = state.field(field);
        return menu ? buildMenu(menu) : null;
      })
  });

  const checker = ViewPlugin.fromClass(
    class {
      timer: ReturnType<typeof setTimeout> | null = null;
      skipped: WordToken | null = null;
      destroyed = false;

      constructor(readonly view: EditorView) {
        this.schedule(0);
      }

      update(update: ViewUpdate) {
        if (update.docChanged) {
          this.schedule(SPELL_CHECK_DELAY_MS);
          return;
        }
        // The cursor left the word it was typing: check it now.
        if (update.selectionSet && this.skipped) {
          const head = update.state.selection.main.head;
          const touching = head >= this.skipped.from && head <= this.skipped.to;
          if (!touching) this.schedule(0);
        }
      }

      schedule(delay: number) {
        if (this.timer) clearTimeout(this.timer);
        this.timer = setTimeout(() => void this.run(), delay);
      }

      async run() {
        this.timer = null;
        const doc = this.view.state.doc;
        const tokens = spellTokens(doc.toString(), options.mode).filter((token) => {
          const key = normalizedWord(token.word);
          return !personal.has(key) && !ignored.has(key);
        });
        let wrong: Set<string>;
        try {
          wrong = await options.service.check(tokens.map((token) => token.word));
        } catch {
          return;
        }
        if (this.destroyed || this.view.state.doc !== doc) return;
        const head = this.view.state.selection.main.head;
        const hasFocus = this.view.hasFocus;
        this.skipped = null;
        const marks: Range<Decoration>[] = [];
        for (const token of tokens) {
          if (!wrong.has(token.word)) continue;
          if (hasFocus && head >= token.from && head <= token.to) {
            this.skipped = token;
            continue;
          }
          marks.push(misspelledMark.range(token.from, token.to));
        }
        this.view.dispatch({ effects: setMisspelled.of(Decoration.set(marks)) });
      }

      destroy() {
        this.destroyed = true;
        if (this.timer) clearTimeout(this.timer);
      }
    }
  );

  const contextMenu = EditorView.domEventHandlers({
    contextmenu(event, view) {
      const pos = view.posAtCoords({ x: event.clientX, y: event.clientY });
      if (pos === null || !openSpellMenu(view, pos)) return false;
      event.preventDefault();
      return true;
    }
  });

  return [misspelledField, menuField, checker, contextMenu];
}

/** Opens the suggestion menu for the misspelled word at `pos`, if any. */
export function openSpellMenu(view: EditorView, pos: number): boolean {
  const range = wordAt(view, pos);
  if (!range) return false;
  view.dispatch({ effects: openMenu.of({ ...range, word: view.state.sliceDoc(range.from, range.to) }) });
  return true;
}

/** Test hook: the current misspelled ranges. */
export function misspelledRanges(view: EditorView): Array<{ from: number; to: number }> {
  const ranges: Array<{ from: number; to: number }> = [];
  view.state.field(misspelledField, false)?.between(0, view.state.doc.length, (from, to) => {
    ranges.push({ from, to });
  });
  return ranges;
}
