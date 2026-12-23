// Naskah FSTI: personal project tags.
import {
  apiUrl,
  authCredentials,
  authHeaders,
  parseJsonOrThrow,
  throwApiError
} from "@/lib/api/core";
import type {
  ProjectTag,
  ProjectTagInput,
  ProjectTagListResponse,
  UpdateProjectTagAssignmentInput
} from "@/lib/api/types";

export async function listProjectTags() {
  const response = await fetch(apiUrl("/v1/project-tags"), {
    cache: "no-store",
    credentials: authCredentials(),
    headers: authHeaders()
  });
  return parseJsonOrThrow<ProjectTagListResponse>(response, "api.loadProjectTags");
}

export async function createProjectTag(input: ProjectTagInput) {
  const response = await fetch(apiUrl("/v1/project-tags"), {
    method: "POST",
    credentials: authCredentials(),
    headers: authHeaders({ "content-type": "application/json" }),
    body: JSON.stringify(input)
  });
  return parseJsonOrThrow<ProjectTag>(response, "api.saveProjectTag");
}

export async function updateProjectTag(tagId: string, input: ProjectTagInput) {
  const response = await fetch(apiUrl(`/v1/project-tags/${tagId}`), {
    method: "PATCH",
    credentials: authCredentials(),
    headers: authHeaders({ "content-type": "application/json" }),
    body: JSON.stringify(input)
  });
  return parseJsonOrThrow<ProjectTag>(response, "api.saveProjectTag");
}

export async function deleteProjectTag(tagId: string) {
  const response = await fetch(apiUrl(`/v1/project-tags/${tagId}`), {
    method: "DELETE",
    credentials: authCredentials(),
    headers: authHeaders()
  });
  if (!response.ok) await throwApiError(response, "api.deleteProjectTag");
}

export async function setProjectTagAssignment(tagId: string, projectIds: string[], assigned: boolean) {
  const input: UpdateProjectTagAssignmentInput = { project_ids: projectIds, assigned };
  const response = await fetch(apiUrl(`/v1/project-tags/${tagId}/projects`), {
    method: "PUT",
    credentials: authCredentials(),
    headers: authHeaders({ "content-type": "application/json" }),
    body: JSON.stringify(input)
  });
  if (!response.ok) await throwApiError(response, "api.saveProjectTag");
}
