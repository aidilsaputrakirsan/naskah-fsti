import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Naskah FSTI: the signature presentation template must stay self-contained
// (no Typst Universe imports, so it compiles offline) and registered in the
// presentation category with its rendered thumbnail.
const distributionRoot = path.resolve(__dirname, "../../../../distributions/naskah-fsti");
const templateDir = "templates/gallery/presentasi-naskah";

function read(relative: string) {
  return readFileSync(path.join(distributionRoot, relative));
}

const distributionPresent = existsSync(path.join(distributionRoot, "toss.json"));

describe.skipIf(!distributionPresent)("Naskah FSTI presentation template", () => {
  it("ships the style, sample deck, bibliography, and logos", () => {
    for (const file of ["main.typ", "naskah-slide.typ", "pustaka.bib", "aset/logo-itk.png", "aset/logo-fsti.png"]) {
      expect(read(`${templateDir}/${file}`).byteLength).toBeGreaterThan(0);
    }
    const main = read(`${templateDir}/main.typ`).toString("utf8");
    expect(main).toContain('#import "naskah-slide.typ": *');
    expect(main).toContain("#show: presentasi.with(");
  });

  it("does not depend on external packages", () => {
    for (const file of ["main.typ", "naskah-slide.typ"]) {
      expect(read(`${templateDir}/${file}`).toString("utf8")).not.toMatch(/#import\s+"@/);
    }
  });

  it("is registered in the presentation category with a PNG thumbnail", () => {
    const config = JSON.parse(read("toss.json").toString("utf8"));
    const entry = (
      config.template_gallery.builtins as Array<{
        id: string;
        category: string;
        source_dir: string;
        thumbnail?: string;
      }>
    ).find((template) => template.id === "presentasi-naskah");
    expect(entry?.category).toBe("presentation");
    expect(entry?.source_dir).toBe(templateDir);
    expect(entry?.thumbnail).toBe("templates/gallery-thumbnails/presentasi-naskah.png");
    expect(read(entry!.thumbnail!).subarray(1, 4).toString("latin1")).toBe("PNG");
  });
});
