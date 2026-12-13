import { tex2typst } from "tex2typst";

/**
 * Naskah FSTI: converts a pasted LaTeX snippet to Typst.
 *
 * Math goes through tex2typst. Outside math only a small, fixed set of common
 * commands is translated; anything else is kept as written and reported, so a
 * conversion never drops text silently. This is a helper for snippets, not a
 * whole-project converter.
 */

export type ConversionWarning =
  | { kind: "unknownCommand"; command: string }
  | { kind: "unknownEnvironment"; environment: string }
  | { kind: "mathError"; source: string; message: string }
  | { kind: "imageOptions" };

export type ConversionResult = { output: string; warnings: ConversionWarning[]; mathOnly: boolean };

const DISPLAY_MATH_ENVIRONMENTS = new Set([
  "equation",
  "equation*",
  "align",
  "align*",
  "gather",
  "gather*",
  "multline",
  "multline*",
  "displaymath",
  "eqnarray",
  "eqnarray*"
]);

const HEADINGS: Record<string, string> = {
  chapter: "=",
  section: "=",
  subsection: "==",
  subsubsection: "===",
  paragraph: "===="
};

const ESCAPES: Record<string, string> = {
  "%": "%",
  "&": "&",
  _: "\\_",
  "#": "\\#",
  $: "\\$",
  "{": "{",
  "}": "}",
  " ": " ",
  ",": "\u2009",
  "@": "\\@"
};

const NAMED_TEXT: Record<string, string> = {
  LaTeX: "LaTeX",
  TeX: "TeX",
  ldots: "…",
  dots: "…",
  textendash: "–",
  textemdash: "—",
  quad: "  ",
  qquad: "    ",
  noindent: "",
  centering: "",
  newline: "\\\n",
  linebreak: "\\\n",
  par: "\n\n",
  newpage: "#pagebreak()",
  clearpage: "#pagebreak()",
  maketitle: "",
  today: "#datetime.today().display()",
  hline: "",
  toprule: "",
  midrule: "",
  bottomrule: "",
  tableofcontents: "#outline()",
  item: ""
};

const IGNORED_WITH_ARGUMENT = new Set(["vspace", "hspace", "vspace*", "hspace*", "usepackage", "documentclass"]);

class Converter {
  readonly warnings: ConversionWarning[] = [];
  private readonly seen = new Set<string>();

  warn(warning: ConversionWarning) {
    const key = JSON.stringify(warning);
    if (this.seen.has(key)) return;
    this.seen.add(key);
    this.warnings.push(warning);
  }

  math(source: string): { body: string; label: string | null } {
    let label: string | null = null;
    const cleaned = source
      .replace(/\\label\s*\{([^}]*)\}/g, (_match, name: string) => {
        label = label ?? name.trim();
        return " ";
      })
      .replace(/\\(?:tag\*?)\s*\{[^}]*\}/g, " ")
      .replace(/\\(?:nonumber|notag)\b/g, " ")
      .trim();
    if (!cleaned) return { body: "", label };
    try {
      return { body: tex2typst(cleaned, { nonStrict: false }), label };
    } catch (strictError) {
      const message = strictError instanceof Error ? strictError.message : String(strictError);
      const unknown = /Unknown token: \\([A-Za-z]+)/.exec(message);
      try {
        const body = tex2typst(cleaned);
        if (unknown) this.warn({ kind: "unknownCommand", command: `\\${unknown[1]}` });
        else this.warn({ kind: "mathError", source: cleaned, message });
        return { body, label };
      } catch (error) {
        this.warn({
          kind: "mathError",
          source: cleaned,
          message: error instanceof Error ? error.message : String(error)
        });
        return { body: `/* ${cleaned.replace(/\*\//g, "* /")} */`, label };
      }
    }
  }

  displayMath(source: string) {
    const { body, label } = this.math(source);
    return `$ ${body} $${label ? ` <${label}>` : ""}`;
  }
}

function readGroup(source: string, start: number, open = "{", close = "}"): { content: string; end: number } | null {
  let index = start;
  while (index < source.length && /\s/.test(source.charAt(index)) && source.charAt(index) !== "\n") index += 1;
  if (source.charAt(index) !== open) return null;
  let depth = 0;
  for (let cursor = index; cursor < source.length; cursor += 1) {
    const char = source.charAt(cursor);
    if (char === "\\") {
      cursor += 1;
      continue;
    }
    if (char === open) depth += 1;
    else if (char === close) {
      depth -= 1;
      if (depth === 0) return { content: source.slice(index + 1, cursor), end: cursor + 1 };
    }
  }
  return null;
}

