import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  decodeSynctex,
  parseSynctex,
  projectPathFromSynctex,
  sourceToSynctex,
  synctexToSource,
  type SynctexDocument
} from "./synctex";

// Fixtures were produced by the BusyTeX runtime Naskah FSTI serves (1.2.3,
// TeX Live 2026) for this three-file project:
//   main.tex      1 \documentclass{article}  2 \begin{document}
//                 3 \section{Pendahuluan}    4 Baris pertama paragraf pendahuluan.
//                 6 Paragraf kedua di halaman pertama.
//                 7 \input{bab1}             8 \input{bab/bab2}
//   bab1.tex      1 \section{Metode}  2 Kalimat metode pertama.  4 Kalimat metode kedua.
//   bab/bab2.tex  1 \newpage  2 \section{Hasil}  3 Hasil ada di halaman kedua.  5 Penutup hasil.
const fixture = (name: string) => new Uint8Array(readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url)));

async function load(name: string): Promise<SynctexDocument> {
  return parseSynctex(await decodeSynctex(fixture(name)), "main.tex");
}

describe("projectPathFromSynctex", () => {
  it("maps BusyTeX project paths and relative paths, and drops TeX Live files", () => {
    expect(projectPathFromSynctex("/home/web_user/project_dir/./main.tex", "main.tex")).toBe("main.tex");
    expect(projectPathFromSynctex("/home/web_user/project_dir/./bab/bab2.tex", "main.tex")).toBe("bab/bab2.tex");
    expect(projectPathFromSynctex("./bab1.tex", "laporan/main.tex")).toBe("laporan/bab1.tex");
    expect(projectPathFromSynctex("../gambar/a.tex", "laporan/main.tex")).toBe("gambar/a.tex");
    expect(projectPathFromSynctex("/texlive/texmf-dist/tex/latex/base/article.cls", "main.tex")).toBeNull();
    expect(projectPathFromSynctex("../../luar.tex", "main.tex")).toBeNull();
  });
});

describe("decodeSynctex", () => {
  it("passes plain text through", async () => {
    expect(await decodeSynctex(new TextEncoder().encode("SyncTeX Version:1\n"))).toBe("SyncTeX Version:1\n");
  });
});

describe.each(["pdftex.synctex.gz", "xetex.synctex.gz"])("real SyncTeX from %s", (name) => {
  it("lists project inputs and both pages", async () => {
    const document = await load(name);
    expect([...document.inputs.values()]).toEqual(
      expect.arrayContaining(["main.tex", "bab1.tex", "bab/bab2.tex"])
    );
    expect([...document.inputs.values()].some((path) => path.endsWith(".cls"))).toBe(false);
    expect(document.pages).toHaveLength(2);
  });

  it("finds where a source line is typeset", async () => {
    const document = await load(name);
    const heading = sourceToSynctex(document, { path: "main.tex", line: 3 });
    expect(heading?.pageOffset).toBe(0);
    // Letter paper with article margins: text starts about 133 bp from the left.
    expect(heading?.x).toBeGreaterThan(120);
    expect(heading?.x).toBeLessThan(145);
    expect(sourceToSynctex(document, { path: "bab1.tex", line: 2 })?.pageOffset).toBe(0);
    expect(sourceToSynctex(document, { path: "bab/bab2.tex", line: 3 })?.pageOffset).toBe(1);
    expect(sourceToSynctex(document, { path: "tidak-ada.tex", line: 1 })).toBeNull();
  });

  it("uses the nearest typeset line for blank or command-only lines", async () => {
    const document = await load(name);
    // Line 5 of main.tex is blank; the next typeset line is 6 on page one.
    expect(sourceToSynctex(document, { path: "main.tex", line: 5 })?.pageOffset).toBe(0);
  });

  it("maps a click in the PDF back to its source line", async () => {
    const document = await load(name);
    for (const [path, line] of [
      ["main.tex", 3],
      ["main.tex", 4],
      ["main.tex", 6],
      ["bab1.tex", 2],
      ["bab/bab2.tex", 5]
    ] as const) {
      const point = sourceToSynctex(document, { path, line });
      expect(point, `${path}:${line}`).not.toBeNull();
      // Click on the line, a little to the right of where it starts.
      const hit = synctexToSource(document, {
        pageOffset: point!.pageOffset,
        x: point!.x + 20,
        y: point!.y + 0.5
      });
      expect(hit, `${path}:${line}`).toEqual({ path, line });
    }
  });

  it("maps a click in the margin to the nearest line", async () => {
    const document = await load(name);
    const point = sourceToSynctex(document, { path: "bab1.tex", line: 2 })!;
    expect(synctexToSource(document, { pageOffset: 0, x: 20, y: point.y + 0.5 })).toEqual({
      path: "bab1.tex",
      line: 2
    });
  });

  it("returns nothing for pages that do not exist", async () => {
    const document = await load(name);
    expect(synctexToSource(document, { pageOffset: 7, x: 100, y: 100 })).toBeNull();
  });
});

describe("pdfTeX and XeTeX agree on positions", () => {
  it("applies the XeTeX 1 inch offset", async () => {
    const pdftex = sourceToSynctex(await load("pdftex.synctex.gz"), { path: "bab1.tex", line: 2 });
    const xetex = sourceToSynctex(await load("xetex.synctex.gz"), { path: "bab1.tex", line: 2 });
    expect(Math.abs((pdftex?.x ?? 0) - (xetex?.x ?? 999))).toBeLessThan(2);
    expect(Math.abs((pdftex?.y ?? 0) - (xetex?.y ?? 999))).toBeLessThan(4);
  });
});
