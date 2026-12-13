// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within
} from "@testing-library/react";
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  PropsWithChildren,
  ReactNode,
  SelectHTMLAttributes
} from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  disconnectExternalGitConnection,
  getExternalGitConnectionStatus,
  getMyStorage,
  listPersonalAccessTokens,
  type ExternalGitConnectionStatus,
  type ExternalGitProvider
} from "@/lib/api";
import type { Translator } from "@/lib/i18n";
import { ProfilePage, type ProfileAccount } from "@/pages/ProfilePage";

vi.mock("@/components/ui", () => ({
  UiBadge: ({ children }: PropsWithChildren) => <span>{children}</span>,
  UiButton: ({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
  UiCard: ({ children }: PropsWithChildren) => <section>{children}</section>,
  UiDialog: ({
    open,
    children,
    actions
  }: PropsWithChildren<{ open: boolean; actions?: ReactNode }>) =>
    open ? (
      <div role="dialog">
        {children}
        {actions}
      </div>
    ) : null,
  UiEmptyState: ({ description }: { description?: ReactNode }) => <div>{description}</div>,
  UiHelpTooltip: () => null,
  UiIconButton: ({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
  UiInput: ({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode }) => (
    <label>
      {label}
      <input {...props} />
    </label>
  ),
  UiPageHeading: ({ title }: { title: ReactNode }) => <h1>{title}</h1>,
  UiSectionHeading: ({
    title,
    description,
    actions
  }: {
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
  }) => (
    <div>
      <h2>{title}</h2>
      {description}
      {actions}
    </div>
  ),
  UiSelect: ({
    label,
    children,
    ...props
  }: SelectHTMLAttributes<HTMLSelectElement> & { label?: ReactNode }) => (
    <label>
      {label}
      <select {...props}>{children}</select>
    </label>
  ),
  UiTooltip: ({ children }: PropsWithChildren) => <>{children}</>
}));

vi.mock("@/lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...original,
    createPersonalAccessToken: vi.fn(),
    disconnectExternalGitConnection: vi.fn(),
    getExternalGitConnectionStatus: vi.fn(),
    getMyStorage: vi.fn(),
    listPersonalAccessTokens: vi.fn(),
    revokePersonalAccessToken: vi.fn()
  };
});

const provider: ExternalGitProvider = {
  authorization_path: "/v1/external-git/providers/codeberg/authorize",
  base_url: "https://codeberg.org",
  brand: "codeberg",
  capabilities: {
    repository_creation: true,
    supported_visibilities: ["private", "public"]
  },
  display_name: "Codeberg",
  id: "codeberg",
  kind: "forgejo"
};

function connection(
  restriction: ExternalGitConnectionStatus["disconnect_restriction"]
): ExternalGitConnectionStatus {
  return {
    account_id: "account-1",
    base_url: provider.base_url,
    bound: true,
    can_disconnect: restriction === null,
    configured: true,
    connected: true,
    disconnect_restriction: restriction,
    expires_at: null,
    provider: provider.id,
    provider_name: provider.display_name,
    scopes: [],
    status: "active",
    username: "alice"
  };
}

const t: Translator = (key) => key;

function renderProfile(account: ProfileAccount | null = null) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } }
  });
  return render(
    <MemoryRouter initialEntries={["/profile"]}>
      <QueryClientProvider client={queryClient}>
        <ProfilePage
          account={account}
          externalGitProviders={[provider]}
          locale="en"
          t={t}
        />
      </QueryClientProvider>
    </MemoryRouter>
  );
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("ProfilePage", () => {
  it("shows the account summary before the advanced token tools", async () => {
    vi.mocked(getExternalGitConnectionStatus).mockResolvedValue(connection(null));
    vi.mocked(listPersonalAccessTokens).mockResolvedValue({ tokens: [] });

    renderProfile({
      displayName: "Dosen Satu",
      email: "dosen.satu@example.test",
      username: "dosen.satu",
      isAdmin: false
    });

    expect(screen.getByText("Dosen Satu")).toBeTruthy();
    expect(screen.getByText("dosen.satu@example.test")).toBeTruthy();
    expect(screen.getByText("profile.roleMember")).toBeTruthy();
    expect(screen.getByText("DS")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "profile.advancedTitle" })).toBeTruthy();
  });

  it("shows how much of the storage quota is used", async () => {
    vi.mocked(getExternalGitConnectionStatus).mockResolvedValue(connection(null));
    vi.mocked(listPersonalAccessTokens).mockResolvedValue({ tokens: [] });
    vi.mocked(getMyStorage).mockResolvedValue({
      used_bytes: 512 * 1024 ** 2,
      quota_bytes: 2 * 1024 ** 3,
      quota_source: "role"
    });

    renderProfile({
      displayName: "Dosen Satu",
      email: "dosen.satu@example.test",
      username: "dosen.satu",
      isAdmin: false,
      campusRole: "dosen"
    });

    expect(await screen.findByRole("heading", { name: "storage.title" })).toBeTruthy();
    expect(screen.getByRole("meter").getAttribute("aria-valuenow")).toBe("25");
  });

  it("shows the campus role, with administrator when granted", () => {
    vi.mocked(getExternalGitConnectionStatus).mockResolvedValue(connection(null));
    vi.mocked(listPersonalAccessTokens).mockResolvedValue({ tokens: [] });

    renderProfile({
      displayName: "Dosen Admin",
      email: "admin@lecturer.itk.ac.id",
      username: "admin",
      isAdmin: true,
      campusRole: "dosen"
    });

    expect(screen.getByText("profile.roleDosen · profile.roleAdmin")).toBeTruthy();
  });

  it("omits the account summary when no account is given", () => {
    vi.mocked(getExternalGitConnectionStatus).mockResolvedValue(connection(null));
    vi.mocked(listPersonalAccessTokens).mockResolvedValue({ tokens: [] });

    renderProfile();

    expect(screen.queryByRole("heading", { name: "profile.advancedTitle" })).toBeNull();
  });

  it("does not allow the last provider login method to be disconnected", async () => {
    vi.mocked(getExternalGitConnectionStatus).mockResolvedValue(
      connection("last_login_method")
    );
    vi.mocked(listPersonalAccessTokens).mockResolvedValue({ tokens: [] });

    renderProfile();

    const button = await screen.findByRole("button", {
      name: "profile.externalGitDisconnect"
    });
    expect(button.hasAttribute("disabled")).toBe(true);
    expect(
      screen.getByText(
        "profile.externalGitDisconnectRestriction.last_login_method"
      )
    ).toBeTruthy();
  });

  it("disconnects a provider when another login method remains", async () => {
    vi.mocked(getExternalGitConnectionStatus).mockResolvedValue(connection(null));
    vi.mocked(listPersonalAccessTokens).mockResolvedValue({ tokens: [] });
    vi.mocked(disconnectExternalGitConnection).mockResolvedValue(undefined);

    renderProfile();

    fireEvent.click(
      await screen.findByRole("button", {
        name: "profile.externalGitDisconnect"
      })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: "profile.externalGitDisconnect"
      })
    );
    await waitFor(() => {
      expect(vi.mocked(disconnectExternalGitConnection).mock.calls[0]?.[0]).toBe(
        "codeberg"
      );
    });
    expect(dialog).toBeTruthy();
  });
});
