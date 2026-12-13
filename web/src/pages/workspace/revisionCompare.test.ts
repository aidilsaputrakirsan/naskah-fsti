import { describe, expect, it } from "vitest";
import {
  compareRevisionFiles,
  diffRevisionText,
  planRevisionRestore
} from "@/pages/workspace/revisionCompare";

const sources = {
  revisionDocs: { "main.typ": "a\nb\nc\n", "bab1.typ": "sama\n", "hapus.typ": "lama\n" },
  revisionAssets: { "logo.png": "QUJD" },
  revisionAssetMeta: { "logo.png": { contentType: "image/png" } },
  liveDocs: { "main.typ": "a\nB\nc\n", "bab1.typ": "sama\n", "baru.typ": "baru\n" },
  liveAssets: { "logo.png": "WFla" }
};

describe("diffRevisionText", () => {
  it("marks removed and added lines with numbers on both sides", () => {
    const diff = diffRevisionText("a\nb\nc\n", "a\nB\nc\nd\n");
    expect(diff.added).toBe(2);
    expect(diff.removed).toBe(1);
    expect(diff.rows).toEqual([
      { kind: "context", text: "a", oldLine: 1, newLine: 1 },
      { kind: "remove", text: "b", oldLine: 2, newLine: null },
      { kind: "add", text: "B", oldLine: null, newLine: 2 },
      { kind: "context", text: "c", oldLine: 3, newLine: 3 },
      { kind: "add", text: "d", oldLine: null, newLine: 4 }
    ]);
  });

  it("collapses long unchanged stretches", () => {
    const lines = Array.from({ length: 20 }, (_, index) => `baris ${index + 1}`);
    const before = lines.join("\n");
    const after = [...lines.slice(0, 10), "baru", ...lines.slice(10)].join("\n");
    const diff = diffRevisionText(before, after);
    expect(diff.rows[0]).toEqual({ kind: "skip", count: 7 });
    expect(diff.rows.at(-1)).toEqual({ kind: "skip", count: 7 });
    expect(diff.rows.filter((row) => row.kind === "add")).toHaveLength(1);
  });

  it("reports no changes for identical text", () => {
    const diff = diffRevisionText("x\ny", "x\ny");
    expect(diff.added + diff.removed).toBe(0);
    expect(diff.rows).toEqual([{ kind: "skip", count: 2 }]);
  });
});

describe("compareRevisionFiles", () => {
  it("classifies every path", () => {
    expect(compareRevisionFiles(sources)).toEqual([
      { path: "bab1.typ", status: "unchanged", binary: false },
      { path: "baru.typ", status: "added", binary: false },
      { path: "hapus.typ", status: "removed", binary: false },
      { path: "logo.png", status: "modified", binary: true },
      { path: "main.typ", status: "modified", binary: false }
    ]);
  });
});

describe("planRevisionRestore", () => {
  it("restores changed and deleted files but keeps newer files", () => {
    const plan = planRevisionRestore(sources);
    expect(plan.documents).toEqual([
      { path: "hapus.typ", content: "lama\n" },
      { path: "main.typ", content: "a\nb\nc\n" }
    ]);
    expect(plan.assets).toEqual([
      { path: "logo.png", contentBase64: "QUJD", contentType: "image/png" }
    ]);
    expect(plan.keptNewerPaths).toEqual(["baru.typ"]);
  });

  it("restores a single file only", () => {
    const plan = planRevisionRestore(sources, "main.typ");
    expect(plan.documents).toEqual([{ path: "main.typ", content: "a\nb\nc\n" }]);
    expect(plan.assets).toEqual([]);
    expect(plan.keptNewerPaths).toEqual([]);
  });
});
