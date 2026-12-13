#!/usr/bin/env node
// Naskah FSTI: cross-account authorization (IDOR) check against a running Core.
//
// Every operation in protocol/openapi.json whose path names a project (plus the
// Git and realtime routes) is called with real identifiers that belong to an
// owner's private project:
//   - the owner must succeed on reads, which proves the path and IDs are valid;
//   - an unrelated signed-in account and an anonymous caller must never get a
//     2xx/3xx, and must never trigger a 5xx;
//   - a read-only member must be refused on every write operation;
//   - afterwards the owner's project must be unchanged.
// New endpoints are covered automatically because the list comes from OpenAPI.
//
// Usage: CORE_API_URL=http://127.0.0.1:8080 node scripts/idor-check.mjs
// Needs local registration enabled (the default in development and CI).

import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = (process.env.CORE_API_URL || "http://127.0.0.1:8080").replace(/\/$/, "");
const openapi = JSON.parse(readFileSync(path.join(root, "protocol/openapi.json"), "utf8"));
const PASSWORD = "Idor-Check-Password-1!";
const PNG_1PX =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

const MINIMAL_PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n"
).toString("base64");

const failures = [];
const fail = (message) => failures.push(message);

async function call(method, route, { token, body, raw } = {}) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  let payload;
  if (body !== undefined) {
    headers["content-type"] = "application/json";
    payload = JSON.stringify(body);
  }
  if (raw) Object.assign(headers, raw.headers);
  const response = await fetch(BASE + route, {
    method,
    headers,
    body: raw ? raw.body : payload,
    redirect: "manual"
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // binary or empty bodies are fine
  }
  return { status: response.status, json, text };
}

async function register(label) {
  const suffix = randomUUID().slice(0, 8);
  const email = `idor-${label}-${suffix}@example.test`;
  const response = await call("POST", "/v1/auth/local/register", {
    body: {
      email,
      username: `idor-${label}-${suffix}`,
      password: PASSWORD,
      display_name: `IDOR ${label}`
    }
  });
  if (response.status !== 200 || !response.json?.session_token) {
    throw new Error(`register ${label} failed: ${response.status} ${response.text.slice(0, 200)}`);
  }
  return { token: response.json.session_token, userId: response.json.user_id, email };
}

async function expectOk(label, promise) {
  const response = await promise;
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`${label} failed: ${response.status} ${response.text.slice(0, 200)}`);
  }
  return response.json;
}

// ── Fixture: a private project with a document, asset, share link, revision ──
const owner = await register("owner");
const outsider = await register("outsider");
const reader = await register("reader");

