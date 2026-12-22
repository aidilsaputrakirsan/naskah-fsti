// SyncTeX reader for LaTeX previews (Naskah FSTI).
//
// BusyTeX runs pdflatex/xelatex with -synctex=1 and returns main.synctex.gz.
// This module decompresses and parses it, then answers the two questions the
// workspace asks: "which source line produced this point of the PDF?" and
// "where in the PDF did this source line end up?".
//
// Format reference: synctex_parser.c in TeX Live. Records used here:
//   Input:<tag>:<path>                    file table (may appear anywhere)
//   Unit / Magnification / X Offset / Y Offset   coordinate scaling
//   {<page>  ...  }<page>                 page content
//   ( h      <tag>,<line>[,<col>]:<h>,<v>:<W>,<H>,<D>   horizontal boxes (lines)
//   [ v      same shape, vertical boxes: skipped, they span whole pages and
//            are attributed to whichever file TeX happened to be reading
//   x $ g    <tag>,<line>[,<col>]:<h>,<v>              points
//   k        <tag>,<line>[,<col>]:<h>,<v>:<W>          kerns
// Coordinates are TeX scaled points from the page's top-left corner, with v
// growing downwards. They are converted to PDF points (1/72 in), the unit the
// preview uses for each page (pdf.js viewport at scale 1).

/** Directory BusyTeX copies the project into inside its WASM file system. */
export const BUSYTEX_PROJECT_DIR = "/home/web_user/project_dir";

const SCALED_POINTS_PER_BIG_POINT = 65781.76; // 65536 sp/pt * 72.27/72

const KIND_BOX = 1; // ( h: a line of text with width, height, depth
const KIND_POINT = 2; // x $: a character or math position
const KIND_SPACE = 3; // g k: glue and kerns, often at a paragraph's end line

type PageRecords = {
  kind: number[];
  tag: number[];
  line: number[];
  x: number[];
  y: number[];
  w: number[];
  h: number[];
  d: number[];
};

export type SynctexDocument = {
  /** Project-relative source path for each input tag; absent for TeX Live files. */
  inputs: Map<number, string>;
  pages: PageRecords[];
};

export type SynctexSourceLocation = { path: string; line: number };
export type SynctexPdfPosition = { pageOffset: number; x: number; y: number };

function emptyPage(): PageRecords {
  return { kind: [], tag: [], line: [], x: [], y: [], w: [], h: [], d: [] };
}

function normalizeSegments(path: string): string | null {
  const out: string[] = [];
  for (const segment of path.split("/")) {
    if (segment === "" || segment === ".") continue;
    if (segment === "..") {
      if (out.length === 0) return null;
      out.pop();
      continue;
    }
    out.push(segment);
  }
  return out.length ? out.join("/") : null;
}

/**
 * Maps a path recorded by TeX to a project-relative path, or null for files
 * outside the project (TeX Live classes, packages, fonts).
 */
export function projectPathFromSynctex(recorded: string, entryFilePath: string): string | null {
  const raw = recorded.trim();
  if (!raw) return null;
  if (raw.startsWith(`${BUSYTEX_PROJECT_DIR}/`)) {
    return normalizeSegments(raw.slice(BUSYTEX_PROJECT_DIR.length + 1));
  }
  if (raw.startsWith("/")) return null;
  const entryDir = entryFilePath.includes("/") ? entryFilePath.slice(0, entryFilePath.lastIndexOf("/")) : "";
  return normalizeSegments(entryDir ? `${entryDir}/${raw}` : raw);
}

/** Decompresses a .synctex.gz payload; plain text payloads pass through. */
export async function decodeSynctex(bytes: Uint8Array): Promise<string> {
  const gzipped = bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
  if (!gzipped) return new TextDecoder().decode(bytes);
  const body = new Response(new Uint8Array(bytes)).body;
  if (!body) return "";
  return new Response(body.pipeThrough(new DecompressionStream("gzip"))).text();
}

function parseHeaderNumber(line: string, prefix: string): number | null {
  if (!line.startsWith(prefix)) return null;
  const value = Number(line.slice(prefix.length));
  return Number.isFinite(value) ? value : null;
}

