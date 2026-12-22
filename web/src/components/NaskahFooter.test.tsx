// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { NaskahFooter } from "@/components/NaskahFooter";
import { translate } from "@/lib/i18n";

describe("NaskahFooter", () => {
  it("shows the copyright and links to the comparison and About pages", () => {
    render(
      <MemoryRouter>
        <NaskahFooter t={(key, values) => translate("id", key, values)} year={2026} />
      </MemoryRouter>
    );
    expect(screen.getByText("© 2026 Naskah FSTI ITK")).toBeTruthy();
    const links = screen.getAllByRole("link");
    expect(links.map((link) => [link.getAttribute("href"), link.textContent])).toEqual([
      ["/compare", "Dibanding Overleaf"],
      ["/about", "Tentang"]
    ]);
  });
});