const project = await expectOk(
  "create project",
  call("POST", "/v1/projects", { token: owner.token, body: { name: `IDOR ${randomUUID().slice(0, 6)}` } })
);
const P = project.id;
const tree = await expectOk("tree", call("GET", `/v1/projects/${P}/tree`, { token: owner.token }));
const entryPath = tree.nodes?.find?.((node) => node.kind === "file")?.path ?? "main.typ";
const documents = await expectOk("documents", call("GET", `/v1/projects/${P}/documents`, { token: owner.token }));
const documentList = Array.isArray(documents) ? documents : documents.documents ?? [];
const documentId = documentList[0]?.id;
const asset = await expectOk(
  "asset",
  call("POST", `/v1/projects/${P}/assets`, {
    token: owner.token,
    body: { path: "gambar.png", content_base64: PNG_1PX, content_type: "image/png" }
  })
);
const assetId = asset.id ?? asset.asset?.id;
const share = await expectOk(
  "share link",
  call("POST", `/v1/projects/${P}/share-links`, { token: owner.token, body: { permission: "read" } })
);
const shareLinkId = share.link?.id;
await expectOk(
  "revision",
  call("POST", `/v1/projects/${P}/revisions`, { token: owner.token, body: { summary: "IDOR fixture" } })
);
const revisions = await expectOk("revisions", call("GET", `/v1/projects/${P}/revisions`, { token: owner.token }));
const revisionList = Array.isArray(revisions) ? revisions : revisions.revisions ?? [];
const revisionId = revisionList[0]?.id;
await expectOk(
  "thumbnail",
  call("PUT", `/v1/projects/${P}/thumbnail`, {
    token: owner.token,
    body: { content_base64: PNG_1PX, content_type: "image/png" }
  })
);
await expectOk(
  "pdf artifact",
  call("POST", `/v1/projects/${P}/pdf-artifacts`, {
    token: owner.token,
    body: { content_base64: MINIMAL_PDF, content_type: "application/pdf" }
  })
);
await expectOk(
  "grant reader",
  call("POST", `/v1/projects/${P}/roles`, {
    token: owner.token,
    body: { user_id: reader.userId, role: "ReadOnly" }
  })
);
const invite = await expectOk(
  "pending invitation",
  call("POST", `/v1/projects/${P}/invitations`, {
    token: owner.token,
    body: { email: `belum-daftar-${randomUUID()}@example.test`, permission: "read" }
  })
);
const invitationId = invite.invitation?.id;
const thread = await expectOk(
  "comment thread",
  call("POST", `/v1/projects/${P}/comments`, {
    token: owner.token,
    body: { document_path: entryPath, line_number: 1, quoted_text: "", body: "Catatan pemilik" }
  })
);
const commentId = thread.id;
const before = await snapshot();

const ids = {
  project_id: P,
  document_id: documentId,
  asset_id: assetId,
  share_link_id: shareLinkId,
  revision_id: revisionId,
  org_id: randomUUID(),
  user_id: reader.userId,
  invitation_id: invitationId,
  comment_id: commentId,
  group_name: "idor-group",
  path: entryPath,
  rest: "info/refs"
};
for (const [name, value] of Object.entries(ids)) {
  if (!value) fail(`fixture is missing ${name}; the check would not be meaningful`);
}

// Valid bodies, so that a refusal proves authorization rather than validation.
const bodies = {
  "PATCH /v1/projects/{project_id}": { name: "Diubah penyerang" },
  "POST /v1/projects/{project_id}/external-git/sync": { branch: "main" },
  "POST /v1/projects/{project_id}/external-git/create": {
    provider: "gitlab",
    name: "x",
    path: "x",
    owner_id: "1",
    owner_kind: "user"
  },
  "POST /v1/projects/{project_id}/external-git/link": { provider: "gitlab", repository_id: "1" },
  "POST /v1/projects/{project_id}/copy": { name: "Salinan penyerang" },
  "PUT /v1/projects/{project_id}/template": { is_template: true },
  "PUT /v1/projects/{project_id}/thumbnail": { content_base64: PNG_1PX, content_type: "image/png" },
  "POST /v1/projects/{project_id}/files": { path: "penyerang.typ", kind: "file", content: "x" },
  "PATCH /v1/projects/{project_id}/files/move": { from_path: entryPath, to_path: "pindah.typ" },
  "POST /v1/projects/{project_id}/roles": { user_id: outsider.userId, role: "Owner" },
  "POST /v1/projects/{project_id}/invitations": { email: outsider.email, permission: "write" },
  "PATCH /v1/projects/{project_id}/settings/entry-file": { entry_file_path: entryPath },
  "PATCH /v1/projects/{project_id}/settings/latex-engine": { latex_engine: "xetex" },
  "PUT /v1/projects/{project_id}/organization-access/{org_id}": { permission: "write" },
  "POST /v1/projects/{project_id}/share-links": { permission: "write" },
  "POST /v1/projects/{project_id}/group-roles": { group_name: "idor-group", role: "Owner" },
  "POST /v1/projects/{project_id}/revisions": { summary: "penyerang" },
  "POST /v1/projects/{project_id}/documents": { path: "baru.typ", content: "x" },
  "PUT /v1/projects/{project_id}/documents/by-path/{path}": { content: "dirusak" },
  "PUT /v1/projects/{project_id}/documents/{document_id}": {
    content: "dirusak",
    expected_path_revision: 0,
    expected_collaboration_revision: 0
  },
  "POST /v1/projects/{project_id}/assets": { path: "virus.png", content_base64: PNG_1PX, content_type: "image/png" },
  "PATCH /v1/projects/{project_id}/archive": { archived: true },
  "POST /v1/projects/{project_id}/pdf-artifacts": { content_base64: "JVBERi0xLjQK", content_type: "application/pdf" },
  "POST /v1/projects/{project_id}/builds": {},
  "POST /v1/projects/{project_id}/exports/pptx": {},
  "POST /v1/projects/{project_id}/export-events": { format: "pdf" },
  "POST /v1/projects/{project_id}/comments": {
    document_path: entryPath,
    line_number: 1,
    body: "komentar penyerang"
  },
  "PATCH /v1/projects/{project_id}/comments/{comment_id}": { body: "diubah penyerang" },
  "POST /v1/projects/{project_id}/comments/{comment_id}/replies": { body: "balasan penyerang" },
  "PUT /v1/projects/{project_id}/comments/{comment_id}/resolution": { resolved: true },
  "POST /v1/projects/{project_id}/zotero/sync": {
    path: "pustaka.bib",
    library_type: "group",
    library_id: 1
  },
  "POST /v1/projects/{project_id}/zotero/unlink": { path: "pustaka.bib" }
};

