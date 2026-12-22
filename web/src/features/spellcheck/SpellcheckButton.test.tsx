// @vitest-environment jsdom

import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./service", () => ({ sharedSpellService: vi.fn() }));

import { SpellcheckButton } from "./index";
import { addPersonalWord, resetSpellPreferencesCache, SPELL_PREFERENCES_KEY } from "./preferences";

const t = (key: string, values?: Record<string, unknown>) => (values ? `${key} ${JSON.stringify(values)}` : key);

beforeEach(() => {
  window.localStorage.clear();
  resetSpellPreferencesCache();
});
afterEach(cleanup);

const stored = () => JSON.parse(window.localStorage.getItem(SPELL_PREFERENCES_KEY) ?? "{}");

describe("SpellcheckButton", () => {
  it("turns checking off, switches dictionaries, and manages personal words", () => {
    const view = render(<SpellcheckButton t={t} />);
    fireEvent.click(view.getByRole("button", { name: "spell.button" }));
    const dialog = view.getByRole("dialog", { name: "spell.title" });
    expect(dialog).toBeTruthy();
    expect(view.getByText("spell.personalEmpty")).toBeTruthy();

    fireEvent.click(view.getByLabelText("spell.language.en"));
    expect(stored().languages).toBe("en");

    act(() => addPersonalWord("Balikpapan"));
    expect(view.getByText('spell.personal {"count":1}')).toBeTruthy();
    fireEvent.click(view.getByRole("button", { name: 'spell.removeWord {"word":"Balikpapan"}' }));
    expect(stored().words).toEqual([]);

    fireEvent.click(view.getByLabelText("spell.enabled"));
    expect(stored().enabled).toBe(false);
    expect(view.getByRole("button", { name: "spell.button" }).className).toContain("is-off");
  });

  it("closes with Escape", () => {
    const view = render(<SpellcheckButton t={t} />);
    fireEvent.click(view.getByRole("button", { name: "spell.button" }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(view.queryByRole("dialog")).toBeNull();
  });
});
