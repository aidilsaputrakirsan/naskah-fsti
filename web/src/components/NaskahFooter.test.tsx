// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { NaskahFooter } from "@/components/NaskahFooter";
import { translate } from "@/lib/i18n";
import { NASKAH_CREDIT_URL, NASKAH_SOURCE_CODE_URL } from "@/lib/naskah";

describe("NaskahFooter", () => {
  it("offers the AGPL source code, the About page, and the developer credit", () => {
    render(
      <MemoryRouter>
        <NaskahFooter t={(key, values) => translate("id", key, values)} />
      </MemoryRouter>
    );
    expect(screen.getByRole("link", { name: "Kode sumber" }).getAttribute("href")).toBe(
      NASKAH_SOURCE_CODE_URL
    );
    expect(screen.getByRole("link", { name: "Tentang" }).getAttribute("href")).toBe("/about");
    expect(screen.getByRole("link", { name: "ADL (myst-tech.com)" }).getAttribute("href")).toBe(
      NASKAH_CREDIT_URL
    );
    expect(screen.getByText("Lisensi AGPL-3.0")).toBeTruthy();
  });
});