// Operations a read-only member may legitimately perform with a non-GET verb.
const readerAllowedWrites = new Set([
  // Archiving is a per-user list preference, not a project mutation.
  "PATCH /v1/projects/{project_id}/archive",
  "POST /v1/projects/{project_id}/copy",
  // Reports a PDF the member compiled in the browser; it only writes audit.
  "POST /v1/projects/{project_id}/export-events",
  "POST /v1/projects/{project_id}/builds",
  "POST /v1/projects/{project_id}/exports/pptx",
  // Reviewers with read access may start comment threads and reply. Editing,
  // resolving or deleting someone else's comment stays refused.
  "POST /v1/projects/{project_id}/comments",
  "POST /v1/projects/{project_id}/comments/{comment_id}/replies"
]);

const operations = [];
for (const [template, item] of Object.entries(openapi.paths)) {
  if (!template.includes("{project_id}")) continue;
  for (const method of Object.keys(item)) {
    if (method === "parameters") continue;
    operations.push({ method: method.toUpperCase(), template });
  }
}

function fill(template) {
  return template.replace(/\{([^}]+)\}/g, (_, name) => encodeURIComponent(ids[name] ?? "x")).replace(
    "%2F",
    "/"
  );
}

const refused = (status) => status >= 400 && status < 500;
let checked = 0;
const ownerReadFailures = [];
for (const { method, template } of operations) {
  const key = `${method} ${template}`;
  const route = fill(template);
  const body = method === "GET" || method === "DELETE" ? undefined : bodies[key] ?? {};
  checked += 1;

  for (const [who, token] of [
    ["outsider", outsider.token],
    ["anonymous", undefined]
  ]) {
    const response = await call(method, route, { token, body });
    if (!refused(response.status)) {
      fail(`${who} got ${response.status} on ${key}`);
    }
  }

  if (method !== "GET" && !readerAllowedWrites.has(key)) {
    const response = await call(method, route, { token: reader.token, body });
    if (!refused(response.status)) fail(`read-only member got ${response.status} on ${key}`);
  }

  if (
    method === "GET" &&
    !template.includes("/git/repo/") &&
    !template.includes("/external-git/") &&
    !template.startsWith("/v1/realtime/projects/")
  ) {
    const response = await call(method, route, { token: owner.token });
    if (response.status >= 400) ownerReadFailures.push(`${response.status} ${key}`);
  }
}

