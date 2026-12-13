/**
 * Naskah FSTI: comparison between a revision snapshot and the live workspace,
 * plus the restore plan built from that comparison. Pure functions only; the
 * restore itself goes through the regular write endpoints so the backend keeps
 * enforcing the caller's project role.
 */

export type RevisionDiffRow =
  | { kind: "context" | "add" | "remove"; text: string; oldLine: number | null; newLine: number | null }
  | { kind: "skip"; count: number };

export type RevisionTextDiff = {
  rows: RevisionDiffRow[];
  added: number;
  removed: number;
  /** True when the inputs were too large for a line-level diff. */
  coarse: boolean;
};

export type RevisionFileStatus = "modified" | "removed" | "added" | "unchanged";

export type RevisionFileChange = {
  path: string;
  status: RevisionFileStatus;
  binary: boolean;
};

export type RevisionRestorePlan = {
  documents: { path: string; content: string }[];
  assets: { path: string; contentBase64: string; contentType: string }[];
  /** Files created after the snapshot. Restore keeps them untouched. */
  keptNewerPaths: string[];
};

type RevisionSources = {
  revisionDocs: Record<string, string>;
  revisionAssets: Record<string, string>;
  revisionAssetMeta: Record<string, { contentType: string }>;
  liveDocs: Record<string, string>;
  liveAssets: Record<string, string>;
};

const CONTEXT_LINES = 3;
const MAX_LCS_CELLS = 4_000_000;

function splitLines(text: string) {
  if (text === "") return [];
  const lines = text.split("\n");
  if (lines.at(-1) === "") lines.pop();
  return lines;
}

function has(record: Record<string, unknown>, key: string) {
  return Object.prototype.hasOwnProperty.call(record, key);
}

type RawRow = { kind: "context" | "add" | "remove"; text: string };

function diffMiddle(before: string[], after: string[]): { rows: RawRow[]; coarse: boolean } {
  const rows: RawRow[] = [];
  if (before.length === 0 || after.length === 0 || before.length * after.length > MAX_LCS_CELLS) {
    for (const text of before) rows.push({ kind: "remove", text });
    for (const text of after) rows.push({ kind: "add", text });
    return { rows, coarse: before.length > 0 && after.length > 0 };
  }
  const width = after.length + 1;
  const lengths = new Int32Array((before.length + 1) * width);
  for (let i = before.length - 1; i >= 0; i -= 1) {
    for (let j = after.length - 1; j >= 0; j -= 1) {
      lengths[i * width + j] = before[i] === after[j]
        ? lengths[(i + 1) * width + j + 1] + 1
        : Math.max(lengths[(i + 1) * width + j], lengths[i * width + j + 1]);
    }
  }
  let i = 0;
  let j = 0;
  while (i < before.length || j < after.length) {
    if (i < before.length && j < after.length && before[i] === after[j]) {
      rows.push({ kind: "context", text: before[i] });
      i += 1;
      j += 1;
    } else if (
      i < before.length &&
      (j >= after.length || lengths[(i + 1) * width + j] >= lengths[i * width + j + 1])
    ) {
      rows.push({ kind: "remove", text: before[i] });
      i += 1;
    } else {
      rows.push({ kind: "add", text: after[j] });
      j += 1;
    }
  }
  return { rows, coarse: false };
}

/**
 * Line diff from `beforeText` (the snapshot) to `afterText` (the current
 * version). Unchanged stretches longer than the context window collapse into
 * `skip` rows.
 */
