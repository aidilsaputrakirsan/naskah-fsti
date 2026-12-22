import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { createChecker, isCorrect, suggestionsFor, type Checker } from "./checker";

const dictionary = (language: string, file: string) =>
  readFileSync(resolve(process.cwd(), `src/features/spellcheck/dictionaries/${language}/${file}`), "utf8");

let indonesian: Checker;
let english: Checker;

beforeAll(() => {
  indonesian = createChecker(dictionary("id", "index.aff"), dictionary("id", "index.dic"));
  english = createChecker(dictionary("en", "index.aff"), dictionary("en", "index.dic"));
});

describe("bundled dictionaries", () => {
  it("accept common academic Indonesian, including affixes and reduplication", () => {
    for (const word of [
      "Penelitian",
      "menganalisis",
      "pembelajaran",
      "keberlanjutan",
      "diharapkan",
      "permukiman",
      "anak-anak",
      "Balikpapan"
    ]) {
      expect(isCorrect([indonesian], word), word).toBe(true);
    }
  });

  it("flag typos and suggest the intended word", () => {
    expect(isCorrect([indonesian], "bertujaun")).toBe(false);
    expect(suggestionsFor([indonesian], "bertujaun")).toContain("bertujuan");
    expect(suggestionsFor([indonesian], "pengguanaan")).toContain("penggunaan");
  });

  it("accept a word found in either dictionary when both are active", () => {
    expect(isCorrect([indonesian], "analysis")).toBe(false);
    expect(isCorrect([indonesian, english], "analysis")).toBe(true);
    expect(isCorrect([indonesian, english], "recieve")).toBe(false);
    expect(suggestionsFor([indonesian, english], "recieve")).toContain("receive");
  });
});
