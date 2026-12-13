// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { NaskahFooter } from "@/components/NaskahFooter";
import { translate } from "@/lib/i18n";

describe("NaskahFooter", () => {
  it("shows the copyright and links to the About page only", () => {
    render(
      <MemoryRouter>
        <NaskahFooter t={(key, values) => translate("id", key, values)} year={2026} />
      </MemoryRouter>
    );
    expect(screen.getByText("© 2026 Naskah FSTI ITK")).toBeTruthy();
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]?.getAttribute("href")).toBe("/about");
    expect(links[0]?.textContent).toBe("Tentang");
  });
});
