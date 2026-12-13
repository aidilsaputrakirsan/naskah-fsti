import {
  apiUrl,
  authCredentials,
  authHeaders,
  parseJsonOrThrow,
  throwApiError
} from "@/lib/api/core";
import type {
  CreateProjectCommentInput,
  ProjectComment,
  ProjectCommentListResponse
} from "@/lib/api/types";

function commentsUrl(projectId: string, suffix = "") {
  return apiUrl(`/v1/projects/${encodeURIComponent(projectId)}/comments${suffix}`);
}

function jsonRequest(method: string, body: unknown): RequestInit {
  return {
    method,
    credentials: authCredentials(),
    headers: authHeaders({ "content-type": "application/json" }),
    body: JSON.stringify(body)
  };
}

export async function listProjectComments(projectId: string) {
  const response = await fetch(commentsUrl(projectId), {
    cache: "no-store",
    credentials: authCredentials(),
    headers: authHeaders()
  });
  return (await parseJsonOrThrow<ProjectCommentListResponse>(response, "api.listComments")).comments;
}

export async function createProjectComment(projectId: string, input: CreateProjectCommentInput) {
  const response = await fetch(commentsUrl(projectId), jsonRequest("POST", input));
  return parseJsonOrThrow<ProjectComment>(response, "api.saveComment");
}

export async function replyProjectComment(projectId: string, threadId: string, body: string) {
  const response = await fetch(
    commentsUrl(projectId, `/${encodeURIComponent(threadId)}/replies`),
    jsonRequest("POST", { body })
  );
  return parseJsonOrThrow<ProjectComment>(response, "api.saveComment");
}

export async function updateProjectComment(projectId: string, commentId: string, body: string) {
  const response = await fetch(
    commentsUrl(projectId, `/${encodeURIComponent(commentId)}`),
    jsonRequest("PATCH", { body })
  );
  return parseJsonOrThrow<ProjectComment>(response, "api.saveComment");
}

export async function resolveProjectComment(projectId: string, threadId: string, resolved: boolean) {
  const response = await fetch(
    commentsUrl(projectId, `/${encodeURIComponent(threadId)}/resolution`),
    jsonRequest("PUT", { resolved })
  );
  return parseJsonOrThrow<ProjectComment>(response, "api.saveComment");
}

export async function deleteProjectComment(projectId: string, commentId: string) {
  const response = await fetch(commentsUrl(projectId, `/${encodeURIComponent(commentId)}`), {
    method: "DELETE",
    credentials: authCredentials(),
    headers: authHeaders()
  });
  if (!response.ok) await throwApiError(response, "api.deleteComment");
}
