import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Naskah FSTI: the ITK final-project (Tugas Akhir) templates each ship a copy
// of the shared style module, the ITK Harvard style, and the official cover
// backgrounds, because every template becomes an independent project.
const distributionRoot = path.resolve(__dirname, "../../../../distributions/naskah-fsti");
const thesisTemplates = ["ta-skripsi", "ta-proyek", "ta-prototipe"];
const covers = ["sampul-depan.png", "sampul-dalam.png", "sampul-belakang.png", "sampul-punggung.png"];

function read(relative: string) {
  return readFileSync(path.join(distributionRoot, relative));
}

const distributionPresent = existsSync(path.join(distributionRoot, "toss.json"));

describe.skipIf(!distributionPresent)("Naskah FSTI final-project templates", () => {
  it("keep identical copies of the shared style, citation style, and covers", () => {
    for (const file of ["ta-itk.typ", "harvard-ta-itk.csl", ...covers.map((cover) => `sampul/${cover}`)]) {
      const [first, ...rest] = thesisTemplates.map((id) => read(`templates/gallery/${id}/${file}`));
      for (const copy of rest) expect(Buffer.compare(copy, first), `${file} differs`).toBe(0);
    }
  });

  it("ship every file the style needs and use the ITK Harvard style", () => {
    for (const id of thesisTemplates) {
      for (const file of ["main.typ", "pustaka.bib", ...covers.map((cover) => `sampul/${cover}`)]) {
        expect(read(`templates/gallery/${id}/${file}`).byteLength).toBeGreaterThan(0);
      }
      const main = read(`templates/gallery/${id}/main.typ`).toString("utf8");
      expect(main).toContain('#import "ta-itk.typ": *');
      expect(main).toContain('style: "harvard-ta-itk.csl"');
      expect(main).toMatch(/tahap: "(proposal|revisi-proposal|laporan)"/);
    }
  });

  it("shorten citations with three or more authors to dkk.", () => {
    const style = read("templates/gallery/ta-skripsi/harvard-ta-itk.csl").toString("utf8");
    expect(style).toContain('<citation et-al-min="3" et-al-use-first="1"');
    expect(style).toContain("creativecommons.org/licenses/by-sa/3.0");
  });

  it("are registered in the gallery under the thesis category with cover thumbnails", () => {
    const config = JSON.parse(read("toss.json").toString("utf8"));
    const builtins = config.template_gallery.builtins as Array<{
      id: string;
      category: string;
      source_dir: string;
      thumbnail?: string;
    }>;
    for (const id of thesisTemplates) {
      const entry = builtins.find((template) => template.id === id);
      expect(entry?.category).toBe("thesis");
      expect(entry?.source_dir).toBe(`templates/gallery/${id}`);
      expect(entry?.thumbnail).toBe(`templates/gallery-thumbnails/${id}.png`);
      expect(read(entry!.thumbnail!).subarray(1, 4).toString("latin1")).toBe("PNG");
    }
  });
});
