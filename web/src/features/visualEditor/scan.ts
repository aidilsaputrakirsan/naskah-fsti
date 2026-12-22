// Naskah FSTI: a small LaTeX scanner for the Visual mode. It finds the
// constructs the Visual mode knows how to draw (preamble, headings, inline
// styles, math, citations, references, labels, links, list items) and leaves
// everything else alone, so unknown code simply stays visible as code.
//
// The scanner never changes text; positions are offsets in the document.

export type InlineStyle = "bold" | "italic" | "underline" | "mono" | "smallcaps";

export type Construct =
  | {
      kind: "heading";
      from: number;
      to: number;
      level: 1 | 2 | 3 | 4 | 5;
      contentFrom: number;
      contentTo: number;
    }
  | { kind: "inline"; style: InlineStyle; from: number; to: number; contentFrom: number; contentTo: number }
  | {
      kind: "math";
      display: boolean;
      from: number;
      to: number;
      /** What KaTeX renders (environment kept, labels removed). */
      tex: string;
      /** Where the cursor goes, from `from`, when the rendered math is clicked. */
      editOffset: number;
    }
  | { kind: "cite" | "ref" | "label"; from: number; to: number; text: string; editOffset: number }
  | { kind: "link"; from: number; to: number; contentFrom: number; contentTo: number }
  | {
      kind: "item";
      from: number;
      to: number;
      marker: string;
      /** Description lists: `\item[term]`, the term range. */
      termFrom?: number;
      termTo?: number;
    }
  | { kind: "envLine"; from: number; to: number }
  /** `~`, a non-breaking space. */
  | { kind: "nbsp"; from: number; to: number };

export type Preamble = { from: number; to: number; lines: number };

export type ScanResult = {
  constructs: Construct[];
  preamble: Preamble | null;
  macros: Record<string, string>;
};

const HEADINGS: Record<string, 1 | 2 | 3 | 4 | 5> = {
  part: 1,
  chapter: 1,
  section: 2,
  subsection: 3,
  subsubsection: 4,
  paragraph: 5,
  subparagraph: 5
};

const INLINE: Record<string, InlineStyle> = {
  textbf: "bold",
  textit: "italic",
  emph: "italic",
  textsl: "italic",
  underline: "underline",
  texttt: "mono",
  textsc: "smallcaps"
};

const CITES = new Set([
  "cite",
  "citep",
  "citet",
  "citealp",
  "citealt",
  "citeauthor",
  "citeyear",
  "parencite",
  "textcite",
  "autocite",
  "footcite"
]);
const REFS = new Set(["ref", "eqref", "autoref", "cref", "Cref", "pageref", "nameref", "vref"]);

/**
 * Math environments and how KaTeX should see them. Numbered forms render
 * unnumbered: the editor cannot know the numbers the PDF will use.
 */
const MATH_ENVS: Record<string, (body: string) => string> = {
  equation: (body) => body,
  "equation*": (body) => body,
  displaymath: (body) => body,
  align: (body) => `\\begin{align*}${body}\\end{align*}`,
  "align*": (body) => `\\begin{align*}${body}\\end{align*}`,
  gather: (body) => `\\begin{gather*}${body}\\end{gather*}`,
  "gather*": (body) => `\\begin{gather*}${body}\\end{gather*}`,
  flalign: (body) => `\\begin{align*}${body}\\end{align*}`,
  "flalign*": (body) => `\\begin{align*}${body}\\end{align*}`,
  multline: (body) => `\\begin{gather*}${body}\\end{gather*}`,
  "multline*": (body) => `\\begin{gather*}${body}\\end{gather*}`,
  eqnarray: (body) => `\\begin{array}{rcl}${body}\\end{array}`,
  "eqnarray*": (body) => `\\begin{array}{rcl}${body}\\end{array}`
};

const LIST_ENVS = new Set(["itemize", "enumerate", "description"]);
const TEXT_ENVS = new Set(["abstract", "center", "quote", "quotation", "flushleft", "flushright", "verse"]);
const VERBATIM_ENVS = new Set(["verbatim", "verbatim*", "Verbatim", "lstlisting", "minted", "comment"]);

const INLINE_MATH_LIMIT = 4000;
const GROUP_LIMIT = 20000;

