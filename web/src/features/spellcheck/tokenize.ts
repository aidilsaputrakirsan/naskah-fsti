// Naskah FSTI: finds the prose words to spell-check in a source file. Markup
// is blanked out first (same length, so offsets stay valid), then words are
// read from what is left. Commands, math, citations, labels, code, URLs, and
// comments are never checked.

export type SpellMode = "latex" | "typst" | "markdown" | "plain";

export type WordToken = { from: number; to: number; word: string };

export function spellModeForPath(path: string): SpellMode | null {
  if (/\.(tex|ltx)$/i.test(path)) return "latex";
  if (/\.typ$/i.test(path)) return "typst";
  if (/\.(md|markdown)$/i.test(path)) return "markdown";
  if (/\.txt$/i.test(path)) return "plain";
  return null;
}

function blank(text: string): string {
  return text.replace(/[^\n]/g, " ");
}

/** Blanks every match of `pattern` (global) in `text`. */
function blankAll(text: string, pattern: RegExp): string {
  return text.replace(pattern, blank);
}

const URL_PATTERN = /\b(?:https?:\/\/|www\.)[^\s{}()<>\]"']+|[\w.+-]+@[\w-]+\.[\w.-]+/g;

// ---------------------------------------------------------------- LaTeX ----

const LATEX_SKIPPED_ENVIRONMENTS = [
  "equation",
  "align",
  "alignat",
  "gather",
  "multline",
  "flalign",
  "eqnarray",
  "displaymath",
  "math",
  "verbatim",
  "Verbatim",
  "lstlisting",
  "minted",
  "tikzpicture",
  "axis",
  "comment",
  "filecontents"
].join("|");

/** Commands whose braced arguments are keys, names, or code rather than prose. */
const LATEX_NON_PROSE_COMMANDS = [
  "label",
  "ref",
  "eqref",
  "pageref",
  "autoref",
  "nameref",
  "cref",
  "Cref",
  "vref",
  "cite\\w*",
  "\\w*cite",
  "nocite",
  "bibitem",
  "includegraphics",
  "input",
  "include",
  "includeonly",
  "subfile",
  "import",
  "subimport",
  "usepackage",
  "RequirePackage",
  "documentclass",
  "begin",
  "end",
  "url",
  "href",
  "hyperref",
  "bibliography",
  "bibliographystyle",
  "addbibresource",
  "newcommand",
  "renewcommand",
  "providecommand",
  "newenvironment",
  "renewenvironment",
  "DeclareMathOperator",
  "def",
  "let",
  "hspace",
  "vspace",
  "setlength",
  "addtolength",
  "setcounter",
  "addtocounter",
  "color",
  "textcolor",
  "colorbox",
  "definecolor",
  "pagestyle",
  "thispagestyle",
  "pagenumbering",
  "graphicspath",
  "geometry",
  "hypersetup",
  "lstset",
  "usetikzlibrary",
  "pgfplotsset",
  "fontsize",
  "selectfont",
  "setmainfont",
  "setsansfont",
  "setmonofont",
  "newfontfamily",
  "captionsetup",
  "titleformat",
  "titlespacing",
  "renewcommand\\*?",
  "pdfbookmark",
  "path",
  "verb"
].join("|");

/** Skips a run of [..] and {..} arguments starting at `index`. */
function argumentsEnd(text: string, index: number, maxGroups: number): number {
  let cursor = index;
  let groups = 0;
  while (cursor < text.length && groups < maxGroups) {
    let probe = cursor;
    while (probe < text.length && (text[probe] === " " || text[probe] === "*")) probe += 1;
    const open = text[probe];
    if (open !== "{" && open !== "[") break;
    const close = open === "{" ? "}" : "]";
    let depth = 0;
    let end = -1;
    for (let at = probe; at < text.length; at += 1) {
      const char = text[at];
      if (char === "\\") {
        at += 1;
        continue;
      }
      if (char === open) depth += 1;
      else if (char === close) {
        depth -= 1;
        if (depth === 0) {
          end = at + 1;
          break;
        }
      }
    }
    if (end < 0) break;
    cursor = end;
    groups += 1;
  }
  return cursor;
}

export function maskLatex(source: string): string {
  let text = source;
  // Comments (an unescaped % to the end of the line).
  text = text.replace(/(^|[^\\])((?:\\\\)*)(%[^\n]*)/g, (_m, before: string, slashes: string, comment: string) =>
    before + slashes + blank(comment)
  );
  // The preamble holds settings, not prose.
  const begin = /\\begin\{document\}/.exec(text);
  if (begin) text = blank(text.slice(0, begin.index)) + text.slice(begin.index);
  text = blankAll(
    text,
    new RegExp(`\\\\begin\\{(${LATEX_SKIPPED_ENVIRONMENTS})(\\*?)\\}[\\s\\S]*?\\\\end\\{\\1\\2\\}`, "g")
  );
  text = blankAll(text, /\\verb(.)[^\n]*?\1/g);
  text = blankAll(text, /\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|(?<!\\)\$(?:\\.|[^$\\])+\$/g);
  // Non-prose commands together with their arguments.
  const nonProse = new RegExp(`\\\\(?:${LATEX_NON_PROSE_COMMANDS})(?![a-zA-Z@])\\*?`, "g");
  let match: RegExpExecArray | null;
  const spans: Array<[number, number]> = [];
  while ((match = nonProse.exec(text))) {
    const end = argumentsEnd(text, match.index + match[0].length, 3);
    spans.push([match.index, end]);
    nonProse.lastIndex = Math.max(end, nonProse.lastIndex);
  }
  if (spans.length > 0) {
    let rebuilt = "";
    let last = 0;
    for (const [from, to] of spans) {
      rebuilt += text.slice(last, from) + blank(text.slice(from, to));
      last = to;
    }
    text = rebuilt + text.slice(last);
  }
  // Any other command name and its optional [..] argument; {..} stays (often prose).
  text = text.replace(/\\[a-zA-Z@]+\*?(?:\s*\[[^\]\n]*\])?/g, blank);
  text = text.replace(/\\./g, blank);
  return blankAll(text, URL_PATTERN);
}

