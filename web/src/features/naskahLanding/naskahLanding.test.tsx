// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SignInPage } from "@/pages/SignInPage";
import { ComparisonTable } from "./ComparisonTable";
import { DEMO_INTERVAL_MS, DemoCarousel } from "./DemoCarousel";
import {
  DEMO_ORDER,
  SUMMARY_ROW_IDS,
  comparisonGroups,
  contentLocale,
  demoScenes,
  landingCopy,
  summaryRows
} from "./content";

// Mirrors experience.landing.highlights in distributions/naskah-fsti/toss.json.
// The test cannot import that file: container builds copy only web/.
const text = (id: string, en: string) => ({ id, en, "zh-CN": en });
const highlights = [
  { title: text("Rujukan dan simbol tanpa menghafal", "References"), description: text("Ketik \\cite{", "Type \\cite{") },
  { title: text("Kolaborasi dengan jejak yang jelas", "Collaboration"), description: text("Edit bersama", "Edit together") },
  { title: text("Riwayat lengkap, bisa diunduh", "History"), description: text("Unduh ZIP", "Download ZIP") }
];

function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: reduce && query.includes("reduce"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    }))
  );
}

beforeEach(() => mockReducedMotion(false));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("landing content", () => {
  it("uses Indonesian for id and English for every other locale", () => {
    expect(contentLocale("id")).toBe("id");
    expect(contentLocale("en")).toBe("en");
    expect(contentLocale("zh-CN")).toBe("en");
  });

  it("keeps the same comparison rows in both languages", () => {
    const ids = (locale: "id" | "en") =>
      comparisonGroups(locale).flatMap((group) => group.rows.map((row) => row.id));
    expect(ids("id")).toEqual(ids("en"));
    expect(new Set(ids("id")).size).toBe(ids("id").length);
    expect(comparisonGroups("id").length).toBe(comparisonGroups("en").length);
  });

  it("builds the home summary from existing rows in a fixed order", () => {
    expect(summaryRows("id").map((row) => row.id)).toEqual([...SUMMARY_ROW_IDS]);
    expect(summaryRows("en").map((row) => row.id)).toEqual([...SUMMARY_ROW_IDS]);
  });

  it("does not claim the compile time is unlimited", () => {
    const row = comparisonGroups("id")
      .flatMap((group) => group.rows)
      .find((item) => item.id === "compile-time");
    expect(row?.naskah.note).toMatch(/15 menit/);
  });

  it("has one demo per landing highlight", () => {
    expect(highlights).toHaveLength(DEMO_ORDER.length);
  });
});

describe("ComparisonTable", () => {
  it("labels each mark for screen readers and each cell for stacked layouts", () => {
    render(<ComparisonTable groups={[{ title: "", rows: summaryRows("id") }]} locale="id" caption="Ringkasan" />);
    const table = screen.getByRole("table", { name: "Ringkasan" });
    const row = within(table).getByRole("row", { name: /Lacak perubahan/ });
    const cells = within(row).getAllByRole("cell");
    expect(cells.map((cell) => cell.getAttribute("data-label"))).toEqual([
      "Overleaf Gratis",
      "Overleaf Premium",
      "Naskah FSTI"
    ]);
    expect(within(cells[0]).getByRole("img", { name: "tidak tersedia" })).toBeTruthy();
    expect(within(cells[2]).getByRole("img", { name: "tersedia" })).toBeTruthy();
  });
});

describe("DemoCarousel", () => {
  const selectedTab = () => screen.getAllByRole("tab").find((tab) => tab.getAttribute("aria-selected") === "true");

  it("switches demos from the tabs and shows the matching caption", () => {
    render(<DemoCarousel highlights={highlights} locale="id" />);
    expect(selectedTab()?.textContent).toBe("Rujukan");
    fireEvent.click(screen.getByRole("tab", { name: "Riwayat" }));
    expect(selectedTab()?.textContent).toBe("Riwayat");
    expect(screen.getByRole("heading", { name: highlights[2].title.id })).toBeTruthy();
    expect(screen.getByRole("tabpanel").textContent).toContain(demoScenes.id.history.download);
  });

  it("moves between tabs with the arrow keys", () => {
    render(<DemoCarousel highlights={highlights} locale="en" />);
    fireEvent.keyDown(screen.getByRole("tab", { name: "References" }), { key: "ArrowLeft" });
    expect(selectedTab()?.textContent).toBe("History");
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: "History" }));
  });

  it("advances on its own, but not while hovered or paused", () => {
    vi.useFakeTimers();
    render(<DemoCarousel highlights={highlights} locale="id" />);
    act(() => vi.advanceTimersByTime(DEMO_INTERVAL_MS));
    expect(selectedTab()?.textContent).toBe("Lacak perubahan");

    const carousel = screen.getByRole("tablist").closest(".nl-carousel") as HTMLElement;
    fireEvent.mouseEnter(carousel);
    act(() => vi.advanceTimersByTime(DEMO_INTERVAL_MS * 2));
    expect(selectedTab()?.textContent).toBe("Lacak perubahan");
    fireEvent.mouseLeave(carousel);

    fireEvent.click(screen.getByRole("button", { name: landingCopy.id.showcasePause }));
    act(() => vi.advanceTimersByTime(DEMO_INTERVAL_MS * 2));
    expect(selectedTab()?.textContent).toBe("Lacak perubahan");
    expect(screen.getByRole("button", { name: landingCopy.id.showcasePlay })).toBeTruthy();
  });

  it("stays still when the visitor prefers reduced motion", () => {
    mockReducedMotion(true);
    vi.useFakeTimers();
    render(<DemoCarousel highlights={highlights} locale="id" />);
    act(() => vi.advanceTimersByTime(DEMO_INTERVAL_MS * 3));
    expect(selectedTab()?.textContent).toBe("Rujukan");
  });
});

describe("SignInPage showcase", () => {
  const config = {
    allow_local_login: false,
    allow_local_registration: false,
    identity_providers: [{ id: "google", display_name: "Google ITK", brand: "google" }],
    external_git_providers: []
  } as unknown as Parameters<typeof SignInPage>[0]["config"];

  function renderSignIn(showcase: boolean) {
    return render(
      <MemoryRouter>
        <SignInPage
          config={config}
          locale="id"
          t={(key) => key}
          onLocaleChange={() => undefined}
          showcaseHighlights={showcase ? highlights : []}
          onSignedIn={async () => undefined}
        />
      </MemoryRouter>
    );
  }

  it("shows the feature tour, the allowed email domains, and the comparison link", () => {
    renderSignIn(true);
    expect(screen.getByRole("complementary", { name: landingCopy.id.signInShowcaseTitle })).toBeTruthy();
    expect(screen.getByText(landingCopy.id.signInWho)).toBeTruthy();
    expect(screen.getByRole("link", { name: landingCopy.id.signInWhy }).getAttribute("href")).toBe("/compare");
  });

  it("leaves the card alone when no highlights are given", () => {
    renderSignIn(false);
    expect(screen.queryByRole("complementary")).toBeNull();
    expect(screen.queryByRole("tablist")).toBeNull();
  });

  it("marks the provider button as redirecting after a click", () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign, search: "" });
    renderSignIn(false);
    fireEvent.click(screen.getByRole("button", { name: "auth.providerLogin" }));
    expect(assign).toHaveBeenCalledTimes(1);
    const button = screen.getByRole("button", { name: "auth.redirecting" });
    expect(button.getAttribute("data-redirecting")).toBe("true");
  });
});
