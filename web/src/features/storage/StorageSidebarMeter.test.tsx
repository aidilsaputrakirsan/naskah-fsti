// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { getMyStorage } from "@/lib/api";
import type { Translator } from "@/lib/i18n";
import { StorageSidebarMeter } from "./StorageSidebarMeter";

vi.mock("@/lib/api", () => ({ getMyStorage: vi.fn() }));

const t: Translator = (key, values) =>
  values ? `${key} ${Object.values(values).join(" / ")}` : key;

function renderMeter() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <StorageSidebarMeter locale="id" t={t} />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("StorageSidebarMeter", () => {
  it("shows use against the quota and links to the profile", async () => {
    vi.mocked(getMyStorage).mockResolvedValue({ used_bytes: 900 * 1024 * 1024, quota_bytes: 1024 * 1024 * 1024, quota_source: "role" });
    renderMeter();
    const meter = await screen.findByRole("meter");
    expect(meter.getAttribute("aria-valuenow")).toBe("88");
    expect(meter.className).toContain("storage-meter-high");
    expect(screen.getByRole("link").getAttribute("href")).toBe("/profile");
    expect(screen.getByRole("link").textContent).toContain("storage.usedOf 900 MB / 1 GB");
  });

  it("has no bar without a quota", async () => {
    vi.mocked(getMyStorage).mockResolvedValue({ used_bytes: 2048, quota_bytes: null, quota_source: "override" });
    renderMeter();
    expect(await screen.findByText(/storage.usedUnlimited/)).toBeTruthy();
    expect(screen.queryByRole("meter")).toBeNull();
  });
});