/** Parses SyncTeX text. Lines it does not understand are skipped. */
export function parseSynctex(text: string, entryFilePath: string): SynctexDocument {
  const inputs = new Map<number, string>();
  const pages: PageRecords[] = [];
  let unit = 1;
  let magnification = 1000;
  let xOffset = 0;
  let yOffset = 0;
  let scale = 1 / SCALED_POINTS_PER_BIG_POINT;
  let current: PageRecords | null = null;

  const lines = text.split("\n");
  for (const rawLine of lines) {
    const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
    if (!line) continue;
    const first = line[0];

    if (first === "I" && line.startsWith("Input:")) {
      const rest = line.slice(6);
      const colon = rest.indexOf(":");
      if (colon > 0) {
        const tag = Number(rest.slice(0, colon));
        const path = projectPathFromSynctex(rest.slice(colon + 1), entryFilePath);
        if (Number.isInteger(tag) && path) inputs.set(tag, path);
      }
      continue;
    }
    if (current === null) {
      const u = parseHeaderNumber(line, "Unit:");
      if (u !== null) unit = u;
      const m = parseHeaderNumber(line, "Magnification:");
      if (m !== null) magnification = m;
      const xo = parseHeaderNumber(line, "X Offset:");
      if (xo !== null) xOffset = xo;
      const yo = parseHeaderNumber(line, "Y Offset:");
      if (yo !== null) yOffset = yo;
      scale = (unit * (magnification / 1000)) / SCALED_POINTS_PER_BIG_POINT;
    }
    if (first === "{") {
      current = emptyPage();
      continue;
    }
    if (first === "}") {
      if (current) pages.push(current);
      current = null;
      continue;
    }
    if (!current) continue;

    const kind =
      first === "(" || first === "h"
        ? KIND_BOX
        : first === "x" || first === "$"
          ? KIND_POINT
          : first === "g" || first === "k"
            ? KIND_SPACE
            : 0;
    if (!kind) continue;

    const parts = line.slice(1).split(":");
    if (parts.length < 2) continue;
    const link = parts[0].split(",");
    const tag = Number(link[0]);
    const sourceLine = Number(link[1]);
    const position = parts[1].split(",");
    const hRaw = Number(position[0]);
    const vRaw = Number(position[1]);
    if (!Number.isFinite(tag) || !Number.isFinite(sourceLine) || !Number.isFinite(hRaw) || !Number.isFinite(vRaw)) {
      continue;
    }
    let width = 0;
    let height = 0;
    let depth = 0;
    if (kind === KIND_BOX && parts[2]) {
      const size = parts[2].split(",");
      width = Number(size[0]) || 0;
      height = Number(size[1]) || 0;
      depth = Number(size[2]) || 0;
    } else if (first === "k" && parts[2]) {
      width = Number(parts[2]) || 0;
    }
    current.kind.push(kind);
    current.tag.push(tag);
    current.line.push(sourceLine);
    current.x.push((hRaw + xOffset) * scale);
    current.y.push((vRaw + yOffset) * scale);
    current.w.push(Math.abs(width) * scale);
    current.h.push(height * scale);
    current.d.push(depth * scale);
  }
  return { inputs, pages };
}

/** Spacing records lose ties against characters on the same line. */
const SPACE_PENALTY = 6;
/** Larger than any line width, so box-echo records only win when alone. */
const BOX_ECHO_PENALTY = 10_000;

/**
 * PDF point → source line. Like synctex's edit query: find the line (hbox)
 * under the point, or the nearest one, then the text record inside it closest
 * to the point. A line box itself is attributed to where its paragraph ended
 * (for example an \input on the next line), so its own tag is only a fallback.
 */
