import { describe, expect, it } from "vitest";
import type { ProjectComment } from "@/lib/api/types";
import {
  commentLineMarkers,
  groupCommentThreads,
  locateCommentLine,
  placeCommentThreads
} from "@/features/comments/commentThreads";

function comment(partial: Partial<ProjectComment> & { id: string }): ProjectComment {
  return {
    body: "isi",
    created_at: "2026-12-13T10:00:00Z",
    can_delete: false,
    can_edit: false,
    can_resolve: false,
    ...partial
  } as ProjectComment;
}

describe("groupCommentThreads", () => {
  it("attaches replies to their root in time order", () => {
    const threads = groupCommentThreads([
      comment({ id: "r2", parent_id: "a", created_at: "2026-12-13T10:05:00Z" }),
      comment({ id: "a", document_path: "main.typ", line_number: 3 }),
      comment({ id: "r1", parent_id: "a", created_at: "2026-12-13T10:01:00Z" }),
      comment({ id: "orphan", parent_id: "gone" })
    ]);
    expect(threads).toHaveLength(1);
    expect(threads[0].replies.map((reply) => reply.id)).toEqual(["r1", "r2"]);
  });
});

describe("locateCommentLine", () => {
  const lines = ["= Judul", "", "Paragraf satu.", "Paragraf dua."];

  it("keeps the stored line while it still holds the quote", () => {
    expect(locateCommentLine(lines, 3, "Paragraf satu.")).toBe(3);
  });

  it("follows the quoted line when lines are inserted above", () => {
    expect(locateCommentLine(["baru", ...lines], 3, "Paragraf satu.")).toBe(4);
  });

  it("returns null when the quoted line no longer exists", () => {
    expect(locateCommentLine(lines, 3, "Kalimat yang dihapus")).toBeNull();
  });

  it("clamps when there is no quote", () => {
    expect(locateCommentLine(lines, 99, null)).toBe(4);
  });
});

describe("placeCommentThreads and markers", () => {
  it("places only the active document and counts open and resolved threads", () => {
    const threads = groupCommentThreads([
      comment({ id: "a", document_path: "main.typ", line_number: 2, quoted_text: "b" }),
      comment({
        id: "b",
        document_path: "main.typ",
        line_number: 2,
        quoted_text: "b",
        resolved_at: "2026-12-13T11:00:00Z"
      }),
      comment({ id: "c", document_path: "lain.typ", line_number: 1 }),
      comment({ id: "d", document_path: "main.typ", line_number: 1, quoted_text: "hilang" })
    ]);
    const placed = placeCommentThreads(threads, "main.typ", "x\na\nb\n");
    expect(placed.map((thread) => [thread.root.id, thread.currentLine])).toEqual([
      ["a", 3],
      ["b", 3],
      ["d", null]
    ]);
    expect(commentLineMarkers(placed)).toEqual([{ line: 3, open: 1, resolved: 1 }]);
  });
});
