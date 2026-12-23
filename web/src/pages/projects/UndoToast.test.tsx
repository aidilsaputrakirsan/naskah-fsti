// @vitest-environment jsdom

import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UNDO_TOAST_MS, UndoToast } from "@/pages/projects/UndoToast";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function renderToast() {
  const onUndo = vi.fn();
  const onClose = vi.fn();
  render(<UndoToast message="“Bab 2” diarsipkan" undoLabel="Urungkan" closeLabel="Tutup" onUndo={onUndo} onClose={onClose} />);
  return { onUndo, onClose };
}

describe("UndoToast", () => {
  it("announces the message and runs undo", () => {
    const { onUndo } = renderToast();
    expect(screen.getByRole("status").textContent).toContain("“Bab 2” diarsipkan");
    fireEvent.click(screen.getByRole("button", { name: "Urungkan" }));
    expect(onUndo).toHaveBeenCalledOnce();
  });

  it("closes by itself, but not while the pointer rests on it", () => {
    const { onClose } = renderToast();
    fireEvent.mouseEnter(screen.getByRole("status"));
    act(() => vi.advanceTimersByTime(UNDO_TOAST_MS * 2));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.mouseLeave(screen.getByRole("status"));
    act(() => vi.advanceTimersByTime(UNDO_TOAST_MS));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("closes from its close button", () => {
    const { onClose } = renderToast();
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