function readCommandName(source: string, start: number): { name: string; end: number } {
  const letters = /^[A-Za-z]+\*?/.exec(source.slice(start));
  if (letters) return { name: letters[0], end: start + letters[0].length };
  return { name: source.charAt(start), end: start + 1 };
}

function findEnvironmentEnd(source: string, name: string, start: number): { body: string; end: number } | null {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`\\\\(begin|end)\\s*\\{${escaped}\\}`, "g");
  pattern.lastIndex = start;
  let depth = 1;
  for (let match = pattern.exec(source); match; match = pattern.exec(source)) {
    depth += match[1] === "begin" ? 1 : -1;
    if (depth === 0) return { body: source.slice(start, match.index), end: match.index + match[0].length };
  }
  return null;
}

function findClosing(source: string, delimiter: string, start: number): number {
  for (let index = start; index < source.length; index += 1) {
    if (source.charAt(index) === "\\") {
      if (source.startsWith(delimiter, index)) return index;
      index += 1;
      continue;
    }
    if (source.startsWith(delimiter, index)) return index;
  }
  return -1;
}

function cleanLabel(name: string) {
  return name.trim().replace(/\s+/g, "-");
}

/** Splits a list body at its own \item markers, not those of nested lists. */
function splitTopLevelItems(body: string): string[] {
  const parts: string[] = [];
  const pattern = /\\(begin|end)\s*\{[^}]*\}|\\item(?![A-Za-z])/g;
  let depth = 0;
  let last = 0;
  for (let match = pattern.exec(body); match; match = pattern.exec(body)) {
    if (match[1] === "begin") depth += 1;
    else if (match[1] === "end") depth -= 1;
    else if (depth === 0) {
      parts.push(body.slice(last, match.index));
      last = match.index + match[0].length;
    }
  }
  parts.push(body.slice(last));
  return parts;
}

function convertList(converter: Converter, body: string, marker: string, depth: number): string {
  const indent = "  ".repeat(depth);
  const items = splitTopLevelItems(body);
  const lead = items.shift() ?? "";
  const lines: string[] = [];
  if (lead.trim()) lines.push(convertText(converter, lead, depth).trim());
  for (const item of items) {
    let text = item;
    let customLabel: string | null = null;
    const option = readGroup(text, 0, "[", "]");
    if (option) {
      customLabel = option.content;
      text = text.slice(option.end);
    }
    // Blank lines would end the list item in Typst.
    const converted = convertText(converter, text, depth + 1).trim().replace(/\n[ \t]*\n+/g, "\n");
    const prefix = customLabel !== null ? `/ ${convertText(converter, customLabel, depth).trim()}:` : marker;
    lines.push(`${indent}${prefix} ${converted}`);
  }
  return `\n${lines.join("\n")}\n`;
}

