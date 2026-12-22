// @vitest-environment jsdom

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useLatexSync } from "./useLatexSync";

const fixture = new Uint8Array(
  // jsdom gives import.meta.url a non-file scheme, so resolve from the web root.
  readFileSync(resolve(process.cwd(), "src/features/latexSync/__fixtures__/pdftex.synctex.gz"))
);

describe("useLatexSync", () => {
  it("is unavailable without SyncTeX data", async () => {
    const { result } = renderHook(() => useLatexSync(null, "main.tex"));
    expect(result.current.available).toBe(false);
    expect(await result.current.pdfToSource({ pageOffset: 0, x: 100, y: 100 })).toBeNull();
    expect(await result.current.sourceToPdf({ path: "main.tex", line: 3 })).toBeNull();
  });

  it("round-trips between a source line and the PDF", async () => {
    const { result } = renderHook(() => useLatexSync(fixture, "main.tex"));
    expect(result.current.available).toBe(true);
    const target = await result.current.sourceToPdf({ path: "bab1.tex", line: 2 });
    expect(target).not.toBeNull();
    const back = await result.current.pdfToSource({
      pageOffset: target!.pageOffset,
      x: target!.x + 20,
      y: target!.y + 0.5
    });
    expect(back).toEqual({ path: "bab1.tex", line: 2 });
  });

  it("returns null instead of throwing on corrupt data", async () => {
    const { result } = renderHook(() => useLatexSync(new Uint8Array([0x1f, 0x8b, 1, 2, 3]), "main.tex"));
    expect(await result.current.sourceToPdf({ path: "main.tex", line: 3 })).toBeNull();
  });
});
