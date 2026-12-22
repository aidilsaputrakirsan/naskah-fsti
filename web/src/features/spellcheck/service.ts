// Naskah FSTI: one shared spell-check worker per page. Results are cached per
// word, so after the first pass only new words go to the worker.

import idAff from "./dictionaries/id/index.aff?url&no-inline";
import idDic from "./dictionaries/id/index.dic?url&no-inline";
import enAff from "./dictionaries/en/index.aff?url&no-inline";
import enDic from "./dictionaries/en/index.dic?url&no-inline";
import type { SpellLanguage, SpellRequest, SpellResponse } from "./protocol";

const DICTIONARIES: Record<SpellLanguage, { aff: string; dic: string }> = {
  id: { aff: idAff, dic: idDic },
  en: { aff: enAff, dic: enDic }
};

type Pending = { resolve: (response: SpellResponse) => void; reject: (error: Error) => void };

export type SpellService = {
  /** Returns the subset of `words` that are misspelled. */
  check(words: string[]): Promise<Set<string>>;
  /** Cached verdict, or undefined when the word has not been checked yet. */
  isWrong(word: string): boolean | undefined;
  suggest(word: string): Promise<string[]>;
};

type WorkerLike = Pick<Worker, "postMessage" | "terminate"> & {
  onmessage: ((event: MessageEvent<SpellResponse>) => void) | null;
};

export function createSpellService(
  languages: SpellLanguage[],
  createWorker: () => WorkerLike = () =>
    new Worker(new URL("./spell.worker.ts", import.meta.url), { type: "module", name: "naskah-spellcheck" })
): SpellService & { dispose(): void } {
  const worker = createWorker();
  const pending = new Map<number, Pending>();
  const verdicts = new Map<string, boolean>();
  let nextId = 1;

  worker.onmessage = (event) => {
    const entry = pending.get(event.data.id);
    if (!entry) return;
    pending.delete(event.data.id);
    if (event.data.type === "failed") entry.reject(new Error(event.data.message));
    else entry.resolve(event.data);
  };

  type DistributiveOmitId<T> = T extends unknown ? Omit<T, "id"> : never;
  const send = (request: DistributiveOmitId<SpellRequest>) =>
    new Promise<SpellResponse>((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      worker.postMessage({ ...request, id } as SpellRequest);
    });

  const ready = send({
    type: "configure",
    languages: languages.map((language) => ({ id: language, ...DICTIONARIES[language] }))
  });

  return {
    async check(words) {
      const unknown = [...new Set(words)].filter((word) => !verdicts.has(word));
      if (unknown.length > 0) {
        await ready;
        const response = await send({ type: "check", words: unknown });
        const wrong = new Set(response.type === "checked" ? response.wrong : []);
        for (const word of unknown) verdicts.set(word, wrong.has(word));
      }
      return new Set(words.filter((word) => verdicts.get(word)));
    },
    isWrong(word) {
      return verdicts.get(word);
    },
    async suggest(word) {
      await ready;
      const response = await send({ type: "suggest", word });
      return response.type === "suggested" ? response.suggestions : [];
    },
    dispose() {
      worker.terminate();
      for (const entry of pending.values()) entry.reject(new Error("disposed"));
      pending.clear();
    }
  };
}

const shared = new Map<string, ReturnType<typeof createSpellService>>();

/** One service per language set, kept for the page lifetime. */
export function sharedSpellService(languages: SpellLanguage[]): SpellService {
  const key = [...languages].sort().join("+");
  let service = shared.get(key);
  if (!service) {
    for (const [otherKey, other] of shared) {
      other.dispose();
      shared.delete(otherKey);
    }
    service = createSpellService(languages);
    shared.set(key, service);
  }
  return service;
}