function convertText(converter: Converter, source: string, depth = 0): string {
  let output = "";
  let index = 0;
  const atLineStart = () => output.length === 0 || output.endsWith("\n");

  while (index < source.length) {
    const char = source.charAt(index);

    if (char === "%") {
      const lineEnd = source.indexOf("\n", index);
      const comment = source.slice(index + 1, lineEnd === -1 ? source.length : lineEnd).trim();
      output += comment ? `// ${comment}` : "";
      index = lineEnd === -1 ? source.length : lineEnd;
      continue;
    }

    if (char === "$") {
      const display = source.startsWith("$$", index);
      const delimiter = display ? "$$" : "$";
      const close = findClosing(source, delimiter, index + delimiter.length);
      if (close !== -1) {
        const inner = source.slice(index + delimiter.length, close);
        output += display ? converter.displayMath(inner) : `$${converter.math(inner).body}$`;
        index = close + delimiter.length;
        continue;
      }
    }

    if (char === "`" && source.startsWith("``", index)) {
      const close = source.indexOf("''", index + 2);
      if (close !== -1) {
        output += `"${convertText(converter, source.slice(index + 2, close), depth)}"`;
        index = close + 2;
        continue;
      }
    }

    if (char === "*" || char === "<" || char === "@" || char === "#") {
      output += `\\${char}`;
      index += 1;
      continue;
    }

    if ((char === "=" || char === "+" || char === "-") && atLineStart() && source.charAt(index + 1) === " ") {
      output += `\\${char}`;
      index += 1;
      continue;
    }

    if (char === "{" || char === "}") {
      index += 1;
      continue;
    }

    if (char !== "\\") {
      output += char;
      index += 1;
      continue;
    }

    // Backslash commands.
    if (source.startsWith("\\[", index)) {
      const close = findClosing(source, "\\]", index + 2);
      if (close !== -1) {
        output += converter.displayMath(source.slice(index + 2, close));
        index = close + 2;
        continue;
      }
    }
    if (source.startsWith("\\(", index)) {
      const close = findClosing(source, "\\)", index + 2);
      if (close !== -1) {
        output += `$${converter.math(source.slice(index + 2, close)).body}$`;
        index = close + 2;
        continue;
      }
    }
    if (source.startsWith("\\\\", index)) {
      output += "\\\n";
      index += 2;
      while (source.charAt(index) === "\n" || source.charAt(index) === " ") index += 1;
      continue;
    }

    const { name, end } = readCommandName(source, index + 1);
    const bare = name.replace(/\*$/, "");

    if (name.length === 1 && Object.prototype.hasOwnProperty.call(ESCAPES, name)) {
      output += ESCAPES[name];
      index = end;
      continue;
    }

    if (name === "begin") {
      const group = readGroup(source, end);
      if (!group) {
        output += "\\begin";
        index = end;
        continue;
      }
      const environment = group.content.trim();
      const closing = findEnvironmentEnd(source, environment, group.end);
      if (!closing) {
        converter.warn({ kind: "unknownEnvironment", environment });
        output += source.slice(index, group.end);
        index = group.end;
        continue;
      }
      let body = closing.body;
      if (DISPLAY_MATH_ENVIRONMENTS.has(environment)) {
        if (environment.startsWith("eqnarray")) body = body.replace(/&\s*=\s*&/g, "&=");
        // Multi-line environments become one aligned block.
        if (/&|\\\\/.test(body)) body = `\\begin{aligned}${body}\\end{aligned}`;
        output += converter.displayMath(body);
      } else if (environment === "itemize") {
        output += convertList(converter, body, "-", depth);
      } else if (environment === "enumerate") {
        output += convertList(converter, body, "+", depth);
      } else if (environment === "description") {
        output += convertList(converter, body, "-", depth);
      } else if (environment === "center") {
        output += `#align(center)[${convertText(converter, body, depth).trim()}]`;
      } else if (environment === "quote" || environment === "quotation") {
        output += `#quote(block: true)[${convertText(converter, body, depth).trim()}]`;
      } else if (environment === "verbatim") {
        output += `\`\`\`\n${body.replace(/^\n/, "")}\`\`\``;
      } else if (environment === "abstract") {
        output += convertText(converter, body, depth).trim();
      } else if (environment === "document") {
        output += convertText(converter, body, depth);
      } else {
        converter.warn({ kind: "unknownEnvironment", environment });
        output += source.slice(index, closing.end);
      }
      index = closing.end;
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(HEADINGS, bare)) {
      let cursor = end;
      const option = readGroup(source, cursor, "[", "]");
      if (option) cursor = option.end;
      const group = readGroup(source, cursor);
      if (group) {
        if (!atLineStart()) output += "\n";
        output += `${HEADINGS[bare]} ${convertText(converter, group.content, depth).trim()}`;
        index = group.end;
        continue;
      }
    }

    const wrappers: Record<string, (inner: string) => string> = {
      textbf: (inner) => `*${inner}*`,
      bf: (inner) => `*${inner}*`,
      textit: (inner) => `_${inner}_`,
      emph: (inner) => `_${inner}_`,
      textsl: (inner) => `_${inner}_`,
      underline: (inner) => `#underline[${inner}]`,
      textsc: (inner) => `#smallcaps[${inner}]`,
      textsuperscript: (inner) => `#super[${inner}]`,
      textsubscript: (inner) => `#sub[${inner}]`,
      footnote: (inner) => `#footnote[${inner}]`,
      caption: (inner) => `/* caption: */ ${inner}`,
      mbox: (inner) => inner,
      text: (inner) => inner,
      textrm: (inner) => inner,
      textnormal: (inner) => inner
    };
    if (Object.prototype.hasOwnProperty.call(wrappers, bare)) {
      const group = readGroup(source, end);
      if (group) {
        output += wrappers[bare](convertText(converter, group.content, depth));
        index = group.end;
        continue;
      }
    }

    if (bare === "texttt" || bare === "verb") {
      const group = readGroup(source, end);
      if (group) {
        output += `\`${group.content}\``;
        index = group.end;
        continue;
      }
    }

    if (["cite", "citep", "citet", "parencite", "textcite", "autocite"].includes(bare)) {
      let cursor = end;
      for (let option = readGroup(source, cursor, "[", "]"); option; option = readGroup(source, cursor, "[", "]")) {
        cursor = option.end;
      }
      const group = readGroup(source, cursor);
      if (group) {
        output += group.content
          .split(",")
          .map((key) => key.trim())
          .filter(Boolean)
          .map((key) => `@${key}`)
          .join(" ");
        index = group.end;
        continue;
      }
    }

    if (["ref", "eqref", "autoref", "cref", "Cref", "pageref"].includes(bare)) {
      const group = readGroup(source, end);
      if (group) {
        output += `@${cleanLabel(group.content)}`;
        index = group.end;
        continue;
      }
    }

    if (bare === "label") {
      const group = readGroup(source, end);
      if (group) {
        output += `<${cleanLabel(group.content)}>`;
        index = group.end;
        continue;
      }
    }

    if (bare === "url") {
      const group = readGroup(source, end);
      if (group) {
        output += `#link("${group.content.replace(/"/g, '\\"')}")`;
        index = group.end;
        continue;
      }
    }

    if (bare === "href") {
      const target = readGroup(source, end);
      const label = target ? readGroup(source, target.end) : null;
      if (target && label) {
        output += `#link("${target.content.replace(/"/g, '\\"')}")[${convertText(converter, label.content, depth)}]`;
        index = label.end;
        continue;
      }
    }

    if (bare === "includegraphics") {
      let cursor = end;
      const option = readGroup(source, cursor, "[", "]");
      if (option) {
        cursor = option.end;
        converter.warn({ kind: "imageOptions" });
      }
      const group = readGroup(source, cursor);
      if (group) {
        output += `#image("${group.content.trim().replace(/"/g, '\\"')}")`;
        index = group.end;
        continue;
      }
    }

    if (IGNORED_WITH_ARGUMENT.has(name) || IGNORED_WITH_ARGUMENT.has(bare)) {
      let cursor = end;
      const option = readGroup(source, cursor, "[", "]");
      if (option) cursor = option.end;
      const group = readGroup(source, cursor);
      index = group ? group.end : cursor;
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(NAMED_TEXT, bare)) {
      output += NAMED_TEXT[bare];
      index = end;
      // A control word swallows the following space in LaTeX.
      if (/^[A-Za-z]/.test(name) && source.charAt(index) === " " && NAMED_TEXT[bare] === "") index += 1;
      continue;
    }

    converter.warn({ kind: "unknownCommand", command: `\\${name}` });
    // Keep the command and its arguments exactly as written.
    let cursor = end;
    if (/^[A-Za-z]/.test(name)) {
      for (;;) {
        const group = readGroup(source, cursor, "[", "]") ?? readGroup(source, cursor);
        if (!group) break;
        cursor = group.end;
      }
    }
    output += source.slice(index, cursor);
    index = cursor;
  }
  return output;
}

const TEXT_MARKERS = /\$|\\\[|\\\(|\\begin\s*\{|\\(?:section|subsection|chapter|textbf|textit|emph|cite|ref|item|label|footnote|url|href|includegraphics|par)\b|%/;

/**
 * Converts a LaTeX snippet. Input without any text-mode markers is treated as
 * a bare formula and returned as display math.
 */
export function convertLatexToTypst(input: string): ConversionResult {
  const converter = new Converter();
  const source = input.replace(/\r\n?/g, "\n");
  if (!source.trim()) return { output: "", warnings: [], mathOnly: false };
  if (!TEXT_MARKERS.test(source) && /\\[A-Za-z]|[\^_]/.test(source)) {
    return { output: converter.displayMath(source.trim()), warnings: converter.warnings, mathOnly: true };
  }
  const output = convertText(converter, source)
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { output, warnings: converter.warnings, mathOnly: false };
}
