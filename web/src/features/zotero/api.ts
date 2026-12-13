import {
  apiUrl,
  authCredentials,
  authHeaders,
  parseJsonOrThrow,
  throwApiError
} from "@/lib/api/core";
import type {
  ProjectZoteroLink,
  SyncProjectZoteroInput,
  ZoteroCollectionSummary,
  ZoteroConnectionStatus,
  ZoteroLibrarySummary
} from "@/lib/api/types";

function request(method: string, body?: unknown): RequestInit {
  return {
    method,
    cache: "no-store",
    credentials: authCredentials(),
    headers: authHeaders(body === undefined ? {} : { "content-type": "application/json" }),
    body: body === undefined ? undefined : JSON.stringify(body)
  };
}

export async function getZoteroStatus() {
  const response = await fetch(apiUrl("/v1/auth/me/zotero"), request("GET"));
  return parseJsonOrThrow<ZoteroConnectionStatus>(response, "api.zotero");
}

export async function connectZotero(apiKey: string) {
  const response = await fetch(apiUrl("/v1/auth/me/zotero"), request("PUT", { api_key: apiKey }));
  return parseJsonOrThrow<ZoteroConnectionStatus>(response, "api.zotero");
}

export async function disconnectZotero() {
  const response = await fetch(apiUrl("/v1/auth/me/zotero"), request("DELETE"));
  if (!response.ok) await throwApiError(response, "api.zotero");
}

export async function listZoteroLibraries() {
  const response = await fetch(apiUrl("/v1/auth/me/zotero/libraries"), request("GET"));
  return (
    await parseJsonOrThrow<{ libraries: ZoteroLibrarySummary[] }>(response, "api.zotero")
  ).libraries;
}

export async function listZoteroCollections(libraryType: string, libraryId: number) {
  const response = await fetch(
    apiUrl(
      `/v1/auth/me/zotero/libraries/${encodeURIComponent(libraryType)}/${libraryId}/collections`
    ),
    request("GET")
  );
  return (
    await parseJsonOrThrow<{ collections: ZoteroCollectionSummary[] }>(response, "api.zotero")
  ).collections;
}

export async function listProjectZoteroLinks(projectId: string) {
  const response = await fetch(
    apiUrl(`/v1/projects/${encodeURIComponent(projectId)}/zotero/links`),
    request("GET")
  );
  return (await parseJsonOrThrow<{ links: ProjectZoteroLink[] }>(response, "api.zotero")).links;
}

export async function syncProjectZotero(projectId: string, input: SyncProjectZoteroInput) {
  const response = await fetch(
    apiUrl(`/v1/projects/${encodeURIComponent(projectId)}/zotero/sync`),
    request("POST", input)
  );
  return parseJsonOrThrow<ProjectZoteroLink>(response, "api.zoteroSync");
}

export async function unlinkProjectZotero(projectId: string, path: string) {
  const response = await fetch(
    apiUrl(`/v1/projects/${encodeURIComponent(projectId)}/zotero/unlink`),
    request("POST", { path })
  );
  if (!response.ok) await throwApiError(response, "api.zotero");
}

/** Collections in tree order with their depth, for an indented picker. */
export function orderCollections(collections: readonly ZoteroCollectionSummary[]) {
  const children = new Map<string | null, ZoteroCollectionSummary[]>();
  const keys = new Set(collections.map((collection) => collection.key));
  for (const collection of collections) {
    const parent = collection.parent_key && keys.has(collection.parent_key) ? collection.parent_key : null;
    const list = children.get(parent) ?? [];
    list.push(collection);
    children.set(parent, list);
  }
  const ordered: { collection: ZoteroCollectionSummary; depth: number }[] = [];
  const visit = (parent: string | null, depth: number) => {
    const list = [...(children.get(parent) ?? [])].sort((a, b) => a.name.localeCompare(b.name));
    for (const collection of list) {
      ordered.push({ collection, depth });
      if (depth < 20) visit(collection.key, depth + 1);
    }
  };
  visit(null, 0);
  return ordered;
}