export function diffRevisionText(beforeText: string, afterText: string): RevisionTextDiff {
  const before = splitLines(beforeText);
  const after = splitLines(afterText);
  let prefix = 0;
  while (prefix < before.length && prefix < after.length && before[prefix] === after[prefix]) {
    prefix += 1;
  }
  let suffix = 0;
  while (
    suffix < before.length - prefix &&
    suffix < after.length - prefix &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
  ) {
    suffix += 1;
  }
  const middle = diffMiddle(
    before.slice(prefix, before.length - suffix),
    after.slice(prefix, after.length - suffix)
  );
  const raw: RawRow[] = [
    ...before.slice(0, prefix).map((text) => ({ kind: "context" as const, text })),
    ...middle.rows,
    ...before.slice(before.length - suffix).map((text) => ({ kind: "context" as const, text }))
  ];

  let oldLine = 1;
  let newLine = 1;
  let added = 0;
  let removed = 0;
  const numbered = raw.map((row) => {
    const entry = {
      kind: row.kind,
      text: row.text,
      oldLine: row.kind === "add" ? null : oldLine,
      newLine: row.kind === "remove" ? null : newLine
    };
    if (row.kind !== "add") oldLine += 1;
    if (row.kind !== "remove") newLine += 1;
    if (row.kind === "add") added += 1;
    if (row.kind === "remove") removed += 1;
    return entry;
  });

  const keep = numbered.map(() => false);
  numbered.forEach((row, index) => {
    if (row.kind === "context") return;
    const from = Math.max(0, index - CONTEXT_LINES);
    const to = Math.min(numbered.length - 1, index + CONTEXT_LINES);
    for (let k = from; k <= to; k += 1) keep[k] = true;
  });
  const rows: RevisionDiffRow[] = [];
  let skipped = 0;
  numbered.forEach((row, index) => {
    if (keep[index]) {
      if (skipped > 0) rows.push({ kind: "skip", count: skipped });
      skipped = 0;
      rows.push(row);
    } else {
      skipped += 1;
    }
  });
  if (skipped > 0) rows.push({ kind: "skip", count: skipped });
  return { rows, added, removed, coarse: middle.coarse };
}

/** Every file that differs between the snapshot and the live workspace. */
export function compareRevisionFiles(sources: RevisionSources): RevisionFileChange[] {
  const paths = new Set([
    ...Object.keys(sources.revisionDocs),
    ...Object.keys(sources.revisionAssets),
    ...Object.keys(sources.liveDocs),
    ...Object.keys(sources.liveAssets)
  ]);
  const changes: RevisionFileChange[] = [];
  for (const path of paths) {
    const binary = !has(sources.revisionDocs, path) && !has(sources.liveDocs, path);
    const inRevision = has(sources.revisionDocs, path) || has(sources.revisionAssets, path);
    const inLive = has(sources.liveDocs, path) || has(sources.liveAssets, path);
    let status: RevisionFileStatus;
    if (inRevision && !inLive) status = "removed";
    else if (!inRevision && inLive) status = "added";
    else if (has(sources.revisionDocs, path) && has(sources.liveDocs, path)) {
      status = sources.revisionDocs[path] === sources.liveDocs[path] ? "unchanged" : "modified";
    } else if (has(sources.revisionAssets, path) && has(sources.liveAssets, path)) {
      status = sources.revisionAssets[path] === sources.liveAssets[path] ? "unchanged" : "modified";
    } else {
      // A text file in one version and a binary file in the other.
      status = "modified";
    }
    changes.push({ path, status, binary });
  }
  return changes.sort((left, right) => left.path.localeCompare(right.path));
}

/**
 * Writes needed to bring the live workspace back to the snapshot. With `path`
 * only that file is restored. Files created after the snapshot are never
 * deleted; they are reported in `keptNewerPaths` instead.
 */
export function planRevisionRestore(
  sources: RevisionSources,
  path: string | null = null
): RevisionRestorePlan {
  const plan: RevisionRestorePlan = { documents: [], assets: [], keptNewerPaths: [] };
  for (const change of compareRevisionFiles(sources)) {
    if (path !== null && change.path !== path) continue;
    if (change.status === "added") {
      plan.keptNewerPaths.push(change.path);
      continue;
    }
    if (change.status === "unchanged") continue;
    if (has(sources.revisionDocs, change.path)) {
      plan.documents.push({ path: change.path, content: sources.revisionDocs[change.path] });
    } else if (has(sources.revisionAssets, change.path)) {
      plan.assets.push({
        path: change.path,
        contentBase64: sources.revisionAssets[change.path],
        contentType:
          sources.revisionAssetMeta[change.path]?.contentType || "application/octet-stream"
      });
    }
  }
  return plan;
}
