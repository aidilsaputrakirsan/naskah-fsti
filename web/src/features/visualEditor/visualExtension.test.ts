// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { EditorSelection, EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";

vi.mock("./math", () => ({
  katexReady: () => true,
  loadKatex: () => Promise.resolve({}),
  renderTex: (tex: string) => `<span class="fake-katex">${tex.trim()}</span>`
}));

import { latexVisual } from "./visualExtension";

const labels = {
  preamble: (count: number) => `Preambul ${count}`,
  showPreamble: "Tampilkan",
  hidePreamble: "Sembunyikan"
};

let views: EditorView[] = [];
afterEach(() => {
  for (const view of views) view.destroy();
  views = [];
});

function open(doc: string, cursor = doc.length, projectMacros?: () => Record<string, string>) {
  const view = new EditorView({
    state: EditorState.create({
      doc,
      selection: { anchor: cursor },
      extensions: [latexVisual({ labels, projectMacros })]
    }),
    parent: document.body.appendChild(document.createElement("div"))
  });
  views.push(view);
  return view;
}

const shown = (view: EditorView) => view.contentDOM.textContent ?? "";

describe("latexVisual", () => {
  it("hides markup the cursor is not touching and shows it when it is", () => {
    const doc = "\\section{Pendahuluan}\nTeks \\textbf{tebal} di sini.\n";
    const view = open(doc, doc.length);
    expect(shown(view)).toContain("Pendahuluan");
    expect(shown(view)).not.toContain("\\section");
    expect(shown(view)).not.toContain("\\textbf");
    expect(view.contentDOM.querySelector(".nf-v-h2")).not.toBeNull();
    expect(view.contentDOM.querySelector(".nf-v-bold")?.textContent).toBe("tebal");

    view.dispatch({ selection: EditorSelection.cursor(doc.indexOf("tebal") + 2) });
    expect(shown(view)).toContain("\\textbf{tebal}");
    expect(shown(view)).not.toContain("\\section");
    // The document itself never changes.
    expect(view.state.doc.toString()).toBe(doc);
  });

  it("folds the preamble and opens it on request", () => {
    const doc = "\\documentclass{article}\n\\usepackage{amsmath}\n\\begin{document}\nIsi\n\\end{document}";
    const view = open(doc);
    expect(shown(view)).toContain("Preambul 3");
    expect(shown(view)).not.toContain("usepackage");
    const button = view.dom.querySelector<HTMLButtonElement>(".nf-v-preamble-button")!;
    button.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    expect(shown(view)).toContain("\\usepackage{amsmath}");
    expect(shown(view)).toContain("Sembunyikan");
  });

  it("renders math, citations and list markers", () => {
    const doc = "Nilai $x^2$ menurut \\cite{knuth}, lihat \\ref{fig:a}.\n\\begin{itemize}\n\\item satu\n\\end{itemize}\nAkhir";
    const view = open(doc);
    expect(view.contentDOM.querySelector(".fake-katex")?.textContent).toBe("x^2");
    expect(view.contentDOM.querySelector(".nf-v-chip-cite")?.textContent).toBe("[knuth]");
    expect(view.contentDOM.querySelector(".nf-v-chip-ref")?.textContent).toBe("→ fig:a");
    expect(view.contentDOM.querySelector(".nf-v-bullet")?.textContent).toBe("•");
    expect(view.contentDOM.querySelectorAll(".nf-v-env")).toHaveLength(2);
  });

  it("shows a live preview under display math being edited", () => {
    const doc = "\\begin{equation}\n  E = mc^2\n\\end{equation}\nTeks";
    const view = open(doc, doc.indexOf("mc"));
    expect(shown(view)).toContain("E = mc^2");
    expect(view.dom.querySelector(".nf-v-math-preview")?.textContent).toBe("E = mc^2");
    view.dispatch({ selection: EditorSelection.cursor(doc.length) });
    expect(view.dom.querySelector(".nf-v-math-preview")).toBeNull();
    expect(view.dom.querySelector(".nf-v-math-display")?.textContent).toBe("E = mc^2");
  });
});
