// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { translate } from "@/lib/i18n";
import { NASKAH_SOURCE_CODE_URL } from "@/lib/naskah";
import { AboutPage } from "@/pages/AboutPage";

const t = (key: string, values?: Record<string, string | number>) => translate("id", key, values);

function sourceLink() {
  return screen
    .queryAllByRole("link")
    .find((link) => link.getAttribute("href") === NASKAH_SOURCE_CODE_URL);
}

describe("AboutPage", () => {
  it("hides the source repository from anonymous visitors", () => {
    render(<AboutPage t={t} signedIn={false} />);
    expect(screen.getByText("Naskah FSTI – berbasis Typst")).toBeTruthy();
    expect(sourceLink()).toBeUndefined();
    expect(screen.queryByText(/myst-tech/)).toBeNull();
  });

  it("offers the source code to signed-in users (AGPL-3.0)", () => {
    render(<AboutPage t={t} signedIn />);
    expect(sourceLink()).toBeTruthy();
  });
});
