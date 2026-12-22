// Naskah FSTI: Visual mode for LaTeX (Beta). The document stays plain LaTeX;
// this extension only changes how it is drawn. Markup the Visual mode knows
// is hidden or rendered (headings, bold, math, citations, list bullets, the
// preamble) and comes back as code as soon as the cursor touches it. Because
// the text never changes, collaboration, suggestions, comments and undo work
// exactly as in the Code mode.

import {
  EditorSelection,
  StateEffect,
  StateField,
  type EditorState,
  type Extension,
  type Range
} from "@codemirror/state";
import { Decoration, EditorView, WidgetType, type DecorationSet } from "@codemirror/view";
import { katexReady, loadKatex, renderTex } from "./math";
import { scanLatex, type Construct, type ScanResult } from "./scan";

export type VisualLabels = {
  preamble: (lines: number) => string;
  showPreamble: string;
  hidePreamble: string;
};

export type VisualOptions = {
  labels: VisualLabels;
  /** Macros defined elsewhere in the project (the main file's preamble). */
  projectMacros?: () => Record<string, string>;
};

/** Documents above this size stay in Code view to keep typing fast. */
export const VISUAL_MAX_LENGTH = 1_500_000;

const setPreambleOpen = StateEffect.define<boolean>();

const scanField = StateField.define<ScanResult>({
  create: (state) => scanLatex(state.doc.length > VISUAL_MAX_LENGTH ? "" : state.doc.toString()),
  update: (value, transaction) =>
    transaction.docChanged
      ? scanLatex(transaction.state.doc.length > VISUAL_MAX_LENGTH ? "" : transaction.state.doc.toString())
      : value
});

const preambleOpenField = StateField.define<boolean>({
  create: () => false,
  update(value, transaction) {
    for (const effect of transaction.effects) if (effect.is(setPreambleOpen)) value = effect.value;
    return value;
  }
});

/** Places the cursor `offset` characters after the start of the widget's range. */
function moveIntoWidget(view: EditorView, dom: HTMLElement, offset: number) {
  const start = view.posAtDOM(dom);
  const anchor = Math.min(view.state.doc.length, start + offset);
  view.dispatch({ selection: EditorSelection.cursor(anchor), scrollIntoView: false });
  view.focus();
}

class MathWidget extends WidgetType {
  constructor(
    readonly tex: string,
    readonly display: boolean,
    readonly macros: Record<string, string>,
    readonly macroKey: string,
    /** Cursor offset from the widget's start when clicked; null for previews. */
    readonly editOffset: number | null
  ) {
    super();
  }

  eq(other: MathWidget) {
    return (
      other.tex === this.tex &&
      other.display === this.display &&
      other.macroKey === this.macroKey &&
      other.editOffset === this.editOffset
    );
  }

  toDOM(view: EditorView) {
    const element = document.createElement(this.display ? "div" : "span");
    element.className = this.display ? "nf-v-math nf-v-math-display" : "nf-v-math nf-v-math-inline";
    if (this.editOffset === null) element.classList.add("nf-v-math-preview");
    const draw = () => {
      element.innerHTML = renderTex(this.tex, this.display, this.macros, this.macroKey);
      element.classList.remove("is-loading");
    };
    if (katexReady()) {
      draw();
    } else {
      element.textContent = this.tex;
      element.classList.add("is-loading");
      void loadKatex().then(() => {
        if (!element.isConnected) return;
        draw();
        view.requestMeasure();
      });
    }
    const offset = this.editOffset;
    if (offset !== null) {
      element.addEventListener("mousedown", (event) => {
        event.preventDefault();
        moveIntoWidget(view, element, offset);
      });
    }
    return element;
  }

  ignoreEvent() {
    return true;
  }
}

class ChipWidget extends WidgetType {
  constructor(
    readonly kind: "cite" | "ref" | "label",
    readonly text: string,
    readonly editOffset: number
  ) {
    super();
  }

  eq(other: ChipWidget) {
    return other.kind === this.kind && other.text === this.text && other.editOffset === this.editOffset;
  }

