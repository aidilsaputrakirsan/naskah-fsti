/// <reference lib="webworker" />
// Naskah FSTI: Hunspell spell checking off the main thread, so typing never
// waits on the dictionaries (about 70 MB for Indonesian and English together).

import { createChecker, isCorrect, suggestionsFor, type Checker } from "./checker";
import type { SpellRequest, SpellResponse } from "./protocol";

const checkers = new Map<string, Promise<Checker>>();
let active: string[] = [];

async function load(urls: { aff: string; dic: string }): Promise<Checker> {
  const [aff, dic] = await Promise.all([
    fetch(urls.aff).then((response) => response.text()),
    fetch(urls.dic).then((response) => response.text())
  ]);
  return createChecker(aff, dic);
}

async function handle(request: SpellRequest): Promise<SpellResponse> {
  if (request.type === "configure") {
    active = request.languages.map((language) => language.id);
    for (const language of request.languages) {
      if (!checkers.has(language.id)) checkers.set(language.id, load(language));
    }
    await Promise.all(active.map((id) => checkers.get(id)));
    return { id: request.id, type: "configured" };
  }
  const loaded = await Promise.all(active.map((id) => checkers.get(id)!));
  if (request.type === "check") {
    return { id: request.id, type: "checked", wrong: request.words.filter((word) => !isCorrect(loaded, word)) };
  }
  return { id: request.id, type: "suggested", suggestions: suggestionsFor(loaded, request.word) };
}

self.onmessage = (event: MessageEvent<SpellRequest>) => {
  handle(event.data).then(
    (response) => self.postMessage(response),
    (error: unknown) =>
      self.postMessage({ id: event.data.id, type: "failed", message: String(error) } satisfies SpellResponse)
  );
};
