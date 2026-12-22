export type SpellLanguage = "id" | "en";

export type SpellRequest =
  | { id: number; type: "configure"; languages: Array<{ id: SpellLanguage; aff: string; dic: string }> }
  | { id: number; type: "check"; words: string[] }
  | { id: number; type: "suggest"; word: string };

export type SpellResponse =
  | { id: number; type: "configured" }
  | { id: number; type: "checked"; wrong: string[] }
  | { id: number; type: "suggested"; suggestions: string[] }
  | { id: number; type: "failed"; message: string };
