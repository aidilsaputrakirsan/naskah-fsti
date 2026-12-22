// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DocumentOutline, useDocumentStats } from "./DocumentOutline";
import type { DocumentStats } from "./outline";

const t = (key: string, values?: Record<string, unknown>) =>
  values ? `${key} ${JSON.stringify(values)}` : key;

const stats: DocumentStats = {
  items: [
    { level: 1, title: "Pendahuluan", path: "main.tex", line: 4 },
    { level: 2, title: "Latar Belakang", path: "bab/bab1.tex", line: 2 }
  ],
  words: 12345,
  files: ["main.tex", "bab/bab1.tex"],
  scope: "document"
};

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("DocumentOutline", () => {
  it("lists headings, indents by level, and jumps on click", () => {
    const onSelect = vi.fn();
    const view = render(<DocumentOutline stats={stats} locale="id" onSelect={onSelect} t={t} />);
    const items = view.container.querySelectorAll<HTMLButtonElement>(".nf-outline-item");
    expect([...items].map((item) => item.textContent)).toEqual(["Pendahuluan", "Latar Belakang"]);
    expect(items[0].dataset.level).toBe("0");
    expect(items[1].dataset.level).toBe("1");
    fireEvent.click(items[1]);
    expect(onSelect).toHaveBeenCalledWith("bab/bab1.tex", 2);
    expect(view.getByText('outline.words {"count":"12.345"}')).toBeTruthy();
  });

  it("collapses and remembers the choice", () => {
    const view = render(<DocumentOutline stats={stats} locale="en" onSelect={vi.fn()} t={t} />);
    const toggle = view.getByRole("button", { name: "outline.title" });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(toggle);
    expect(view.container.querySelector(".nf-outline-list")).toBeNull();
    expect(window.localStorage.getItem("naskah-fsti.outline.open")).toBe("0");
    cleanup();
    const again = render(<DocumentOutline stats={stats} locale="en" onSelect={vi.fn()} t={t} />);
    expect(again.getByRole("button", { name: "outline.title" }).getAttribute("aria-expanded")).toBe("false");
  });

  it("explains when there are no headings and when only the open file is counted", () => {
    const view = render(
      <DocumentOutline stats={{ items: [], words: 3, files: ["draf.tex"], scope: "file" }} locale="id" onSelect={vi.fn()} t={t} />
    );
    expect(view.getByText("outline.empty")).toBeTruthy();
    expect(view.container.querySelector(".nf-outline-words")?.getAttribute("title")).toBe("outline.wordsFile");
  });
});

describe("useDocumentStats", () => {
  it("recomputes after typing pauses", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ text }: { text: string }) => useDocumentStats({ "main.typ": text }, "main.typ", "main.typ"),
      { initialProps: { text: "= Satu\n" } }
    );
    expect(result.current.items.map((item) => item.title)).toEqual(["Satu"]);
    rerender({ text: "= Satu\n= Dua\n" });
    expect(result.current.items).toHaveLength(1);
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(result.current.items.map((item) => item.title)).toEqual(["Satu", "Dua"]);
  });
});
