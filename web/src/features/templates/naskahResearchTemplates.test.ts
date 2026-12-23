import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Naskah FSTI: the LPPM ITK research and community service (pengabdian)
// templates each ship a copy of the shared style module (every template
// becomes an independent project), and the
// distribution bundles Liberation Serif as the Times New Roman substitute
// (and Liberation Sans, the Arial substitute used by the final-project covers).
const distributionRoot = path.resolve(__dirname, "../../../../distributions/naskah-fsti");
const researchTemplates = [
  "penelitian-proposal",
  "penelitian-laporan-kemajuan",
  "penelitian-laporan-akhir",
];
const communityServiceTemplates = [
  "pengabdian-proposal",
  "pengabdian-laporan-kemajuan",
  "pengabdian-laporan-akhir",
];
const lppmTemplates = [...researchTemplates, ...communityServiceTemplates];

function read(relative: string) {
  return readFileSync(path.join(distributionRoot, relative));
}

// The upstream community image build copies only its own distribution into the
// build context, so these checks run only where the Naskah FSTI files exist.
const distributionPresent = existsSync(path.join(distributionRoot, "toss.json"));

describe.skipIf(!distributionPresent)("Naskah FSTI LPPM templates", () => {
  it("keep identical copies of the shared LPPM ITK style module", () => {
    const [first, ...rest] = lppmTemplates.map((id) =>
      read(`templates/gallery/${id}/lppm-itk.typ`).toString("utf8"),
    );
    for (const copy of rest) expect(copy).toBe(first);
  });

  it("ship every file the style and the bibliography need", () => {
    for (const id of lppmTemplates) {
      for (const file of ["main.typ", "logo-itk.png", "pustaka.bib", "vancouver.csl"]) {
        expect(read(`templates/gallery/${id}/${file}`).byteLength).toBeGreaterThan(0);
      }
      const main = read(`templates/gallery/${id}/main.typ`).toString("utf8");
      expect(main).toContain('#import "lppm-itk.typ": *');
      expect(main).toContain('style: "vancouver.csl"');
    }
  });

  it("are registered in the gallery under the research and community service categories", () => {
    const config = JSON.parse(read("toss.json").toString("utf8"));
    const builtins = config.template_gallery.builtins as Array<{
      id: string;
      category: string;
      source_dir: string;
      thumbnail?: string;
    }>;
    for (const id of lppmTemplates) {
      const entry = builtins.find((template) => template.id === id);
      expect(entry?.category).toBe(id.startsWith("pengabdian-") ? "community-service" : "research");
      expect(entry?.source_dir).toBe(`templates/gallery/${id}`);
      // The thumbnail is a render of the real LPPM cover, not an illustration.
      expect(entry?.thumbnail).toBe(`templates/gallery-thumbnails/${id}.png`);
      expect(read(entry!.thumbnail!).subarray(1, 4).toString("latin1")).toBe("PNG");
    }
  });

  it("declare the activity type that picks the budget components", () => {
    for (const id of lppmTemplates) {
      const main = read(`templates/gallery/${id}/main.typ`).toString("utf8");
      // dokumen-lppm derives the activity from the document type, which picks the
      // LPPM 2026 budget components and their percentage limits.
      expect(main).toContain(id.startsWith("pengabdian-") ? "PENGABDIAN KEPADA MASYARAKAT" : "PENELITIAN");
    }
    const style = read("templates/gallery/penelitian-proposal/lppm-itk.typ").toString("utf8");
    expect(style).toContain('(kunci: "honorarium"');
    expect(style).toContain('(kunci: "teknologi-inovasi"');
  });

  it("bundle Liberation Serif and Liberation Sans with matching checksums", () => {
    const catalog = JSON.parse(read("typst/catalog.json").toString("utf8"));
    const fonts = catalog.font_bundles.flatMap(
      (bundle: { fonts: Array<{ file: string; artifact_path: string; sha256: string; size_bytes: number }> }) =>
        bundle.fonts,
    );
    expect(fonts.map((font: { file: string }) => font.file).sort()).toEqual([
      "LiberationSans-Bold.ttf",
      "LiberationSans-Regular.ttf",
      "LiberationSerif-Bold.ttf",
      "LiberationSerif-BoldItalic.ttf",
      "LiberationSerif-Italic.ttf",
      "LiberationSerif-Regular.ttf",
    ]);
    for (const font of fonts) {
      const bytes = read(`typst/${font.artifact_path}`);
      expect(bytes.byteLength).toBe(font.size_bytes);
      expect(createHash("sha256").update(bytes).digest("hex")).toBe(font.sha256);
    }
  });
});
