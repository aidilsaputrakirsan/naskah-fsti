import { describe, expect, it } from "vitest";
import { formatBytes, usageRatio } from "./formatBytes";

describe("formatBytes", () => {
  it("uses binary units with sensible precision", () => {
    expect(formatBytes(0, "en")).toBe("0 B");
    expect(formatBytes(1536, "en")).toBe("1.5 KB");
    expect(formatBytes(2 * 1024 ** 3, "en")).toBe("2 GB");
    expect(formatBytes(150 * 1024 ** 2, "en")).toBe("150 MB");
    expect(formatBytes(1.25 * 1024 ** 3, "id")).toBe("1,25 GB");
  });

  it("clamps the usage ratio and treats no quota as unlimited", () => {
    expect(usageRatio(50, 100)).toBe(0.5);
    expect(usageRatio(150, 100)).toBe(1);
    expect(usageRatio(50, null)).toBe(0);
  });
});
