// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { translate } from "@/lib/i18n";
import { NASKAH_UPSTREAM_URL } from "@/lib/naskah";
import { AboutPage } from "@/pages/AboutPage";

const t = (key: string, values?: Record<string, string | number>) => translate("id", key, values);

describe("AboutPage", () => {
  it("credits the upstream project without advertising the faculty repository", () => {
    render(<AboutPage t={t} />);
    expect(screen.getByText("Naskah FSTI – berbasis Typst")).toBeTruthy();
    const hrefs = screen.queryAllByRole("link").map((link) => link.getAttribute("href") ?? "");
    expect(hrefs).toContain(NASKAH_UPSTREAM_URL);
    expect(hrefs.some((href) => href.includes("aidilsaputrakirsan"))).toBe(false);
    expect(screen.queryByText(/myst-tech/)).toBeNull();
  });
});