  toDOM(view: EditorView) {
    const element = document.createElement("span");
    element.className = `nf-v-chip nf-v-chip-${this.kind}`;
    element.textContent = this.kind === "cite" ? `[${this.text}]` : this.kind === "ref" ? `→ ${this.text}` : this.text;
    element.title = this.text;
    element.addEventListener("mousedown", (event) => {
      event.preventDefault();
      moveIntoWidget(view, element, this.editOffset);
    });
    return element;
  }

  ignoreEvent() {
    return true;
  }
}

class MarkerWidget extends WidgetType {
  constructor(readonly marker: string) {
    super();
  }

  eq(other: MarkerWidget) {
    return other.marker === this.marker;
  }

  toDOM() {
    const element = document.createElement("span");
    element.className = "nf-v-bullet";
    element.textContent = this.marker;
    return element;
  }
}

class SpaceWidget extends WidgetType {
  eq() {
    return true;
  }

  toDOM() {
    const element = document.createElement("span");
    element.className = "nf-v-nbsp";
    element.textContent = "\u00a0";
    return element;
  }
}

const nbsp = Decoration.replace({ widget: new SpaceWidget() });

class PreambleWidget extends WidgetType {
  constructor(
    readonly open: boolean,
    readonly text: string,
    readonly action: string
  ) {
    super();
  }

  eq(other: PreambleWidget) {
    return other.open === this.open && other.text === this.text && other.action === this.action;
  }

  toDOM(view: EditorView) {
    const element = document.createElement("div");
    element.className = `nf-v-preamble${this.open ? " is-open" : ""}`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "nf-v-preamble-button";
    button.setAttribute("aria-expanded", String(this.open));
    const label = document.createElement("span");
    label.textContent = this.text;
    const action = document.createElement("span");
    action.className = "nf-v-preamble-action";
    action.textContent = this.action;
    button.append(label, action);
    button.addEventListener("mousedown", (event) => {
      event.preventDefault();
      view.dispatch({ effects: setPreambleOpen.of(!this.open) });
    });
    element.append(button);
    return element;
  }

  ignoreEvent() {
    return true;
  }
}

const hide = Decoration.replace({});
const STYLE_CLASS: Record<string, string> = {
  bold: "nf-v-bold",
  italic: "nf-v-italic",
  underline: "nf-v-underline",
  mono: "nf-v-mono",
  smallcaps: "nf-v-smallcaps"
};

function wholeLines(state: EditorState, from: number, to: number) {
  const first = state.doc.lineAt(from);
  const last = state.doc.lineAt(to);
  const before = state.sliceDoc(first.from, from);
  const after = state.sliceDoc(to, last.to);
  return !before.trim() && !after.trim() ? { from: first.from, to: last.to } : null;
}

