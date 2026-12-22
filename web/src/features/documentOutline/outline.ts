// Naskah FSTI: document outline and word count for LaTeX and Typst projects.
// Both walk the document from its entry file and follow \input/\include (LaTeX)
// or #include (Typst) in reading order, so a thesis split into chapter files
// shows as one outline.

export type OutlineItem = {
  /** 0 = part, 1 = chapter / Typst "=", 2 = section, ... */
  level: number;
  title: string;
  path: string;
  line: number;
};

export type DocumentStats = {
  items: OutlineItem[];
  /** Words in the whole document, following included files. */
  words: number;
  /** Project files the walk reached, in reading order. */
  files: string[];
  /** "file" when the open file is outside the document and counted alone. */
  scope: "document" | "file";
};

type Docs = Record<string, string | undefined>;

const MAX_DEPTH = 32;

function normalizeProjectPath(path: string): string | null {
  const parts: string[] = [];
  for (const part of path.replace(/\\/g, "/").split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (parts.length === 0) return null;
      parts.pop();
      continue;
    }
    parts.push(part);
  }
  return parts.join("/");
}

function dirname(path: string): string {
  const index = path.lastIndexOf("/");
  return index < 0 ? "" : path.slice(0, index);
}

function joinPath(dir: string, path: string): string | null {
  return normalizeProjectPath(dir ? `${dir}/${path}` : path);
}

function lineAt(lineStarts: number[], offset: number): number {
  let low = 0;
  let high = lineStarts.length - 1;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (lineStarts[middle] <= offset) low = middle;
    else high = middle - 1;
  }
  return low + 1;
}

function lineStartsOf(text: string): number[] {
  const starts = [0];
  for (let index = 0; index < text.length; index += 1) {
    if (text.charCodeAt(index) === 10) starts.push(index + 1);
  }
  return starts;
}

/** Same length as the input, so offsets and line numbers stay valid. */
function blank(text: string): string {
  return text.replace(/[^\n]/g, " ");
}

const WORD = /[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu;

export function countWords(text: string): number {
  return text.match(WORD)?.length ?? 0;
}

// ---------------------------------------------------------------- LaTeX ----

const LATEX_LEVELS: Record<string, number> = {
  part: 0,
  chapter: 1,
  section: 2,
  subsection: 3,
  subsubsection: 4,
  paragraph: 5
};

/** Removes % comments, keeping \% and the line structure. */
export function stripLatexComments(text: string): string {
  return text.replace(/(^|[^\\])((?:\\\\)*)%[^\n]*/g, (_match, before: string, slashes: string) => before + slashes);
}

/** Reads a {...} group at `start` (after optional spaces); returns its body and end. */
function readGroup(text: string, start: number): { body: string; end: number } | null {
  let index = start;
  while (index < text.length && (text[index] === " " || text[index] === "\t" || text[index] === "\n")) index += 1;
  if (text[index] !== "{") return null;
  let depth = 0;
  for (let cursor = index; cursor < text.length; cursor += 1) {
    const char = text[cursor];
    if (char === "\\") {
      cursor += 1;
      continue;
    }
    if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) return { body: text.slice(index + 1, cursor), end: cursor + 1 };
    }
  }
  return null;
}

function skipOptional(text: string, start: number): number {
  let index = start;
  while (index < text.length && (text[index] === " " || text[index] === "\t")) index += 1;
  if (text[index] !== "[") return start;
  let depth = 0;
  for (let cursor = index; cursor < text.length; cursor += 1) {
    if (text[cursor] === "[") depth += 1;
    else if (text[cursor] === "]") {
      depth -= 1;
      if (depth === 0) return cursor + 1;
    }
  }
  return start;
}

