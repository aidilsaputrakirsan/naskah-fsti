// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import type { ButtonHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { EditorState } from "@codemirror/state";
import {
  TrackChangesPanel,
  TrackChangesToggle,
  groupSuggestions,
  trackChangesWorkspacePanel,
  TRACK_CHANGES_PANEL_ID
} from "@/features/trackChanges";
import { applyTrackedChanges, resolveSuggestions } from "@/features/trackChanges/model";
import { buildTrackedChangeDecorations, TrackedChangesStore } from "@/features/trackChanges/trackChangesDecorations";
import type { TrackedChangesController } from "@/features/trackChanges/useTrackedChanges";
import { translate } from "@/lib/i18n";

vi.mock("@/components/ui", () => ({
  UiButton: ({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string; size?: string }) => {
    const { variant: _variant, size: _size, ...rest } = props as typeof props & { variant?: string; size?: string };
    return <button {...rest}>{children}</button>;
  }
}));

const t = (key: string, values?: Record<string, string | number>) => translate("id", key, values);

function sampleDocument() {
  const ydoc = new Y.Doc();
  const ytext = ydoc.getText("main");
  ytext.insert(0, "Judul\nnilai lama ini\nakhir");
  applyTrackedChanges(ydoc, ytext, [{ from: 12, to: 16, insert: "baru" }], { id: "a", name: "Dosen A" });
  applyTrackedChanges(ydoc, ytext, [{ from: 0, to: 0, insert: "= " }], { id: "b", name: "Dosen B" });
  return { ydoc, ytext };
}

function controllerFor(ydoc: Y.Doc): TrackedChangesController {
  return {
    suggestions: resolveSuggestions(ydoc),
    store: new TrackedChangesStore(),
    accept: vi.fn(),
    reject: vi.fn(),
    acceptAll: vi.fn(),
    rejectAll: vi.fn()
  };
}

function renderPanel(controller: TrackedChangesController, text: string, canWrite = true) {
  const onReveal = vi.fn();
  const onTrackingChange = vi.fn();
  render(
    <TrackChangesPanel
      width={320}
      controller={controller}
      trackingEnabled={false}
      onTrackingChange={onTrackingChange}
      canWrite={canWrite}
      available
      activePath="main.typ"
      activeText={text}
      onReveal={onReveal}
      locale="id"
      t={t}
    />
  );
  return { onReveal, onTrackingChange };
}

describe("TrackChangesPanel", () => {
  it("groups a replacement into one review item", () => {
    const { ydoc } = sampleDocument();
    const groups = groupSuggestions(resolveSuggestions(ydoc));
    expect(groups.map((group) => group.items.map((item) => `${item.kind}:${item.text}`))).toEqual([
      ["insert:= "],
      ["delete:lama", "insert:baru"]
    ]);
  });

  it("lists suggestions with their line and lets writers accept or reject them", () => {
    const { ydoc, ytext } = sampleDocument();
    const controller = controllerFor(ydoc);
    const { onReveal, onTrackingChange } = renderPanel(controller, ytext.toString());
    expect(screen.getByText("2 saran di main.typ.")).toBeTruthy();
    expect(screen.getByText("Ganti")).toBeTruthy();
    expect(screen.getByText("lama").tagName).toBe("DEL");
    expect(screen.getByText("baru").tagName).toBe("INS");

    fireEvent.click(screen.getByText("baris 2"));
    expect(onReveal).toHaveBeenCalledWith("main.typ", 2);

    const [, replacementAccept] = screen.getAllByText("Terima");
    fireEvent.click(replacementAccept);
    expect(controller.accept).toHaveBeenCalledTimes(2);

    const [firstReject] = screen.getAllByText("Tolak");
    fireEvent.click(firstReject);
    expect(controller.reject).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("checkbox"));
    expect(onTrackingChange).toHaveBeenCalledWith(true);
  });

  it("asks before rejecting everything", () => {
    const { ydoc, ytext } = sampleDocument();
    const controller = controllerFor(ydoc);
    renderPanel(controller, ytext.toString());
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    fireEvent.click(screen.getByText("Tolak semua"));
    expect(controller.rejectAll).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Tolak semua"));
    expect(controller.rejectAll).toHaveBeenCalledTimes(1);
    confirm.mockRestore();
  });

  it("shows readers the suggestions without review buttons", () => {
    const { ydoc, ytext } = sampleDocument();
    renderPanel(controllerFor(ydoc), ytext.toString(), false);
    expect(screen.getByText("baru")).toBeTruthy();
    expect(screen.queryByText("Terima")).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("describes the toolbar entry and the header switch", () => {
    expect(trackChangesWorkspacePanel(true, 3, t)).toMatchObject({
      panel: TRACK_CHANGES_PANEL_ID,
      label: "Saran (3)",
      active: true
    });
    const onChange = vi.fn();
    render(<TrackChangesToggle enabled onChange={onChange} t={t} />);
    const button = screen.getByRole("button", { name: /Mode saran: aktif/ });
    expect(button.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(button);
    expect(onChange).toHaveBeenCalledWith(false);
  });
});

describe("tracked change decorations", () => {
  it("marks insertions and shows deletions as widgets", () => {
    const { ydoc, ytext } = sampleDocument();
    const state = EditorState.create({ doc: ytext.toString() });
    const decorations = buildTrackedChangeDecorations(resolveSuggestions(ydoc), state.doc.length, {
      inserted: (name) => `+${name}`,
      deleted: (name) => `-${name}`
    });
    const found: string[] = [];
    decorations.between(0, state.doc.length, (from, to, value) => {
      found.push(`${from}-${to}:${value.spec.class ?? "widget"}`);
    });
    expect(found).toEqual(["0-2:cm-tracked-insert", "14-14:widget", "14-18:cm-tracked-insert"]);
  });

  it("skips suggestions beyond the editor text", () => {
    const { ydoc } = sampleDocument();
    const decorations = buildTrackedChangeDecorations(resolveSuggestions(ydoc), 5, {
      inserted: () => "",
      deleted: () => ""
    });
    let count = 0;
    decorations.between(0, 5, () => {
      count += 1;
    });
    expect(count).toBe(1);
  });
});
