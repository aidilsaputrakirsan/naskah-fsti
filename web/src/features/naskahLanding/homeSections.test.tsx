// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeroEditor } from "./HeroEditor";
import { HERO_TABS, faqCopy, heroCopy, highlightTypst, templatesCopy } from "./homeContent";
import { FaqSection, TemplateShowcase } from "./sections";

afterEach(cleanup);

describe("highlightTypst", () => {
  it("colours headings, functions, math, strings, references and labels", () => {
    expect(highlightTypst("= Metode")).toEqual([{ kind: "heading", text: "= Metode" }]);
    const kinds = (line: string) => highlightTypst(line).map((token) => [token.kind, token.text]);
    expect(kinds('#bibliography("pustaka.bib")')).toEqual([
      ["func", "#bibliography"],
      ["plain", "("],
      ["string", '"pustaka.bib"'],
      ["plain", ")"]
    ]);
    expect(kinds("dalam @tab:kinerja.")).toEqual([
      ["plain", "dalam "],
      ["ref", "@tab:kinerja"],
      ["plain", "."]
    ]);
    expect(kinds("$ x^2 $ <eq>")).toEqual([
      ["math", "$ x^2 $"],
      ["plain", " "],
      ["label", "<eq>"]
    ]);
    expect(kinds("  caption: [*Judul*],").map(([kind]) => kind)).toEqual(["plain", "arg", "plain", "strong", "plain"]);
  });

  it("keeps every character of every hero example", () => {
    for (const locale of ["id", "en"] as const) {
      for (const tab of HERO_TABS) {
        for (const line of heroCopy[locale].scenes[tab].code.split("\n")) {
          expect(highlightTypst(line).map((token) => token.text).join("")).toBe(line);
        }
      }
    }
  });
});

describe("HeroEditor", () => {
  it("switches the example from the tabs and the arrow keys", () => {
    render(<HeroEditor locale="id" />);
    const scenes = heroCopy.id.scenes;
    expect(screen.getByRole("img").getAttribute("alt")).toBe(scenes.math.previewAlt);

    fireEvent.click(screen.getByRole("tab", { name: scenes.table.label }));
    expect(screen.getByRole("tab", { name: scenes.table.label }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("img").getAttribute("alt")).toBe(scenes.table.previewAlt);
    expect(screen.getByRole("tabpanel").getAttribute("aria-labelledby")).toBe(
      screen.getByRole("tab", { name: scenes.table.label }).id
    );

    fireEvent.keyDown(screen.getByRole("tab", { name: scenes.table.label }), { key: "ArrowRight" });
    expect(screen.getByRole("img").getAttribute("alt")).toBe(scenes.cite.previewAlt);
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: scenes.cite.label }));
    fireEvent.keyDown(screen.getByRole("tab", { name: scenes.cite.label }), { key: "ArrowRight" });
    expect(screen.getByRole("img").getAttribute("alt")).toBe(scenes.math.previewAlt);
  });

  it("speaks English for the English locale", () => {
    render(<HeroEditor locale="en" />);
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Equations", "Tables", "Citations"]);
  });
});

describe("home sections", () => {
  it("shows each template with the guideline it follows and sends sign-in from the link", () => {
    const onSignIn = vi.fn();
    render(<TemplateShowcase locale="id" onSignIn={onSignIn} />);
    const cards = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(cards).toHaveLength(templatesCopy.id.cards.length);
    expect(within(cards[1] as HTMLElement).getByText("LPPM 2026")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: templatesCopy.id.more }));
    expect(onSignIn).toHaveBeenCalledOnce();
  });

  it("lists the questions as expandable answers", () => {
    render(<FaqSection locale="en" />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(faqCopy.en.title);
    expect(document.querySelectorAll("details")).toHaveLength(faqCopy.en.items.length);
  });

  it("keeps both languages in step", () => {
    expect(templatesCopy.en.cards).toHaveLength(templatesCopy.id.cards.length);
    expect(faqCopy.en.items).toHaveLength(faqCopy.id.items.length);
    expect(templatesCopy.en.cards.map((card) => card.thumbnail)).toEqual(
      templatesCopy.id.cards.map((card) => card.thumbnail)
    );
  });
});