function buildDecorations(state: EditorState, options: VisualOptions): DecorationSet {
  const scan = state.field(scanField);
  const preambleOpen = state.field(preambleOpenField);
  const ranges: Array<Range<Decoration>> = [];
  const selection = state.selection.ranges;
  const touches = (from: number, to: number) => selection.some((range) => range.from <= to && range.to >= from);
  const macros = { ...(options.projectMacros?.() ?? {}), ...scan.macros };
  const macroKey = JSON.stringify(macros);
  const { labels } = options;

  const preamble = scan.preamble;
  if (preamble) {
    const cursorInside = selection.some((range) => range.head > preamble.from && range.head < preamble.to);
    if (!preambleOpen && !cursorInside) {
      ranges.push(
        Decoration.replace({
          widget: new PreambleWidget(false, labels.preamble(preamble.lines), labels.showPreamble),
          block: true
        }).range(preamble.from, preamble.to)
      );
    } else {
      ranges.push(
        Decoration.widget({
          widget: new PreambleWidget(true, labels.preamble(preamble.lines), labels.hidePreamble),
          block: true,
          side: -1
        }).range(0)
      );
    }
  }

  const add = (decoration: Decoration, from: number, to = from) => {
    if (from < to || (from === to && decoration.spec.widget)) ranges.push(decoration.range(from, to));
  };

  for (const construct of scan.constructs as Construct[]) {
    // The preamble stays code: folded or opened, it is never restyled.
    if (preamble && construct.from <= preamble.to) continue;
    const touched = touches(construct.from, construct.to);
    switch (construct.kind) {
      case "heading": {
        const line = state.doc.lineAt(construct.from);
        ranges.push(Decoration.line({ class: `nf-v-heading nf-v-h${construct.level}` }).range(line.from));
        if (!touched) {
          add(hide, construct.from, construct.contentFrom);
          add(hide, construct.contentTo, construct.to);
        }
        break;
      }
      case "inline":
        add(Decoration.mark({ class: STYLE_CLASS[construct.style] }), construct.contentFrom, construct.contentTo);
        if (!touched) {
          add(hide, construct.from, construct.contentFrom);
          add(hide, construct.contentTo, construct.to);
        }
        break;
      case "link":
        add(Decoration.mark({ class: "nf-v-link" }), construct.contentFrom, construct.contentTo);
        if (!touched) {
          add(hide, construct.from, construct.contentFrom);
          add(hide, construct.contentTo, construct.to);
        }
        break;
      case "math": {
        if (!construct.tex.trim()) break;
        const block = construct.display ? wholeLines(state, construct.from, construct.to) : null;
        if (!touched) {
          const from = block?.from ?? construct.from;
          const to = block?.to ?? construct.to;
          const widget = new MathWidget(
            construct.tex,
            construct.display,
            macros,
            macroKey,
            construct.from - from + construct.editOffset
          );
          ranges.push(Decoration.replace({ widget, block: !!block }).range(from, to));
        } else if (construct.display) {
          // While editing display math, a live preview sits under it.
          const lineEnd = state.doc.lineAt(construct.to).to;
          ranges.push(
            Decoration.widget({
              widget: new MathWidget(construct.tex, true, macros, macroKey, null),
              block: true,
              side: 1
            }).range(lineEnd)
          );
        }
        break;
      }
      case "cite":
      case "ref":
      case "label":
        if (!touched && construct.text) {
          ranges.push(
            Decoration.replace({
              widget: new ChipWidget(construct.kind, construct.text, construct.editOffset)
            }).range(construct.from, construct.to)
          );
        }
        break;
      case "item":
        if (construct.termFrom !== undefined && construct.termTo !== undefined) {
          add(Decoration.mark({ class: "nf-v-bold" }), construct.termFrom, construct.termTo);
          if (!touched) {
            add(hide, construct.from, construct.termFrom);
            add(hide, construct.termTo, construct.to);
          }
        } else if (!touched) {
          ranges.push(
            Decoration.replace({ widget: new MarkerWidget(construct.marker) }).range(construct.from, construct.to)
          );
        }
        break;
      case "nbsp":
        if (!touched) ranges.push(nbsp.range(construct.from, construct.to));
        break;
      case "envLine": {
        const line = state.doc.lineAt(construct.from);
        ranges.push(Decoration.line({ class: "nf-v-env" }).range(line.from));
        break;
      }
    }
  }
  return Decoration.set(ranges, true);
}

export function latexVisual(options: VisualOptions): Extension {
  const decorations = StateField.define<DecorationSet>({
    create: (state) => buildDecorations(state, options),
    update(value, transaction) {
      if (
        transaction.docChanged ||
        transaction.selection ||
        transaction.effects.some((effect) => effect.is(setPreambleOpen))
      ) {
        return buildDecorations(transaction.state, options);
      }
      return value;
    },
    provide: (field) => EditorView.decorations.from(field)
  });
  // Start loading KaTeX right away so the first math renders quickly.
  void loadKatex();
  return [
    scanField,
    preambleOpenField,
    decorations,
    EditorView.lineWrapping,
    EditorView.editorAttributes.of({ class: "nf-visual" })
  ];
}
