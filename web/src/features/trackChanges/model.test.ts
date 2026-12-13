import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  acceptAllSuggestions,
  acceptSuggestion,
  applyTrackedChanges,
  rejectAllSuggestions,
  rejectSuggestion,
  resolveSuggestions,
  suggestionsMap
} from "@/features/trackChanges/model";

const alice = { id: "alice", name: "Alice" };
const bob = { id: "bob", name: "Bob" };

function documentWith(text: string) {
  const ydoc = new Y.Doc();
  const ytext = ydoc.getText("main");
  ytext.insert(0, text);
  return { ydoc, ytext };
}

function typeText(ydoc: Y.Doc, ytext: Y.Text, at: number, text: string, author = alice) {
  for (let index = 0; index < text.length; index += 1) {
    applyTrackedChanges(ydoc, ytext, [{ from: at + index, to: at + index, insert: text.charAt(index) }], author);
  }
}

function summary(ydoc: Y.Doc) {
  return resolveSuggestions(ydoc).map((item) => `${item.kind}:${item.from}:${item.text}:${item.authorId}`);
}

describe("tracked changes", () => {
  it("records an insertion and keeps the text", () => {
    const { ydoc, ytext } = documentWith("Halo dunia");
    applyTrackedChanges(ydoc, ytext, [{ from: 5, to: 5, insert: "indah " }], alice);
    expect(ytext.toString()).toBe("Halo indah dunia");
    expect(summary(ydoc)).toEqual(["insert:5:indah :alice"]);
  });

  it("merges characters typed one by one into one insertion", () => {
    const { ydoc, ytext } = documentWith("ab");
    typeText(ydoc, ytext, 1, "XYZ");
    expect(ytext.toString()).toBe("aXYZb");
    expect(summary(ydoc)).toEqual(["insert:1:XYZ:alice"]);
  });

  it("keeps another author's insertion separate at its edge", () => {
    const { ydoc, ytext } = documentWith("ab");
    typeText(ydoc, ytext, 1, "X", alice);
    typeText(ydoc, ytext, 2, "Y", bob);
    expect(summary(ydoc)).toEqual(["insert:1:X:alice", "insert:2:Y:bob"]);
  });

  it("removes a deletion from the text and remembers it", () => {
    const { ydoc, ytext } = documentWith("Halo indah dunia");
    applyTrackedChanges(ydoc, ytext, [{ from: 5, to: 11, insert: "" }], alice);
    expect(ytext.toString()).toBe("Halo dunia");
    expect(summary(ydoc)).toEqual(["delete:5:indah :alice"]);
  });

  it("merges repeated backspace and forward delete into one deletion", () => {
    const { ydoc, ytext } = documentWith("abcdef");
    applyTrackedChanges(ydoc, ytext, [{ from: 3, to: 4, insert: "" }], alice); // d
    applyTrackedChanges(ydoc, ytext, [{ from: 2, to: 3, insert: "" }], alice); // backspace c
    applyTrackedChanges(ydoc, ytext, [{ from: 2, to: 3, insert: "" }], alice); // delete e
    expect(ytext.toString()).toBe("abf");
    expect(summary(ydoc)).toEqual(["delete:2:cde:alice"]);
  });

  it("deleting inside an own insertion simply shrinks it", () => {
    const { ydoc, ytext } = documentWith("ab");
    typeText(ydoc, ytext, 1, "XYZ");
    applyTrackedChanges(ydoc, ytext, [{ from: 3, to: 4, insert: "" }], alice);
    expect(ytext.toString()).toBe("aXYb");
    expect(summary(ydoc)).toEqual(["insert:1:XY:alice"]);
    applyTrackedChanges(ydoc, ytext, [{ from: 1, to: 3, insert: "" }], alice);
    expect(ytext.toString()).toBe("ab");
    expect(summary(ydoc)).toEqual([]);
    expect(suggestionsMap(ydoc).size).toBe(0);
  });

  it("a deletion across an insertion only records the original text", () => {
    const { ydoc, ytext } = documentWith("abcd");
    typeText(ydoc, ytext, 2, "XY", bob);
    applyTrackedChanges(ydoc, ytext, [{ from: 1, to: 5, insert: "" }], alice);
    expect(ytext.toString()).toBe("ad");
    expect(summary(ydoc)).toEqual(["delete:1:bc:alice"]);
  });

  it("a replacement reads as deletion then insertion", () => {
    const { ydoc, ytext } = documentWith("nilai lama ini");
    applyTrackedChanges(ydoc, ytext, [{ from: 6, to: 10, insert: "baru" }], alice);
    expect(ytext.toString()).toBe("nilai baru ini");
    expect(summary(ydoc)).toEqual(["delete:6:lama:alice", "insert:6:baru:alice"]);
  });

  it("re-typing exactly the deleted text cancels the deletion", () => {
    const { ydoc, ytext } = documentWith("abc");
    applyTrackedChanges(ydoc, ytext, [{ from: 1, to: 2, insert: "" }], alice);
    applyTrackedChanges(ydoc, ytext, [{ from: 1, to: 1, insert: "b" }], alice);
    expect(ytext.toString()).toBe("abc");
    expect(summary(ydoc)).toEqual([]);
  });

  it("handles several changes from one editor transaction", () => {
    const { ydoc, ytext } = documentWith("satu dua tiga");
    applyTrackedChanges(
      ydoc,
      ytext,
      [
        { from: 0, to: 0, insert: ">" },
        { from: 9, to: 13, insert: "" }
      ],
      alice
    );
    expect(ytext.toString()).toBe(">satu dua ");
    expect(summary(ydoc)).toEqual(["insert:0:>:alice", "delete:10:tiga:alice"]);
  });

  it("accepting keeps the text, rejecting restores it", () => {
    const { ydoc, ytext } = documentWith("nilai lama ini");
    applyTrackedChanges(ydoc, ytext, [{ from: 6, to: 10, insert: "baru" }], alice);
    const [deletion, insertion] = resolveSuggestions(ydoc);
    acceptSuggestion(ydoc, insertion.id);
    expect(ytext.toString()).toBe("nilai baru ini");
    rejectSuggestion(ydoc, deletion.id);
    expect(ytext.toString()).toBe("nilai lamabaru ini");
    expect(summary(ydoc)).toEqual([]);
  });

  it("rejects everything back to the original text", () => {
    const { ydoc, ytext } = documentWith("Pendahuluan singkat.\nMetode lama.");
    applyTrackedChanges(ydoc, ytext, [{ from: 12, to: 19, insert: "panjang" }], alice);
    applyTrackedChanges(ydoc, ytext, [{ from: 0, to: 0, insert: "# " }], bob);
    applyTrackedChanges(ydoc, ytext, [{ from: 31, to: 35, insert: "" }], bob);
    rejectAllSuggestions(ydoc);
    expect(ytext.toString()).toBe("Pendahuluan singkat.\nMetode lama.");
    expect(suggestionsMap(ydoc).size).toBe(0);
  });

  it("accepts everything as the current text", () => {
    const { ydoc, ytext } = documentWith("abc");
    applyTrackedChanges(ydoc, ytext, [{ from: 1, to: 2, insert: "X" }], alice);
    acceptAllSuggestions(ydoc);
    expect(ytext.toString()).toBe("aXc");
    expect(suggestionsMap(ydoc).size).toBe(0);
  });

  it("suggestions follow untracked edits made by collaborators", () => {
    const { ydoc, ytext } = documentWith("abc");
    applyTrackedChanges(ydoc, ytext, [{ from: 2, to: 2, insert: "XY" }], alice);
    const remote = new Y.Doc();
    Y.applyUpdate(remote, Y.encodeStateAsUpdate(ydoc));
    remote.getText("main").insert(0, "123 ");
    Y.applyUpdate(ydoc, Y.encodeStateAsUpdate(remote));
    expect(ytext.toString()).toBe("123 abXYc");
    expect(summary(ydoc)).toEqual(["insert:6:XY:alice"]);
    expect(summary(remote)).toEqual(["insert:6:XY:alice"]);
  });

  it("ignores malformed records written by other clients", () => {
    const { ydoc } = documentWith("abc");
    (suggestionsMap(ydoc) as unknown as Y.Map<unknown>).set("broken", { kind: "insert" });
    expect(resolveSuggestions(ydoc)).toEqual([]);
  });
});