export function cleanLatexTitle(raw: string): string {
  let title = raw.replace(/\\(?:label|footnote|index|protect|nolinebreak)\s*(?:\{[^{}]*\})?/g, "");
  title = title.replace(/\\\\|~/g, " ");
  title = title.replace(/\\([&%$#_{}])/g, "$1");
  title = title.replace(/\\[a-zA-Z@]+\*?\s*/g, "");
  title = title.replace(/[{}]/g, "");
  return title.replace(/\s+/g, " ").trim();
}

function resolveLatexInclude(docs: Docs, baseDir: string, name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  for (const candidate of [trimmed, `${trimmed}.tex`]) {
    const path = joinPath(baseDir, candidate);
    if (path !== null && typeof docs[path] === "string") return path;
  }
  return null;
}

const LATEX_TOKEN =
  /\\(part|chapter|section|subsection|subsubsection|paragraph|input|include|subfile|import|subimport)(?![a-zA-Z@])(\*?)/g;

/** LaTeX text that counts as prose: math, code, references and markup removed. */
export function latexProse(text: string): string {
  let prose = text;
  prose = prose.replace(
    /\\begin\{(equation|align|gather|multline|flalign|eqnarray|displaymath|math|verbatim|lstlisting|minted|tikzpicture|comment)(\*?)\}[\s\S]*?\\end\{\1\2\}/g,
    blank
  );
  prose = prose.replace(/\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|(?<!\\)\$(?:\\.|[^$\\])*\$/g, blank);
  prose = prose.replace(
    /\\(?:begin|end|label|ref|eqref|autoref|cref|Cref|pageref|nameref|cite\w*|\w*cite|includegraphics|usepackage|documentclass|input|include|subfile|bibliography\w*|addbibresource|url|href|vspace|hspace|setlength|newcommand|renewcommand|includeonly|graphicspath)\*?\s*(?:\[[^\]]*\]\s*)*(?:\{[^{}]*\}\s*){0,2}/g,
    blank
  );
  prose = prose.replace(/\\[a-zA-Z@]+\*?(?:\[[^\]]*\])?/g, " ");
  return prose.replace(/[{}~]/g, " ");
}

function bodyOfEntry(text: string): { start: number; end: number } {
  const begin = /\\begin\{document\}/.exec(text);
  const end = /\\end\{document\}/.exec(text);
  return {
    start: begin ? begin.index + begin[0].length : 0,
    end: end ? end.index : text.length
  };
}

function walkLatex(docs: Docs, entryPath: string): DocumentStats {
  const items: OutlineItem[] = [];
  const files: string[] = [];
  const visiting = new Set<string>();
  const rootDir = dirname(entryPath);
  let words = 0;

  const visit = (path: string, depth: number, isEntry: boolean) => {
    const source = docs[path];
    if (typeof source !== "string" || visiting.has(path) || depth > MAX_DEPTH) return;
    visiting.add(path);
    files.push(path);
    const text = stripLatexComments(source);
    const starts = lineStartsOf(text);
    const range = isEntry ? bodyOfEntry(text) : { start: 0, end: text.length };
    let proseFrom = range.start;
    const countUntil = (offset: number) => {
      const until = Math.min(offset, range.end);
      if (until > proseFrom) words += countWords(latexProse(text.slice(proseFrom, until)));
      proseFrom = Math.max(proseFrom, until);
    };

    LATEX_TOKEN.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = LATEX_TOKEN.exec(text))) {
      const name = match[1];
      const after = match.index + match[0].length;
      // The preamble and anything after \end{document} are not part of the text.
      if (isEntry && (match.index < range.start || match.index >= range.end)) continue;
      if (name in LATEX_LEVELS) {
        const group = readGroup(text, skipOptional(text, after));
        if (!group) continue;
        const title = cleanLatexTitle(group.body);
        if (title) items.push({ level: LATEX_LEVELS[name], title, path, line: lineAt(starts, match.index) });
        continue;
      }
      let target: string | null = null;
      let end = after;
      if (name === "import" || name === "subimport") {
        const dir = readGroup(text, after);
        const file = dir ? readGroup(text, dir.end) : null;
        if (!dir || !file) continue;
        const baseDir = name === "subimport" ? dirname(path) : rootDir;
        target = resolveLatexInclude(docs, joinPath(baseDir, dir.body.trim()) ?? "", file.body);
        end = file.end;
      } else {
        const group = readGroup(text, after);
        if (!group) continue;
        target = resolveLatexInclude(docs, rootDir, group.body);
        end = group.end;
      }
      if (!target) continue;
      countUntil(match.index);
      visit(target, depth + 1, false);
      proseFrom = Math.max(proseFrom, end);
      LATEX_TOKEN.lastIndex = end;
    }
    countUntil(range.end);
    visiting.delete(path);
  };

  visit(entryPath, 0, true);
  return { items, words, files, scope: "document" };
}

// ---------------------------------------------------------------- Typst ----

