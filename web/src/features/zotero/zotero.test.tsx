// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes
} from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { translate } from "@/lib/i18n";

const api = vi.hoisted(() => ({
  getZoteroStatus: vi.fn(),
  connectZotero: vi.fn(),
  disconnectZotero: vi.fn(),
  listZoteroLibraries: vi.fn(),
  listZoteroCollections: vi.fn(),
  listProjectZoteroLinks: vi.fn(),
  syncProjectZotero: vi.fn(),
  unlinkProjectZotero: vi.fn()
}));

vi.mock("@/features/zotero/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/zotero/api")>()),
  ...api
}));

vi.mock("@/components/ui", () => ({
  UiButton: ({ children, variant: _variant, size: _size, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string; size?: string }) => (
    <button {...props}>{children}</button>
  ),
  UiCard: ({ children }: { children: ReactNode }) => <section>{children}</section>,
  UiSectionHeading: ({ title }: { title: string }) => <h2>{title}</h2>,
  UiInput: ({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: string }) => (
    <label>
      {label}
      <input {...props} />
    </label>
  ),
  UiSelect: ({ label, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) => (
    <label>
      {label}
      <select {...props}>{children}</select>
    </label>
  )
}));

import { orderCollections } from "@/features/zotero/api";
import { ZoteroAccountCard } from "@/features/zotero/ZoteroAccountCard";
import { ZoteroProjectSection } from "@/features/zotero/ZoteroProjectSection";

const t = (key: string, values?: Record<string, string | number>) => translate("id", key, values);

function wrap(node: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>);
}

beforeEach(() => {
  for (const mock of Object.values(api)) mock.mockReset();
});

describe("orderCollections", () => {
  it("nests sub-collections under their parent", () => {
    const ordered = orderCollections([
      { key: "BBBBBBBB", name: "Sensor", parent_key: "AAAAAAAA" },
      { key: "AAAAAAAA", name: "Bab 2", parent_key: null },
      { key: "CCCCCCCC", name: "Anggaran", parent_key: null }
    ]);
    expect(ordered.map(({ collection, depth }) => `${depth}:${collection.name}`)).toEqual([
      "0:Anggaran",
      "0:Bab 2",
      "1:Sensor"
    ]);
  });
});

describe("ZoteroAccountCard", () => {
  it("stays hidden when the server does not offer Zotero", async () => {
    api.getZoteroStatus.mockResolvedValue({ available: false, connected: false });
    const { container } = wrap(<ZoteroAccountCard t={t} />);
    await waitFor(() => expect(api.getZoteroStatus).toHaveBeenCalled());
    expect(container.textContent).toBe("");
  });

  it("connects with a pasted key and shows the account", async () => {
    api.getZoteroStatus.mockResolvedValue({ available: true, connected: false });
    api.connectZotero.mockResolvedValue({
      available: true,
      connected: true,
      zotero_username: "dosen-itk"
    });
    wrap(<ZoteroAccountCard t={t} />);
    const input = await screen.findByLabelText("API key Zotero");
    fireEvent.change(input, { target: { value: " AbCdEfGhIjKlMnOpQrStUvWx " } });
    fireEvent.click(screen.getByText("Hubungkan"));
    await screen.findByText("Terhubung sebagai dosen-itk.");
    expect(api.connectZotero).toHaveBeenCalledWith("AbCdEfGhIjKlMnOpQrStUvWx");
  });
});

describe("ZoteroProjectSection", () => {
  it("links a group collection to a .bib file", async () => {
    api.getZoteroStatus.mockResolvedValue({ available: true, connected: true, zotero_user_id: 42 });
    api.listProjectZoteroLinks.mockResolvedValue([]);
    api.listZoteroLibraries.mockResolvedValue([
      { library_type: "user", library_id: 42, name: "dosen" },
      { library_type: "group", library_id: 7, name: "Riset IoT" }
    ]);
    api.listZoteroCollections.mockResolvedValue([
      { key: "ABCD2345", name: "Bab 2", parent_key: null }
    ]);
    api.syncProjectZotero.mockResolvedValue({ path: "pustaka.bib" });
    const onSynced = vi.fn();
    wrap(
      <ZoteroProjectSection
        projectId="p1"
        canWrite
        existingPaths={["main.typ"]}
        onSynced={onSynced}
        locale="id"
        t={t}
      />
    );
    await screen.findByText("Grup: Riset IoT");
    fireEvent.change(screen.getByLabelText("Pustaka"), { target: { value: "group:7" } });
    await screen.findByText("Bab 2");
    fireEvent.change(screen.getByLabelText("Koleksi"), { target: { value: "ABCD2345" } });
    fireEvent.click(screen.getByText("Tautkan dan tarik dari Zotero"));
    await waitFor(() =>
      expect(api.syncProjectZotero).toHaveBeenCalledWith("p1", {
        path: "pustaka.bib",
        library_type: "group",
        library_id: 7,
        collection_key: "ABCD2345"
      })
    );
    await waitFor(() => expect(onSynced).toHaveBeenCalled());
  });

  it("shows links read-only to members without write access", async () => {
    api.getZoteroStatus.mockResolvedValue({ available: true, connected: false });
    api.listProjectZoteroLinks.mockResolvedValue([
      {
        path: "pustaka.bib",
        library_type: "group",
        library_id: 7,
        library_name: "Riset IoT",
        collection_name: "Bab 2",
        last_synced_at: "2026-12-13T10:00:00Z",
        entry_count: 12
      }
    ]);
    wrap(
      <ZoteroProjectSection
        projectId="p1"
        canWrite={false}
        existingPaths={[]}
        onSynced={vi.fn()}
        locale="id"
        t={t}
      />
    );
    await screen.findByText("Riset IoT / Bab 2");
    expect(screen.queryByText("Sinkronkan")).toBeNull();
    expect(screen.queryByText("Tautkan dan tarik dari Zotero")).toBeNull();
  });
});