// ---------------------------------------------------------------- Typst ----

/** Blanks a #code expression starting at `start`, keeping [content] blocks. */
function blankTypstCode(chars: string[], text: string, start: number): number {
  let cursor = start + 1;
  while (cursor < text.length && /[\w.\-]/.test(text[cursor])) cursor += 1;
  for (let at = start; at < cursor; at += 1) chars[at] = " ";
  // Arguments: blank everything except nested [content] blocks.
  while (text[cursor] === "(") {
    let depth = 0;
    let at = cursor;
    for (; at < text.length; at += 1) {
      const char = text[at];
      if (char === '"') {
        chars[at] = " ";
        at += 1;
        while (at < text.length && text[at] !== '"') {
          if (text[at] === "\\") {
            if (text[at] !== "\n") chars[at] = " ";
            at += 1;
          }
          if (text[at] !== "\n") chars[at] = " ";
          at += 1;
        }
        if (at < text.length) chars[at] = " ";
        continue;
      }
      if (char === "[") {
        let contentDepth = 0;
        for (; at < text.length; at += 1) {
          if (text[at] === "[") contentDepth += 1;
          else if (text[at] === "]") {
            contentDepth -= 1;
            if (contentDepth === 0) break;
          }
        }
        continue;
      }
      if (char === "(") depth += 1;
      else if (char === ")") depth -= 1;
      if (char !== "\n") chars[at] = " ";
      if (depth === 0) {
        at += 1;
        break;
      }
    }
    cursor = at;
  }
  return cursor;
}

export function maskTypst(source: string): string {
  let text = source;
  text = blankAll(text, /```[\s\S]*?```|`[^`\n]*`/g);
  text = blankAll(text, /\/\*[\s\S]*?\*\/|(?<![:\\])\/\/[^\n]*/g);
  text = blankAll(text, /(?<!\\)\$(?:\\.|[^$\\])*\$/g);
  text = blankAll(text, /^[ \t]*#(?:set|show|import|include|let)\b[^\n]*$/gm);
  text = blankAll(text, URL_PATTERN);
  const chars = text.split("");
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] === "#" && /[a-zA-Z]/.test(text[index + 1] ?? "") && text[index - 1] !== "\\") {
      index = blankTypstCode(chars, text, index) - 1;
    }
  }
  text = chars.join("");
  return blankAll(text, /<[\w\-:.]+>|(?<![\w])@[\w\-:.]+/g);
}

// ------------------------------------------------------------- Markdown ----

export function maskMarkdown(source: string): string {
  let text = source;
  text = blankAll(text, /```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`/g);
  text = blankAll(text, /<!--[\s\S]*?-->|<\/?[a-zA-Z][^>\n]*>/g);
  text = text.replace(/(\]\()([^)\n]*)(\))/g, (_m, open: string, target: string, close: string) =>
    open + blank(target) + close
  );
  text = blankAll(text, /\$\$[\s\S]*?\$\$|(?<!\\)\$[^$\n]+\$/g);
  return blankAll(text, URL_PATTERN);
}

// ---------------------------------------------------------------- Words ----

const WORD_PATTERN = /[\p{L}\p{M}]+(?:['’\-][\p{L}\p{M}]+)*/gu;

/** Words that are not worth checking: acronyms, mixed case, single letters. */
export function isCheckable(word: string): boolean {
  if (word.length < 2) return false;
  if (word.length <= 6 && word === word.toUpperCase()) return false;
  // camelCase / TikZ / iPhone style names.
  if (/\p{Ll}\p{Lu}/u.test(word.slice(1))) return false;
  return true;
}

export function maskForMode(text: string, mode: SpellMode): string {
  switch (mode) {
    case "latex":
      return maskLatex(text);
    case "typst":
      return maskTypst(text);
    case "markdown":
      return maskMarkdown(text);
    default:
      return blankAll(text, URL_PATTERN);
  }
}

export function spellTokens(text: string, mode: SpellMode): WordToken[] {
  const masked = maskForMode(text, mode);
  const tokens: WordToken[] = [];
  WORD_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = WORD_PATTERN.exec(masked))) {
    const end = match.index + match[0].length;
    // A word glued to digits or underscores (x1, var_name) is an identifier.
    if (/[\d_]/.test(masked[match.index - 1] ?? "") || /[\d_]/.test(masked[end] ?? "")) continue;
    if (!isCheckable(match[0])) continue;
    tokens.push({ from: match.index, to: end, word: match[0] });
  }
  return tokens;
}