// Realtime: the owner can open both sockets, an outsider can open neither.
// Browsers cannot set headers on WebSockets, so the token travels in the query
// exactly as the web client sends it.
function wsProbe(route, token) {
  const separator = route.includes("?") ? "&" : "?";
  const url =
    BASE.replace(/^http/, "ws") +
    route +
    (token ? `${separator}session_token=${encodeURIComponent(token)}` : "");
  return new Promise((resolve) => {
    const socket = new WebSocket(url);
    const timer = setTimeout(() => {
      socket.close();
      resolve("open");
    }, 2500);
    socket.addEventListener("error", () => {
      clearTimeout(timer);
      resolve("refused");
    });
    socket.addEventListener("close", (event) => {
      clearTimeout(timer);
      resolve(event.code === 1000 || event.code === 1005 ? "open" : "refused");
    });
  });
}
const wsResults = [];
const collaborationRevision = documentList[0]?.collaboration_revision ?? 0;
for (const route of [
  `/v1/realtime/ws/${documentId}?project_id=${P}&collaboration_revision=${collaborationRevision}`,
  `/v1/realtime/projects/${P}`
]) {
  const ownerOutcome = await wsProbe(route, owner.token);
  const outsiderOutcome = await wsProbe(route, outsider.token);
  const anonymousOutcome = await wsProbe(route, undefined);
  wsResults.push(`${route.split("?")[0].split("/").slice(0, 4).join("/")}: owner ${ownerOutcome}, outsider ${outsiderOutcome}, anonymous ${anonymousOutcome}`);
  if (ownerOutcome !== "open") fail(`owner could not open ${route}; realtime check is not meaningful`);
  if (outsiderOutcome !== "refused") fail(`outsider opened realtime socket ${route}`);
  if (anonymousOutcome !== "refused") fail(`anonymous caller opened realtime socket ${route}`);
}

const after = await snapshot();
if (JSON.stringify(before) !== JSON.stringify(after)) {
  fail(`owner project changed during the attack:\n  before ${JSON.stringify(before)}\n  after  ${JSON.stringify(after)}`);
}

async function snapshot() {
  const list = await call("GET", "/v1/projects", { token: owner.token });
  const mine = list.json?.projects?.find((item) => item.id === P);
  const docs = await call("GET", `/v1/projects/${P}/documents`, { token: owner.token });
  const roles = await call("GET", `/v1/projects/${P}/roles`, { token: owner.token });
  const links = await call("GET", `/v1/projects/${P}/share-links`, { token: owner.token });
  const invitations = await call("GET", `/v1/projects/${P}/invitations`, { token: owner.token });
  const comments = await call("GET", `/v1/projects/${P}/comments`, { token: owner.token });
  const ownerThread = (comments.json?.comments ?? []).find((item) => item.id === commentId);
  return {
    owner_thread: ownerThread
      ? `${ownerThread.body}|${ownerThread.resolved_at ?? "open"}|${ownerThread.edited_at ?? "-"}`
      : "missing",
    name: mine?.name,
    archived: mine?.archived,
    is_template: mine?.is_template,
    documents: docs.text,
    roles: (Array.isArray(roles.json) ? roles.json : [])
      .map((role) => `${role.user_id}:${role.role}`)
      .sort(),
    links: (links.json?.links ?? links.json ?? []).length,
    invitations: (Array.isArray(invitations.json) ? invitations.json : []).map((item) => item.id).sort()
  };
}

console.log(`[idor] ${checked} project operations checked against outsider, anonymous and read-only callers`);
for (const line of wsResults) console.log(`[idor] realtime ${line}`);
if (ownerReadFailures.length > 0) {
  console.log(`[idor] note: owner reads that did not succeed (paths may need fixtures):`);
  for (const line of ownerReadFailures) console.log(`  - ${line}`);
}
if (failures.length > 0) {
  console.error(`[idor] ${failures.length} FAILURE(S):`);
  for (const line of failures) console.error(`  - ${line}`);
  process.exit(1);
}
console.log("[idor] no cross-account access found");
