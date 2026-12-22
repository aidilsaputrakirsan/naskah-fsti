// @vitest-environment jsdom

import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EditorState, type Extension } from "@codemirror/state";
import { EditorView, runScopeHandlers } from "@codemirror/view";
import { history } from "@codemirror/commands";
import type { Translator } from "@/lib/i18n";
import { FormatToolbar, createFormatHandle, formatKeymap } from "./index";

const t = ((key: string, values?: Record<string, unknown>) =>
  values ? `${key} ${JSON.stringify(values)}` : key) as Translator;

let views: EditorView[] = [];
afterEach(() => {
  cleanup();
  for (const view of views) view.destroy();
  views = [];
});

async function setup({
  doc,
  cursor = doc.length,
  language = "latex" as const,
  readOnly = false,
  imagePaths = [] as string[],
  onComment
}: {
  doc: string;
  cursor?: number;
  language?: "latex" | "typst";
  readOnly?: boolean;
  imagePaths?: string[];
  onComment?: (line: number) => void;
}) {
  const handle = createFormatHandle();
  const extensions: Extension[] = [history(), handle.extension, formatKeymap(language)];
  if (readOnly) extensions.push(EditorState.readOnly.of(true));
  const editor = new EditorView({
    state: EditorState.create({ doc, selection: { anchor: cursor }, extensions }),
    parent: document.body.appendChild(document.createElement("div"))
  });
  views.push(editor);
  const ui = render(
    <FormatToolbar
      language={language}
      handle={handle}
      hasChapters={false}
      imagePaths={imagePaths}
      activePath="main.tex"
      entryPath="main.tex"
      onComment={onComment}
      t={t}
    />
  );
  // The handle reports the new view on a microtask.
  await act(async () => {
    await Promise.resolve();
  });
  return { editor, ui };
}

describe("FormatToolbar", () => {
  it("applies bold and keeps undo in step", async () => {
    const { editor, ui } = await setup({ doc: "kata", cursor: 0 });
    editor.dispatch({ selection: { anchor: 0, head: 4 } });
    expect((ui.getByRole("button", { name: "format.undo" }) as HTMLButtonElement).disabled).toBe(true);
    act(() => {
      fireEvent.click(ui.getByRole("button", { name: "format.bold" }));
    });
    expect(editor.state.doc.toString()).toBe("\\textbf{kata}");
    expect((ui.getByRole("button", { name: "format.undo" }) as HTMLButtonElement).disabled).toBe(false);
    act(() => {
      fireEvent.click(ui.getByRole("button", { name: "format.undo" }));
    });
    expect(editor.state.doc.toString()).toBe("kata");
  });

  it("follows the cursor line in the heading menu", async () => {
    const { editor, ui } = await setup({ doc: "\\section{A}\nteks", cursor: 3 });
    const select = ui.getByRole("combobox", { name: "format.heading" }) as HTMLSelectElement;
    expect(select.value).toBe("section");
    // No \chapter for article-like classes.
    expect(Array.from(select.options).map((option) => option.value)).not.toContain("chapter");
    act(() => {
      fireEvent.change(select, { target: { value: "subsection" } });
    });
    expect(editor.state.doc.toString()).toBe("\\subsection{A}\nteks");
    act(() => editor.dispatch({ selection: { anchor: editor.state.doc.length } }));
    expect(select.value).toBe("");
  });

  it("inserts a table from the size grid and a figure from the project images", async () => {
    const { editor, ui } = await setup({ doc: "", imagePaths: ["gambar/a.png"] });
    fireEvent.click(ui.getByRole("button", { name: "format.table" }));
    act(() => {
      fireEvent.click(ui.getByRole("button", { name: 'format.tableSize {"rows":3,"columns":2}' }));
    });
    expect(editor.state.doc.toString()).toContain("\\begin{tabular}{ll}");
    expect(ui.queryByRole("dialog", { name: "format.table" })).toBeNull();

    act(() => editor.dispatch({ selection: { anchor: editor.state.doc.length } }));
    fireEvent.click(ui.getByRole("button", { name: "format.figure" }));
    act(() => {
      fireEvent.click(ui.getByRole("button", { name: "gambar/a.png" }));
    });
    expect(editor.state.doc.toString()).toContain("\\includegraphics[width=0.8\\linewidth]{gambar/a.png}");
  });

  it("opens a comment on the cursor line", async () => {
    const onComment = vi.fn();
    const { ui } = await setup({ doc: "a\nb\nc", cursor: 3, onComment });
    fireEvent.click(ui.getByRole("button", { name: "format.comment" }));
    expect(onComment).toHaveBeenCalledWith(2);
  });

  it("disables editing buttons for read-only documents", async () => {
    const { editor, ui } = await setup({ doc: "x", readOnly: true });
    expect((ui.getByRole("button", { name: "format.bold" }) as HTMLButtonElement).disabled).toBe(true);
    expect((ui.getByRole("button", { name: "format.table" }) as HTMLButtonElement).disabled).toBe(true);
    expect((ui.getByRole("button", { name: "format.search" }) as HTMLButtonElement).disabled).toBe(false);
    expect(editor.state.doc.toString()).toBe("x");
  });

  it("binds Mod-b to bold in the editor", async () => {
    const { editor } = await setup({ doc: "x", cursor: 1, language: "typst" });
    // jsdom is not a Mac, so Mod is Ctrl.
    const event = new KeyboardEvent("keydown", { key: "b", ctrlKey: true, bubbles: true });
    expect(runScopeHandlers(editor, event, "editor")).toBe(true);
    expect(editor.state.doc.toString()).toBe("x**");
  });
});