function isLetter(code: number) {
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || code === 64;
}

/** End (exclusive) of the group opening at `start`, or -1. Skips escapes and comments. */
export function matchGroup(text: string, start: number, open = "{", close = "}", comments = true): number {
  if (text[start] !== open) return -1;
  let depth = 0;
  const limit = Math.min(text.length, start + GROUP_LIMIT);
  for (let index = start; index < limit; index += 1) {
    const char = text[index];
    if (char === "\\") {
      index += 1;
      continue;
    }
    if (char === "%" && comments) {
      const lineEnd = text.indexOf("\n", index);
      if (lineEnd < 0) return -1;
      index = lineEnd;
      continue;
    }
    if (char === open) depth += 1;
    else if (char === close) {
      depth -= 1;
      if (depth === 0) return index + 1;
    }
  }
  return -1;
}

function skipSpaces(text: string, index: number) {
  while (index < text.length && (text[index] === " " || text[index] === "\t")) index += 1;
  return index;
}

/** Finds the closing `$` of inline math starting after `start`; -1 across a blank line. */
function closingDollar(text: string, start: number): number {
  const limit = Math.min(text.length, start + INLINE_MATH_LIMIT);
  for (let index = start; index < limit; index += 1) {
    const char = text[index];
    if (char === "\\") {
      index += 1;
      continue;
    }
    if (char === "$") return index;
    if (char === "\n" && /^[ \t]*(\n|$)/.test(text.slice(index + 1, index + 80))) return -1;
  }
  return -1;
}

/** Position of an unescaped `token` from `start`, or -1. */
function findToken(text: string, start: number, token: string): number {
  let index = text.indexOf(token, start);
  while (index > 0) {
    let slashes = 0;
    for (let back = index - 1; back >= 0 && text[back] === "\\"; back -= 1) slashes += 1;
    // `\\]` is a line break followed by `]`, not the end of display math.
    if (slashes % 2 === 0) return index;
    index = text.indexOf(token, index + 1);
  }
  return index;
}

export function stripLabels(tex: string): string {
  return tex.replace(/\\label\s*\{[^{}]*\}/g, "");
}

function alpha(value: number, upper = false) {
  let result = "";
  let rest = value;
  while (rest > 0) {
    rest -= 1;
    result = String.fromCharCode((upper ? 65 : 97) + (rest % 26)) + result;
    rest = Math.floor(rest / 26);
  }
  return result;
}

function roman(value: number) {
  const table: Array<[number, string]> = [
    [1000, "m"],
    [900, "cm"],
    [500, "d"],
    [400, "cd"],
    [100, "c"],
    [90, "xc"],
    [50, "l"],
    [40, "xl"],
    [10, "x"],
    [9, "ix"],
    [5, "v"],
    [4, "iv"],
    [1, "i"]
  ];
  let rest = value;
  let result = "";
  for (const [size, symbol] of table) {
    while (rest >= size) {
      result += symbol;
      rest -= size;
    }
  }
  return result;
}

type ListFrame = { env: string; count: number };

/** The marker LaTeX's default classes draw for the current item. */
export function listMarker(stack: ListFrame[]): string {
  const top = stack[stack.length - 1];
  if (top.env === "itemize") {
    const depth = stack.filter((frame) => frame.env === "itemize").length - 1;
    return ["•", "–", "∗", "·"][depth % 4];
  }
  if (top.env === "enumerate") {
    const depth = stack.filter((frame) => frame.env === "enumerate").length - 1;
    const count = top.count;
    return [`${count}.`, `(${alpha(count)})`, `${roman(count)}.`, `${alpha(count, true)}.`][depth % 4];
  }
  return "";
}

