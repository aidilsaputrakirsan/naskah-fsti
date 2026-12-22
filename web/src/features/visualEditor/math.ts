// Naskah FSTI: KaTeX for the Visual mode, loaded on first use so the Code
// mode never downloads it. Rendered HTML is cached by source.

type Katex = typeof import("katex").default;

let katex: Katex | null = null;
let loading: Promise<Katex> | null = null;
const cache = new Map<string, string>();
const CACHE_LIMIT = 400;

export function loadKatex(): Promise<Katex> {
  if (katex) return Promise.resolve(katex);
  loading ??= Promise.all([import("katex"), import("katex/dist/katex.min.css")]).then(([module]) => {
    katex = module.default;
    return katex;
  });
  return loading;
}

export function katexReady(): boolean {
  return katex !== null;
}

/** KaTeX HTML for `tex`; errors are drawn in place instead of thrown. */
export function renderTex(tex: string, display: boolean, macros: Record<string, string>, macroKey: string): string {
  if (!katex) throw new Error("KaTeX is not loaded");
  const key = `${display ? "D" : "I"}\u0000${macroKey}\u0000${tex}`;
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  const html = katex.renderToString(tex, {
    displayMode: display,
    throwOnError: false,
    strict: "ignore",
    trust: false,
    // KaTeX writes \gdef definitions into this object, so it gets a copy.
    macros: { ...macros },
    output: "html"
  });
  if (cache.size >= CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, html);
  return html;
}
