// Naskah FSTI: permanent project deletion, account deletion and data export.
import {
  apiUrl,
  authCredentials,
  authHeaders,
  throwApiError
} from "@/lib/api/core";

export async function deleteProjectPermanently(projectId: string) {
  const response = await fetch(apiUrl(`/v1/projects/${projectId}`), {
    method: "DELETE",
    credentials: authCredentials(),
    headers: authHeaders()
  });
  if (!response.ok) await throwApiError(response, "api.deleteProject");
}

export async function deleteMyAccount(confirmEmail: string) {
  const response = await fetch(apiUrl("/v1/auth/me"), {
    method: "DELETE",
    credentials: authCredentials(),
    headers: authHeaders({ "content-type": "application/json" }),
    body: JSON.stringify({ confirm_email: confirmEmail })
  });
  if (!response.ok) await throwApiError(response, "api.deleteAccount");
}

/** Downloads the ZIP of all the caller's data through the browser. */
export async function downloadMyData() {
  const response = await fetch(apiUrl("/v1/auth/me/export"), {
    cache: "no-store",
    credentials: authCredentials(),
    headers: authHeaders()
  });
  if (!response.ok) await throwApiError(response, "api.exportData");
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "naskah-fsti-data-saya.zip";
  anchor.click();
  URL.revokeObjectURL(url);
}
