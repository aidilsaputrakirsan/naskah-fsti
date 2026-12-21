// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LatexCompileHints, LATEX_AI_HELP_TOPIC } from "@/features/latexHints";
import { MAX_LATEX_HINTS, detectLatexHints, type LatexHintId } from "@/features/latexHints/hints";
import { translate } from "@/lib/i18n";
import type { CompileDiagnostic } from "@/lib/typst";

const t = (key: string, values?: Record<string, string | number>) => translate("id", key, values);

function diagnostic(message: string): CompileDiagnostic {
  return { severity: "error", message, raw: message };
}

describe("detectLatexHints", () => {
  it("maps a desktop font to a TeX Live file-name substitute", () => {
    const [hint] = detectLatexHints(
      [diagnostic('Package fontspec Error: The font "Times New Roman" cannot be found.')],
      []
    );
    expect(hint?.id).toBe("fontNotFound");
    expect(hint?.values).toEqual({ font: "Times New Roman", substitute: "TeX Gyre Termes" });
    expect(hint?.snippet).toContain("\\setmainfont{texgyretermes}[");
    expect(hint?.snippet).toContain("UprightFont    = *-regular,");
    expect(hint?.snippet).toContain("Extension      = .otf,");
  });

  it("uses the title-case file names verified for Noto Serif", () => {
    const [hint] = detectLatexHints(
      [diagnostic('Package fontspec Error: The font "Noto Serif" cannot be\nfound.')],
      []
    );
    expect(hint?.snippet).toBe(
      [
        "\\setmainfont{NotoSerif}[",
        "  Extension      = .ttf,",
        "  UprightFont    = *-Regular,",
        "  BoldFont       = *-Bold,",
        "  ItalicFont     = *-Italic,",
        "  BoldItalicFont = *-BoldItalic",
        "]"
      ].join("\n")
    );
  });

  it("asks to upload unknown fonts into the project fonts folder", () => {
    const [hint] = detectLatexHints(
      [diagnostic('Package fontspec Error: The font "Bookman Old Style" cannot be found.')],
      []
    );
    expect(hint?.id).toBe("fontUpload");
    expect(hint?.values.base).toBe("BookmanOldStyle");
    expect(hint?.snippet).toContain("Path           = fonts/,");
  });

  it.each<[string, LatexHintId]>([
    ["Package babel Error: The option bidi=basic is only valid with LuaTeX.", "luatexOnly"],
    ["Undefined control sequence. l.5 \\directlua", "luatexOnly"],
    ["Package minted Error: You must invoke LaTeX with the -shell-escape flag.", "shellEscape"],
    ["LaTeX Error: File `ieeeconf-itk.cls' not found.", "missingPackage"],
    ["LaTeX Error: File `gambar/logo.png' not found.", "missingFile"],
    ["Unable to load picture or PDF file 'logo.jpg'.", "missingFile"]
  ])("recognizes %s", (message, id) => {
    expect(detectLatexHints([diagnostic(message)], []).map((hint) => hint.id)).toContain(id);
  });

  it("reads plain compile errors, removes duplicates and caps the list", () => {
    const font = 'Package fontspec Error: The font "Arial" cannot be found.';
    expect(detectLatexHints([diagnostic(font)], [font])).toHaveLength(1);
    const many = ["A", "B", "C", "D", "E"].map((name) =>
      diagnostic(`Package fontspec Error: The font "${name}" cannot be found.`)
    );
    expect(detectLatexHints(many, [])).toHaveLength(MAX_LATEX_HINTS);
  });

  it("stays silent for errors it does not understand", () => {
    expect(detectLatexHints([diagnostic("Undefined control sequence. l.12 \\foo")], [])).toEqual([]);
  });

  it("has every hint text in each locale", () => {
    const ids: LatexHintId[] = [
      "fontNotFound",
      "fontUpload",
      "luatexOnly",
      "shellEscape",
      "missingPackage",
      "missingFile"
    ];
    for (const locale of ["id", "en", "zh-CN"] as const) {
      for (const id of ids) {
        for (const part of ["title", "body"]) {
          const key = `latexHints.${id}.${part}`;
          expect(translate(locale, key), `${locale} ${key}`).not.toBe(key);
        }
      }
    }
  });
});

describe("LatexCompileHints", () => {
  it("renders nothing when no hint matches", () => {
    const { container } = render(
      <LatexCompileHints diagnostics={[diagnostic("Something else")]} errors={[]} t={t} />
    );
    expect(container.innerHTML).toBe("");
  });

  it("shows the hint, the snippet and the guide link", () => {
    render(
      <LatexCompileHints
        diagnostics={[diagnostic('Package fontspec Error: The font "Calibri" cannot be found.')]}
        errors={[]}
        t={t}
      />
    );
    expect(screen.getByText('Font "Calibri" tidak tersedia di kompiler browser')).toBeTruthy();
    expect(screen.getByText(/\\setmainfont\{Carlito\}/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Salin kode" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Panduan lengkap/ }).getAttribute("href")).toBe(
      `/help?topic=${LATEX_AI_HELP_TOPIC}`
    );
  });
});