/** Removes // and block comments and raw blocks, keeping the line structure. */
export function stripTypstNonText(text: string): string {
  return text.replace(/```[\s\S]*?```|`[^`\n]*`|\/\*[\s\S]*?\*\/|(?<![:\\])\/\/[^\n]*/g, blank);
}

export function cleanTypstTitle(raw: string): string {
  return raw
    .replace(/<[\w\-:.]+>\s*$/, "")
    .replace(/#[a-zA-Z][\w-]*(?:\.[\w-]+)*(?:\([^)]*\))?/g, "")
    .replace(/[*_[\]]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Typst text that counts as prose: math, code lines, labels and references removed. */
export function typstProse(text: string): string {
  let prose = text;
  prose = prose.replace(/\$[^$]*\$/g, blank);
  prose = prose.replace(/^[ \t]*#(?:set|show|import|let|include)\b[^\n]*$/gm, blank);
  prose = prose.replace(/"(?:\\.|[^"\\\n])*"/g, blank);
  prose = prose.replace(/<[\w\-:.]+>|@[\w\-:.]+/g, blank);
  prose = prose.replace(/#[a-zA-Z][\w-]*(?:\.[\w-]+)*/g, " ");
  prose = prose.replace(/\b[a-z][\w-]*:(?=\s)/g, " ");
  // Function names inside code, e.g. image( in #figure(image(...)).
  prose = prose.replace(/\b[a-zA-Z][\w-]*\(/g, " ");
  return prose.replace(/^[ \t]*=+[ \t]/gm, " ");
}

const TYPST_TOKEN = /^[ \t]*(=+)[ \t]+([^\n]*)$|#include[ \t]+"([^"\n]+)"/gm;

function walkTypst(docs: Docs, entryPath: string): DocumentStats {
  const items: OutlineItem[] = [];
  const files: string[] = [];
  const visiting = new Set<string>();
  let words = 0;

  const visit = (path: string, depth: number) => {
    const source = docs[path];
    if (typeof source !== "string" || visiting.has(path) || depth > MAX_DEPTH) return;
    visiting.add(path);
    files.push(path);
    const text = stripTypstNonText(source);
    const starts = lineStartsOf(text);
    let proseFrom = 0;
    TYPST_TOKEN.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = TYPST_TOKEN.exec(text))) {
      if (match[1]) {
        const title = cleanTypstTitle(match[2]);
        if (title) items.push({ level: match[1].length, title, path, line: lineAt(starts, match.index) });
        continue;
      }
      const requested = match[3];
      const target = requested.startsWith("/")
        ? normalizeProjectPath(requested)
        : joinPath(dirname(path), requested);
      if (target === null || typeof docs[target] !== "string") continue;
      words += countWords(typstProse(text.slice(proseFrom, match.index)));
      proseFrom = match.index + match[0].length;
      const resumeAt = TYPST_TOKEN.lastIndex;
      visit(target, depth + 1);
      TYPST_TOKEN.lastIndex = resumeAt;
    }
    words += countWords(typstProse(text.slice(proseFrom)));
    visiting.delete(path);
  };

  visit(entryPath, 0);
  return { items, words, files, scope: "document" };
}

// ----------------------------------------------------------------- API -----

export function sourceKind(path: string): "latex" | "typst" | null {
  if (/\.(tex|ltx)$/i.test(path)) return "latex";
  if (/\.typ$/i.test(path)) return "typst";
  return null;
}

/**
 * Outline and word count of the document reached from `entryPath`. When the
 * open file is not part of that document (for example a draft chapter not yet
 * included), the stats of the open file alone are returned instead.
 */
export function documentStats(docs: Docs, entryPath: string, activePath: string): DocumentStats {
  const entryKind = sourceKind(entryPath);
  if (entryKind && typeof docs[entryPath] === "string") {
    const stats = entryKind === "latex" ? walkLatex(docs, entryPath) : walkTypst(docs, entryPath);
    if (!activePath || stats.files.includes(activePath) || !sourceKind(activePath)) return stats;
  }
  const activeKind = sourceKind(activePath);
  if (!activeKind || typeof docs[activePath] !== "string") {
    return { items: [], words: 0, files: [], scope: "document" };
  }
  const single: Docs = { [activePath]: docs[activePath] };
  const stats = activeKind === "latex" ? walkLatex(single, activePath) : walkTypst(single, activePath);
  return { ...stats, scope: "file" };
}
