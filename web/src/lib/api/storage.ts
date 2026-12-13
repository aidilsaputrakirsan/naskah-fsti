// Naskah FSTI: storage usage and per-account quotas.
import {
  apiUrl,
  authCredentials,
  authHeaders,
  parseJsonOrThrow
} from "@/lib/api/core";
import type {
  AdminStorageUser,
  AdminStorageUserListResponse,
  StorageQuotaSetting,
  StorageUsage
} from "@/lib/api/types";

export async function getMyStorage() {
  const response = await fetch(apiUrl("/v1/auth/me/storage"), {
    cache: "no-store",
    credentials: authCredentials(),
    headers: authHeaders()
  });
  return parseJsonOrThrow<StorageUsage>(response, "api.loadStorage");
}

export async function listAdminStorageUsers() {
  const response = await fetch(apiUrl("/v1/admin/storage/users"), {
    cache: "no-store",
    credentials: authCredentials(),
    headers: authHeaders()
  });
  return parseJsonOrThrow<AdminStorageUserListResponse>(response, "api.loadStorageUsers");
}

export async function updateAdminStorageQuota(userId: string, setting: StorageQuotaSetting) {
  const response = await fetch(apiUrl(`/v1/admin/storage/users/${userId}`), {
    method: "PUT",
    credentials: authCredentials(),
    headers: authHeaders({ "content-type": "application/json" }),
    body: JSON.stringify(setting)
  });
  return parseJsonOrThrow<AdminStorageUser>(response, "api.updateStorageQuota");
}
