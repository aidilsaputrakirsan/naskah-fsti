// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import type { ButtonHTMLAttributes, ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import type { Translator } from "@/lib/i18n";
import { WorkspaceToolbar } from "@/pages/workspace/components/WorkspaceToolbar";

vi.mock("@/components/ui", () => ({
  UiButton: ({
    children,
    variant: _variant,
    ...props
  }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string }) => (
    <button {...props}>{children}</button>
  )
}));

const t: Translator = (key) => key;

function renderToolbar(overrides: Partial<ComponentProps<typeof WorkspaceToolbar>> = {}) {
  const props: ComponentProps<typeof WorkspaceToolbar> = {
    projectId: "p1",
    projectName: "Laporan",
    showFilesPanel: true,
    showPreviewPanel: true,
    showProjectSettingsPanel: false,
    showRevisionPanel: false,
    revisionsAvailable: true,
    optionalAuxiliaryPanels: [],
    collapsePanelsIntoMenu: false,
    singlePanelMode: false,
    activePanel: "editor",
    onRenameProject: async () => true,
    canRenameProject: true,
    onTogglePanel: () => {},
    onSelectPanel: () => {},
    showAccountControlsInViewMenu: false,
    accountControlsAvailable: true,
    accountDisplayName: "Dosen",
    onOpenProfile: () => {},
    onLogout: () => {},
    readOnly: false,
    locale: "id",
    onLocaleChange: () => {},
    t,
    ...overrides
  };
  return render(<WorkspaceToolbar {...props} />);
}

describe("WorkspaceToolbar share button", () => {
  it("opens sharing when the user can share", () => {
    const onShare = vi.fn();
    renderToolbar({ onShare });
    fireEvent.click(screen.getByRole("button", { name: "workspace.share" }));
    expect(onShare).toHaveBeenCalledOnce();
  });

  it("is hidden when the user cannot share", () => {
    renderToolbar();
    expect(screen.queryByRole("button", { name: "workspace.share" })).toBeNull();
  });

  it("stays visible when panel toggles collapse into the view menu", () => {
    renderToolbar({ onShare: () => {}, collapsePanelsIntoMenu: true });
    expect(screen.getByRole("button", { name: "workspace.share" })).toBeTruthy();
  });
});
