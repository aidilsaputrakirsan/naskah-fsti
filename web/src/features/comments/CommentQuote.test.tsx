// @vitest-environment jsdom

import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Translator } from "@/lib/i18n";
import { CommentQuote } from "./CommentsPanel";

const t = ((key: string) => key) as Translator;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("CommentQuote", () => {
  it("offers the full quote only when it is clipped", () => {
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(120);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(50);
    const view = render(<CommentQuote text={"baris\n".repeat(8)} t={t} />);
    const toggle = view.getByRole("button", { name: "comments.quoteMore" });
    fireEvent.click(toggle);
    expect(view.container.querySelector(".comment-thread-quote.is-expanded")).not.toBeNull();
    fireEvent.click(view.getByRole("button", { name: "comments.quoteLess" }));
    expect(view.container.querySelector(".is-expanded")).toBeNull();
  });

  it("shows no toggle for a short quote", () => {
    const view = render(<CommentQuote text="pendek" t={t} />);
    expect(view.queryByRole("button")).toBeNull();
  });
});
