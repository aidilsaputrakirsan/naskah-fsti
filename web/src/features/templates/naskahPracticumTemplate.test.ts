import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Naskah FSTI: the ITK practicum module template (Rev.1) ships its own style,
// the current ITK logo (shared with the LPPM templates), and the laboratory
// safety poster, and is listed in the teaching category.
const distributionRoot = path.resolve(__dirname, "../../../../distributions/naskah-fsti");
const templateDir = "templates/gallery/modul-praktikum";

function read(relative: string) {
  return readFileSync(path.join(distributionRoot, relative));
}

const distributionPresent = existsSync(path.join(distributionRoot, "toss.json"));

describe.skipIf(!distributionPresent)("Naskah FSTI practicum module template", () => {
  it("ships the style, sample module, bibliography, logo, and safety poster", () => {
    for (const file of [
      "main.typ",
      "modul-itk.typ",
      "pustaka.bib",
      "aset/logo-itk.png",
      "aset/poster-k3-lab-terpadu.jpg",
    ]) {
      expect(read(`${templateDir}/${file}`).byteLength).toBeGreaterThan(0);
    }
    const main = read(`${templateDir}/main.typ`).toString("utf8");
    expect(main).toContain('#import "modul-itk.typ": *');
    expect(main).toContain("#show: modul-praktikum.with(");
    expect(main).toContain("#modul[");
  });

  it("uses the current ITK logo shared with the research templates", () => {
    expect(read(`${templateDir}/aset/logo-itk.png`)).toEqual(
      read("templates/gallery/penelitian-proposal/logo-itk.png"),
    );
  });

  it("is registered in the teaching category with a PNG thumbnail", () => {
    const config = JSON.parse(read("toss.json").toString("utf8"));
    const entry = (
      config.template_gallery.builtins as Array<{
        id: string;
        category: string;
        source_dir: string;
        thumbnail?: string;
      }>
    ).find((template) => template.id === "modul-praktikum");
    expect(entry?.category).toBe("teaching");
    expect(entry?.source_dir).toBe(templateDir);
    expect(entry?.thumbnail).toBe("templates/gallery-thumbnails/modul-praktikum.png");
    expect(read(entry!.thumbnail!).subarray(1, 4).toString("latin1")).toBe("PNG");
  });
});