export function synctexToSource(
  document: SynctexDocument,
  position: SynctexPdfPosition
): SynctexSourceLocation | null {
  const page = document.pages[position.pageOffset];
  if (!page) return null;
  const usable = (i: number) => page.line[i] > 0 && document.inputs.has(page.tag[i]);
  const top = (i: number) => page.y[i] - page.h[i];
  const bottom = (i: number) => page.y[i] + page.d[i];

  // The line under the point; otherwise the nearest line, vertical distance first.
  let boxIndex = -1;
  let boxScore = Infinity;
  for (let i = 0; i < page.kind.length; i += 1) {
    if (page.kind[i] !== KIND_BOX || page.w[i] <= 0) continue;
    const left = page.x[i];
    const right = left + page.w[i];
    const dx = position.x < left ? left - position.x : position.x > right ? position.x - right : 0;
    const dy = position.y < top(i) ? top(i) - position.y : position.y > bottom(i) ? position.y - bottom(i) : 0;
    // Inside boxes compete by area (innermost wins); outside ones by distance.
    const score = dx === 0 && dy === 0 ? -1 / (page.w[i] * Math.max(1, bottom(i) - top(i))) : dy * 4 + dx;
    if (score < boxScore) {
      boxScore = score;
      boxIndex = i;
    }
  }

  let index = -1;
  if (boxIndex >= 0) {
    const left = page.x[boxIndex];
    const right = left + page.w[boxIndex];
    const x = Math.min(right, Math.max(left, position.x));
    // pdfTeX gives a line's first records the line box's own source line
    // (where the paragraph ended, often a blank line). Those lose to records
    // from any other line in the same box.
    const boxTag = page.tag[boxIndex];
    const boxLine = page.line[boxIndex];
    let best = Infinity;
    for (let i = 0; i < page.kind.length; i += 1) {
      if (page.kind[i] === KIND_BOX || !usable(i)) continue;
      if (page.y[i] < top(boxIndex) || page.y[i] > bottom(boxIndex)) continue;
      if (page.x[i] < left || page.x[i] > right) continue;
      const echoesBox = page.tag[i] === boxTag && page.line[i] === boxLine;
      const score =
        Math.abs(page.x[i] - x) +
        (page.kind[i] === KIND_SPACE ? SPACE_PENALTY : 0) +
        (echoesBox ? BOX_ECHO_PENALTY : 0);
      if (score < best) {
        best = score;
        index = i;
      }
    }
    if (index < 0 && usable(boxIndex)) index = boxIndex;
  }

  if (index < 0) {
    // No line boxes at all: nearest text record.
    let nearest = Infinity;
    for (let i = 0; i < page.kind.length; i += 1) {
      if (!usable(i)) continue;
      const dx = Math.abs(page.x[i] - position.x);
      const dy = Math.abs(page.y[i] - position.y);
      const distance = dy * 4 + dx;
      if (distance < nearest) {
        nearest = distance;
        index = i;
      }
    }
  }
  if (index < 0) return null;
  const path = document.inputs.get(page.tag[index]);
  return path ? { path, line: page.line[index] } : null;
}

/**
 * Source line → PDF point. Uses the exact line when TeX recorded it, otherwise
 * the closest recorded line after it (then before it) in the same file.
 */
export function sourceToSynctex(
  document: SynctexDocument,
  location: SynctexSourceLocation
): SynctexPdfPosition | null {
  const tags = new Set<number>();
  for (const [tag, path] of document.inputs) {
    if (path === location.path) tags.add(tag);
  }
  if (tags.size === 0) return null;
  let best: { line: number; pageOffset: number; index: number } | null = null;
  const better = (line: number) => {
    if (!best) return true;
    const candidateAfter = line >= location.line;
    const bestAfter = best.line >= location.line;
    if (candidateAfter !== bestAfter) return candidateAfter;
    return Math.abs(line - location.line) < Math.abs(best.line - location.line);
  };
  for (let pageOffset = 0; pageOffset < document.pages.length; pageOffset += 1) {
    const page = document.pages[pageOffset];
    for (let i = 0; i < page.kind.length; i += 1) {
      if (!tags.has(page.tag[i]) || page.line[i] <= 0) continue;
      const line = page.line[i];
      if (line === location.line) {
        return {
          pageOffset,
          x: page.x[i],
          y: Math.max(0, page.y[i] - page.h[i])
        };
      }
      if (better(line)) best = { line, pageOffset, index: i };
    }
  }
  if (!best) return null;
  const found = best as { line: number; pageOffset: number; index: number };
  const page = document.pages[found.pageOffset];
  return {
    pageOffset: found.pageOffset,
    x: page.x[found.index],
    y: Math.max(0, page.y[found.index] - page.h[found.index])
  };
}