const MACRO_DEFINITION = /\\(re|provide)?newcommand\*?\s*\{?\s*(\\[A-Za-z@]+)\s*\}?\s*(?:\[\d\])?\s*(?:\[[^\]]*\])?\s*(?=\{)/g;
const OPERATOR_DEFINITION = /\\DeclareMathOperator(\*?)\s*\{?\s*(\\[A-Za-z@]+)\s*\}?\s*(?=\{)/g;

/** `\newcommand` and `\DeclareMathOperator` definitions, as KaTeX macros. */
export function parseMacros(text: string): Record<string, string> {
  const macros: Record<string, string> = {};
  for (const match of text.matchAll(MACRO_DEFINITION)) {
    const start = (match.index ?? 0) + match[0].length;
    const end = matchGroup(text, start);
    if (end > 0) macros[match[2]] = text.slice(start + 1, end - 1);
  }
  for (const match of text.matchAll(OPERATOR_DEFINITION)) {
    const start = (match.index ?? 0) + match[0].length;
    const end = matchGroup(text, start);
    if (end > 0) {
      macros[match[2]] = `\\operatorname${match[1]}{${text.slice(start + 1, end - 1)}}`;
    }
  }
  return macros;
}

export function scanLatex(text: string): ScanResult {
  const constructs: Construct[] = [];
  let preamble: Preamble | null = null;
  const lists: ListFrame[] = [];
  const length = text.length;
  let index = 0;

  const readEnvName = (from: number): { name: string; end: number } | null => {
    const open = skipSpaces(text, from);
    if (text[open] !== "{") return null;
    const close = text.indexOf("}", open);
    if (close < 0 || close - open > 40) return null;
    return { name: text.slice(open + 1, close).trim(), end: close + 1 };
  };

  while (index < length) {
    const char = text[index];
    if (char === "%") {
      const lineEnd = text.indexOf("\n", index);
      index = lineEnd < 0 ? length : lineEnd;
      continue;
    }
    if (char === "$") {
      if (text[index + 1] === "$") {
        const end = findToken(text, index + 2, "$$");
        if (end >= 0) {
          constructs.push({
            kind: "math",
            display: true,
            from: index,
            to: end + 2,
            tex: stripLabels(text.slice(index + 2, end)),
            editOffset: 2
          });
          index = end + 2;
        } else {
          index += 2;
        }
        continue;
      }
      const end = closingDollar(text, index + 1);
      if (end > index + 1) {
        constructs.push({
          kind: "math",
          display: false,
          from: index,
          to: end + 1,
          tex: text.slice(index + 1, end),
          editOffset: 1
        });
        index = end + 1;
      } else {
        index += 1;
      }
      continue;
    }
    if (char === "~") {
      constructs.push({ kind: "nbsp", from: index, to: index + 1 });
      index += 1;
      continue;
    }
    if (char !== "\\") {
      index += 1;
      continue;
    }
    const next = text[index + 1];
    if (next === undefined) break;
    if (next === "(" || next === "[") {
      const closeToken = next === "(" ? "\\)" : "\\]";
      const end = findToken(text, index + 2, closeToken);
      if (end >= 0) {
        constructs.push({
          kind: "math",
          display: next === "[",
          from: index,
          to: end + 2,
          tex: stripLabels(text.slice(index + 2, end)),
          editOffset: 2
        });
        index = end + 2;
      } else {
        index += 2;
      }
      continue;
    }
    if (!isLetter(text.charCodeAt(index + 1))) {
      index += 2;
      continue;
    }
    let nameEnd = index + 1;
    while (nameEnd < length && isLetter(text.charCodeAt(nameEnd))) nameEnd += 1;
    const name = text.slice(index + 1, nameEnd);

    if (name === "begin" || name === "end") {
      const env = readEnvName(nameEnd);
      if (!env) {
        index = nameEnd;
        continue;
      }
      if (name === "begin") {
        if (env.name === "document") {
          if (!preamble && /\\documentclass/.test(text.slice(0, index))) {
            const lineEnd = text.indexOf("\n", env.end);
            const to = lineEnd < 0 ? length : lineEnd;
            let lines = 1;
            for (let position = 0; position < to; position += 1) if (text[position] === "\n") lines += 1;
            preamble = { from: 0, to, lines };
          }
        } else if (MATH_ENVS[env.name]) {
          const closeToken = `\\end{${env.name}}`;
          const end = text.indexOf(closeToken, env.end);
          if (end >= 0) {
            constructs.push({
              kind: "math",
              display: true,
              from: index,
              to: end + closeToken.length,
              tex: stripLabels(MATH_ENVS[env.name](text.slice(env.end, end))),
              editOffset: env.end - index
            });
            index = end + closeToken.length;
            continue;
          }
        } else if (VERBATIM_ENVS.has(env.name)) {
          const closeToken = `\\end{${env.name}}`;
          const end = text.indexOf(closeToken, env.end);
          index = end < 0 ? length : end + closeToken.length;
          continue;
        } else if (LIST_ENVS.has(env.name)) {
          lists.push({ env: env.name, count: 0 });
          constructs.push({ kind: "envLine", from: index, to: env.end });
        } else if (TEXT_ENVS.has(env.name)) {
          constructs.push({ kind: "envLine", from: index, to: env.end });
        }
      } else if (LIST_ENVS.has(env.name) || TEXT_ENVS.has(env.name)) {
        if (LIST_ENVS.has(env.name) && lists[lists.length - 1]?.env === env.name) lists.pop();
        constructs.push({ kind: "envLine", from: index, to: env.end });
      }
      index = env.end;
      continue;
    }

    if (name === "item" && lists.length > 0) {
      const top = lists[lists.length - 1];
      top.count += 1;
      const after = skipSpaces(text, nameEnd);
      if (text[after] === "[") {
        const end = matchGroup(text, after, "[", "]");
        if (end > 0) {
          constructs.push({
            kind: "item",
            from: index,
            to: skipSpaces(text, end),
            marker: listMarker(lists),
            termFrom: after + 1,
            termTo: end - 1
          });
          index = after + 1;
          continue;
        }
      }
      constructs.push({ kind: "item", from: index, to: after, marker: listMarker(lists) });
      index = after;
      continue;
    }

    const level = HEADINGS[name];
    if (level) {
      let position = skipSpaces(text, nameEnd);
      if (text[position] === "*") position = skipSpaces(text, position + 1);
      if (text[position] === "[") {
        const end = matchGroup(text, position, "[", "]");
        if (end > 0) position = skipSpaces(text, end);
      }
      const end = matchGroup(text, position);
      if (end > 0) {
        constructs.push({ kind: "heading", level, from: index, to: end, contentFrom: position + 1, contentTo: end - 1 });
        index = position + 1;
        continue;
      }
    }

    const style = INLINE[name];
    if (style) {
      const open = skipSpaces(text, nameEnd);
      const end = matchGroup(text, open);
      if (end > 0) {
        constructs.push({ kind: "inline", style, from: index, to: end, contentFrom: open + 1, contentTo: end - 1 });
        index = open + 1;
        continue;
      }
    }

    if (CITES.has(name) || REFS.has(name) || name === "label") {
      let position = skipSpaces(text, nameEnd);
      if (CITES.has(name) && text[position] === "*") position += 1;
      for (let optional = 0; CITES.has(name) && optional < 2 && text[position] === "["; optional += 1) {
        const end = matchGroup(text, position, "[", "]");
        if (end < 0) break;
        position = skipSpaces(text, end);
      }
      const end = matchGroup(text, position);
      if (end > 0) {
        const value = text
          .slice(position + 1, end - 1)
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean)
          .join(", ");
        constructs.push({
          kind: CITES.has(name) ? "cite" : REFS.has(name) ? "ref" : "label",
          from: index,
          to: end,
          text: value,
          editOffset: position + 1 - index
        });
        index = end;
        continue;
      }
    }

    if (name === "href") {
      const urlOpen = skipSpaces(text, nameEnd);
      // `%` is an ordinary character in URLs.
      const urlEnd = matchGroup(text, urlOpen, "{", "}", false);
      const textOpen = urlEnd > 0 ? skipSpaces(text, urlEnd) : -1;
      const textEnd = textOpen > 0 ? matchGroup(text, textOpen) : -1;
      if (textEnd > 0) {
        constructs.push({ kind: "link", from: index, to: textEnd, contentFrom: textOpen + 1, contentTo: textEnd - 1 });
        index = textOpen + 1;
        continue;
      }
    }

    if (name === "url") {
      const open = skipSpaces(text, nameEnd);
      const end = matchGroup(text, open, "{", "}", false);
      if (end > 0) {
        constructs.push({ kind: "link", from: index, to: end, contentFrom: open + 1, contentTo: end - 1 });
        index = end;
        continue;
      }
    }

    index = nameEnd;
  }

  return { constructs, preamble, macros: parseMacros(preamble ? text.slice(0, preamble.to) : text) };
}
