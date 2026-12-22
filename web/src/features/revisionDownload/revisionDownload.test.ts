// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { revisionArchiveFileName, saveRevisionArchive } from "./index";

describe("revisionArchiveFileName", () => {
  it("names the ZIP after the project and the revision's local time", () => {
    const createdAt = new Date(2026, 11, 22, 14, 5).toISOString();
    expect(revisionArchiveFileName("Proposal Hibah", createdAt, "abcdef123456")).toBe(
      "Proposal Hibah-2026-12-22-1405.zip"
    );
  });

  it("falls back to the revision id and a safe project name", () => {
    expect(revisionArchiveFileName("Bab 1/2: draf?", undefined, "abcdef123456")).toBe("Bab 1-2- draf-abcdef12.zip");
    expect(revisionArchiveFileName("  ", "bukan-tanggal", "abcdef123456")).toBe("project-abcdef12.zip");
  });
});

describe("saveRevisionArchive", () => {
  afterEach(() => vi.restoreAllMocks());

  it("fetches the revision archive and saves it under the given name", async () => {
    const blob = new Blob(["zip"]);
    const fetchArchive = vi.fn(async () => blob);
    const createObjectURL = vi.fn(() => "blob:zip");
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe("naskah.zip");
      expect(this.href).toBe("blob:zip");
    });

    await saveRevisionArchive("project-1", "rev-1", "naskah.zip", fetchArchive);

    expect(fetchArchive).toHaveBeenCalledWith("project-1", "rev-1");
    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:zip");
  });
});
