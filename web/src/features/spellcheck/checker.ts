// Naskah FSTI: Hunspell checking shared by the worker and the tests.

import nspell from "nspell";

export type Checker = ReturnType<typeof nspell>;

export function createChecker(aff: string, dic: string): Checker {
  return nspell(aff, dic);
}

export function isCorrect(checkers: readonly Checker[], word: string): boolean {
  return checkers.some((checker) => {
    if (checker.correct(word)) return true;
    // Indonesian reduplication (anak-anak, sayur-mayur): each part must be right.
    return word.includes("-") && word.split("-").every((part) => part.length < 2 || checker.correct(part));
  });
}

export function suggestionsFor(checkers: readonly Checker[], word: string, limit = 6): string[] {
  const seen = new Set<string>();
  const suggestions: string[] = [];
  for (const checker of checkers) {
    for (const suggestion of checker.suggest(word)) {
      if (seen.has(suggestion)) continue;
      seen.add(suggestion);
      suggestions.push(suggestion);
      if (suggestions.length >= limit) return suggestions;
    }
  }
  return suggestions;
}
