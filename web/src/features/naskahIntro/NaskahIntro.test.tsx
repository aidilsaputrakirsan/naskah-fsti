// @vitest-environment jsdom

import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NaskahIntro } from "./NaskahIntro";
import { consumePendingIntro, INTRO_FADE_MS, INTRO_MAX_MS, INTRO_PENDING_KEY, requestIntro } from "./intro";

function setReducedMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduce && query.includes("reduce"), media: query }));
}

beforeEach(() => {
  window.sessionStorage.clear();
  setReducedMotion(false);
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("intro request", () => {
  it("survives a sign-in redirect and is consumed once", () => {
    requestIntro();
    expect(window.sessionStorage.getItem(INTRO_PENDING_KEY)).toBe("1");
    expect(consumePendingIntro("/projects")).toBe(true);
    expect(consumePendingIntro("/projects")).toBe(false);
  });

  it("is dropped when sign-in returns to the sign-in page", () => {
    requestIntro();
    expect(consumePendingIntro("/signin")).toBe(false);
    expect(window.sessionStorage.getItem(INTRO_PENDING_KEY)).toBeNull();
  });
});

describe("NaskahIntro", () => {
  it("plays, then fades out when the video ends", () => {
    vi.useFakeTimers();
    const view = render(<NaskahIntro initiallyPlaying />);
    const overlay = view.container.querySelector(".nf-intro");
    expect(overlay).not.toBeNull();
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
    fireEvent.ended(view.container.querySelector("video")!);
    expect(overlay?.getAttribute("data-leaving")).toBe("true");
    act(() => {
      vi.advanceTimersByTime(INTRO_FADE_MS);
    });
    expect(view.container.querySelector(".nf-intro")).toBeNull();
  });

  it("can be skipped and never blocks longer than the hard limit", () => {
    vi.useFakeTimers();
    const view = render(<NaskahIntro initiallyPlaying />);
    act(() => {
      vi.advanceTimersByTime(INTRO_MAX_MS);
    });
    act(() => {
      vi.advanceTimersByTime(INTRO_FADE_MS);
    });
    expect(view.container.querySelector(".nf-intro")).toBeNull();

    act(() => {
      window.dispatchEvent(new Event("naskah-fsti:intro"));
    });
    expect(view.container.querySelector(".nf-intro")).not.toBeNull();
    fireEvent.click(view.getByRole("button", { name: /Lewati|Skip/ }));
    expect(view.container.querySelector(".nf-intro")?.getAttribute("data-leaving")).toBe("true");
  });

  it("stays hidden for reduced motion", () => {
    setReducedMotion(true);
    const view = render(<NaskahIntro initiallyPlaying={false} />);
    act(() => {
      window.dispatchEvent(new Event("naskah-fsti:intro"));
    });
    expect(view.container.querySelector(".nf-intro")).toBeNull();
  });
});
