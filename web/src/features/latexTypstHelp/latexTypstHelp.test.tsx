// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { InputHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";
import { LatexTypstHelpPanel, LATEX_TYPST_HELP_PANEL_ID, latexTypstHelpWorkspacePanel } from "@/features/latexTypstHelp";
import {
  LATEX_TYPST_CATEGORIES,
  LATEX_TYPST_EQUIVALENTS,
  filterLatexTypstEquivalents
} from "@/features/latexTypstHelp/equivalents";
import { translate } from "@/lib/i18n";

vi.mock("@/components/ui", () => ({
  UiInput: (props: InputHTMLAttributes<HTMLInputElement>) => <input {...props} />
}));

const t = (key: string, values?: Record<string, string | number>) => translate("id", key, values);

describe("LaTeX → Typst equivalents", () => {
  it("has unique LaTeX entries and covers every category", () => {
    const latex = LATEX_TYPST_EQUIVALENTS.map((entry) => entry.latex);
    expect(new Set(latex).size).toBe(latex.length);
    for (const category of LATEX_TYPST_CATEGORIES) {
      expect(LATEX_TYPST_EQUIVALENTS.some((entry) => entry.category === category), category).toBe(true);
      expect(t(`latexHelp.category.${category}`)).not.toBe(`latexHelp.category.${category}`);
    }
  });

  it("keeps LaTeX backslashes in the raw snippets", () => {
    expect(LATEX_TYPST_EQUIVALENTS.some((entry) => entry.latex === "\\frac{a}{b}")).toBe(true);
    expect(LATEX_TYPST_EQUIVALENTS.some((entry) => entry.typst === "baris satu \\ baris dua")).toBe(true);
  });

  it("filters by LaTeX command, Typst syntax, or localized note", () => {
    expect(filterLatexTypstEquivalents(LATEX_TYPST_EQUIVALENTS, "\\frac", "id").map((e) => e.typst)).toEqual([
      "a/b  frac(a, b)"
    ]);
    expect(filterLatexTypstEquivalents(LATEX_TYPST_EQUIVALENTS, "outline", "id").length).toBeGreaterThan(0);
    expect(filterLatexTypstEquivalents(LATEX_TYPST_EQUIVALENTS, "daftar pustaka", "id")).toHaveLength(1);
    expect(filterLatexTypstEquivalents(LATEX_TYPST_EQUIVALENTS, "", "id")).toBe(LATEX_TYPST_EQUIVALENTS);
  });
});

describe("LatexTypstHelpPanel", () => {
  it("describes itself as an optional workspace panel", () => {
    expect(latexTypstHelpWorkspacePanel(true, t)).toMatchObject({
      panel: LATEX_TYPST_HELP_PANEL_ID,
      label: "LaTeX → Typst",
      active: true
    });
  });

  it("searches entries and copies a Typst snippet", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<LatexTypstHelpPanel width={320} locale="id" t={t} />);
    expect(screen.getByRole("heading", { name: "Bantuan LaTeX → Typst" })).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "Tabel padanan" }));
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "\\sqrt" } });
    expect(screen.getByText("Akar")).toBeTruthy();
    expect(screen.queryByText("Pecahan")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Salin potongan Typst" }));
    expect(writeText).toHaveBeenCalledWith("sqrt(x)  root(3, x)");
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "zzz-tidak-ada" } });
    expect(screen.getByText("Tidak ada perintah yang cocok.")).toBeTruthy();
  });

  it("converts pasted LaTeX and inserts the result at the cursor", async () => {
    const onInsert = vi.fn();
    render(<LatexTypstHelpPanel width={320} locale="id" onInsert={onInsert} t={t} />);
    expect(screen.getByRole("tab", { name: "Konversi" }).getAttribute("aria-selected")).toBe("true");
    await waitFor(() => expect(screen.getByTestId("latex-converter-output").textContent).toBe("Hasil konversi muncul di sini."));
    fireEvent.change(screen.getByLabelText("LaTeX"), { target: { value: "\\frac{a}{b} + \\myop{c}" } });
    expect(screen.getByTestId("latex-converter-output").textContent).toBe("$ a/b + myop c $");
    expect(screen.getByText("Perintah \\myop belum dikenali dan dibiarkan apa adanya.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sisipkan di kursor" }));
    expect(onInsert).toHaveBeenCalledWith("$ a/b + myop c $");
    expect(screen.getByRole("button", { name: "Disisipkan" })).toBeTruthy();
  });

  it("explains why inserting is unavailable", async () => {
    render(
      <LatexTypstHelpPanel width={320} locale="id" insertUnavailableReason="Buka file .typ dulu." t={t} />
    );
    fireEvent.click(await screen.findByRole("button", { name: "Coba contoh" }));
    await waitFor(() => expect(screen.getByTestId("latex-converter-output").textContent).toContain("@lee2021"));
    expect((screen.getByRole("button", { name: "Sisipkan di kursor" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("Buka file .typ dulu.")).toBeTruthy();
  });
});
