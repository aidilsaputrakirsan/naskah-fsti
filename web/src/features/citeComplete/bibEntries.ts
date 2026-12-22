// Naskah FSTI: read citation keys from the project's .bib files so the LaTeX
// editor can suggest them after \cite{. The parser is deliberately forgiving:
// it only needs the key plus author, title and year for display, and it must
// never throw on a half-typed or malformed file.

export type BibEntry = {
  key: string;
  type: string;
  author: string;
  title: string;
  year: string;
  /** Project path of the .bib file the entry came from. */
  source: string;
};

const SKIPPED_TYPES = new Set(["comment", "string", "preamble"]);
const DISPLAY_FIELDS = new Set(["author", "editor", "title", "year", "date"]);

export function isBibPath(path: string): boolean {
  return path.toLowerCase().endsWith(".bib");
}

/** Parse every entry of one .bib file. Malformed entries are skipped. */
export function parseBibEntries(text: string, source = ""): BibEntry[] {
  const entries: BibEntry[] = [];
  let index = 0;
  while (index < text.length) {
    const at = text.indexOf("@", index);
    if (at < 0) break;
    const header = /^@\s*([a-zA-Z]+)\s*([{(])/.exec(text.slice(at, at + 64));
    if (!header) {
      index = at + 1;
      continue;
    }
    const type = (header[1] ?? "").toLowerCase();
    const bodyStart = at + header[0].length;
    const close = header[2] === "(" ? ")" : "}";
    const bodyEnd = findEntryEnd(text, bodyStart, close);
    index = bodyEnd + 1;
    if (SKIPPED_TYPES.has(type)) continue;
    const body = text.slice(bodyStart, bodyEnd);
    const comma = body.indexOf(",");
    const key = (comma < 0 ? body : body.slice(0, comma)).trim();
    if (!key || /[\s{}"=,]/.test(key)) continue;
    const fields = comma < 0 ? {} : readFields(body.slice(comma + 1));
    entries.push({
      key,
      type,
      author: cleanValue(fields.author ?? fields.editor ?? ""),
      title: cleanValue(fields.title ?? ""),
      year: cleanValue(fields.year ?? (fields.date ?? "").slice(0, 4)),
      source
    });
  }
  return entries;
}

/** Index of the brace (or parenthesis) that closes an entry body. */
function findEntryEnd(text: string, start: number, close: string): number {
  let depth = 0;
  for (let position = start; position < text.length; position += 1) {
    const char = text[position];
    if (char === "{") depth += 1;
    else if (char === "}") {
      if (depth === 0 && close === "}") return position;
      depth -= 1;
    } else if (char === ")" && depth === 0 && close === ")") return position;
    // An unclosed entry ends where the next one starts.
    else if (char === "@" && depth === 0 && /\n\s*$/.test(text.slice(Math.max(start, position - 40), position))) {
      return position - 1;
    }
  }
  return text.length;
}

function readFields(body: string): Record<string, string> {
  const fields: Record<string, string> = {};
  const pattern = /([a-zA-Z]+)\s*=\s*/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(body))) {
    const name = (match[1] ?? "").toLowerCase();
    const valueStart = match.index + match[0].length;
    const { value, end } = readValue(body, valueStart);
    if (DISPLAY_FIELDS.has(name) && !(name in fields)) fields[name] = value;
    pattern.lastIndex = Math.max(end, valueStart + 1);
  }
  return fields;
}

function readValue(body: string, start: number): { value: string; end: number } {
  const first = body[start];
  if (first === "{") {
    let depth = 0;
    for (let position = start; position < body.length; position += 1) {
      if (body[position] === "{") depth += 1;
      else if (body[position] === "}") {
        depth -= 1;
        if (depth === 0) return { value: body.slice(start + 1, position), end: position + 1 };
      }
    }
    return { value: body.slice(start + 1), end: body.length };
  }
  if (first === '"') {
    let depth = 0;
    for (let position = start + 1; position < body.length; position += 1) {
      const char = body[position];
      if (char === "{") depth += 1;
      else if (char === "}") depth -= 1;
      else if (char === '"' && depth === 0) return { value: body.slice(start + 1, position), end: position + 1 };
    }
    return { value: body.slice(start + 1), end: body.length };
  }
  const bare = /^[^,}\n]*/.exec(body.slice(start))?.[0] ?? "";
  return { value: bare, end: start + bare.length };
}

function cleanValue(value: string): string {
  return value
    .replace(/\\[a-zA-Z]+\s*/g, "")
    .replace(/[{}\\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Short author label: "Smith", "Smith & Lee", or "Smith dkk." style via `others`. */
export function shortAuthors(author: string, others: string): string {
  if (!author) return "";
  const names = author.split(/\s+and\s+/i).map((name) => {
    const trimmed = name.trim();
    if (trimmed.includes(",")) return trimmed.split(",")[0]?.trim() ?? trimmed;
    const parts = trimmed.split(/\s+/);
    return parts[parts.length - 1] ?? trimmed;
  });
  if (names.length === 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names[0]} ${others}`;
}

/**
 * Collects entries from every .bib document, re-parsing a file only when its
 * text changed. Duplicate keys keep the first entry (sorted by path).
 */
export function createBibEntryCache(): (docs: Record<string, string>) => BibEntry[] {
  const parsed = new Map<string, { text: string; entries: BibEntry[] }>();
  let lastDocs: Record<string, string> | null = null;
  let lastResult: BibEntry[] = [];
  return (docs) => {
    if (docs === lastDocs) return lastResult;
    const paths = Object.keys(docs).filter(isBibPath).sort();
    let changed = paths.length !== parsed.size;
    for (const path of paths) {
      const text = docs[path] ?? "";
      const cached = parsed.get(path);
      if (cached?.text === text) continue;
      parsed.set(path, { text, entries: parseBibEntries(text, path) });
      changed = true;
    }
    for (const path of [...parsed.keys()]) {
      if (!paths.includes(path)) {
        parsed.delete(path);
        changed = true;
      }
    }
    lastDocs = docs;
    if (!changed) return lastResult;
    const seen = new Set<string>();
    const result: BibEntry[] = [];
    for (const path of paths) {
      for (const entry of parsed.get(path)?.entries ?? []) {
        if (seen.has(entry.key)) continue;
        seen.add(entry.key);
        result.push(entry);
      }
    }
    lastResult = result;
    return result;
  };
}
