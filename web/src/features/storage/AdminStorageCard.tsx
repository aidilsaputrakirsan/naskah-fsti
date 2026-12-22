// Naskah FSTI: account list with storage use, and per-account quota overrides.
// Shows metadata only: never project names or document content.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HardDrive } from "lucide-react";
import { useMemo, useState } from "react";
import {
  UiBadge,
  UiButton,
  UiCard,
  UiInput,
  UiSectionHeading,
  UiSelect
} from "@/components/ui";
import {
  listAdminStorageUsers,
  updateAdminStorageQuota,
  type AdminStorageUser,
  type StorageQuotaSetting
} from "@/lib/api";
import type { Translator } from "@/lib/i18n";
import { formatBytes, usageRatio } from "./formatBytes";
import { ACCOUNT_SORTS, absoluteTime, relativeTime, sortAccounts, type AccountSort } from "./accountList";

const GIB = 1024 ** 3;

type QuotaChoice = "role_default" | "limited" | "unlimited";

function roleLabel(role: AdminStorageUser["campus_role"], t: Translator) {
  if (role === "dosen") return t("profile.roleDosen");
  if (role === "staf") return t("profile.roleStaf");
  if (role === "mahasiswa") return t("profile.roleMahasiswa");
  return t("storage.noRole");
}

function QuotaEditor({
  user,
  onCancel,
  onSave,
  pending,
  t
}: {
  user: AdminStorageUser;
  onCancel: () => void;
  onSave: (setting: StorageQuotaSetting) => void;
  pending: boolean;
  t: Translator;
}) {
  const [choice, setChoice] = useState<QuotaChoice>(
    user.quota_source === "role" ? "role_default" : user.quota_bytes == null ? "unlimited" : "limited"
  );
  const [gigabytes, setGigabytes] = useState(() =>
    user.quota_bytes ? String(Number((user.quota_bytes / GIB).toPrecision(3))) : "2"
  );
  const parsed = Number(gigabytes.replace(",", "."));
  const valid = choice !== "limited" || (Number.isFinite(parsed) && parsed >= 0);
  function save() {
    if (!valid) return;
    if (choice === "limited") {
      onSave({ kind: "limited", quota_bytes: Math.round(parsed * GIB) });
    } else {
      onSave({ kind: choice });
    }
  }
  return (
    <div className="admin-storage-editor">
      <UiSelect
        label={t("storage.quotaSetting")}
        value={choice}
        onChange={(event) => setChoice(event.target.value as QuotaChoice)}
      >
        <option value="role_default">{t("storage.followRole")}</option>
        <option value="limited">{t("storage.customLimit")}</option>
        <option value="unlimited">{t("storage.unlimited")}</option>
      </UiSelect>
      {choice === "limited" && (
        <UiInput
          label={t("storage.limitGb")}
          inputMode="decimal"
          value={gigabytes}
          onChange={(event) => setGigabytes(event.target.value)}
          error={valid ? undefined : t("storage.invalidLimit")}
        />
      )}
      <div className="admin-storage-editor-actions">
        <UiButton variant="primary" size="sm" onClick={save} disabled={!valid || pending}>
          {t("common.save")}
        </UiButton>
        <UiButton size="sm" onClick={onCancel} disabled={pending}>
          {t("common.cancel")}
        </UiButton>
      </div>
    </div>
  );
}

export function AdminStorageCard({
  locale = document.documentElement.lang || undefined,
  t
}: {
  locale?: string;
  t: Translator;
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState<AccountSort>("name");
  const usersQuery = useQuery({
    queryKey: ["admin-storage-users"],
    queryFn: listAdminStorageUsers,
    retry: false
  });
  const mutation = useMutation({
    mutationFn: ({ userId, setting }: { userId: string; setting: StorageQuotaSetting }) =>
      updateAdminStorageQuota(userId, setting),
    onSuccess: async () => {
      setEditing(null);
      await queryClient.invalidateQueries({ queryKey: ["admin-storage-users"] });
    }
  });
  const users = useMemo(() => usersQuery.data?.users ?? [], [usersQuery.data]);
  const needle = filter.trim().toLowerCase();
  const visible = useMemo(() => {
    const matching = needle
      ? users.filter(
          (user) =>
            user.email.toLowerCase().includes(needle) ||
            user.display_name.toLowerCase().includes(needle)
        )
      : users;
    return sortAccounts(matching, sort, locale);
  }, [locale, needle, sort, users]);
  // Relative sign-in times are computed against one clock per render.
  const now = Date.now();
  const totalUsed = users.reduce((sum, user) => sum + user.used_bytes, 0);

  return (
    <UiCard className="admin-storage-card">
      <UiSectionHeading
        headingLevel={2}
        icon={<HardDrive size={18} aria-hidden />}
        title={t("storage.adminTitle")}
        actions={<UiBadge tone="neutral">{formatBytes(totalUsed, locale)}</UiBadge>}
      />
      <p className="admin-storage-description">{t("storage.adminDescription")}</p>
      <div className="admin-storage-controls">
        <UiInput
          label={t("storage.search")}
          type="search"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
        <UiSelect
          label={t("storage.sort")}
          value={sort}
          onChange={(event) => setSort(event.target.value as AccountSort)}
        >
          {ACCOUNT_SORTS.map((option) => (
            <option key={option} value={option}>
              {t(`storage.sort.${option}`)}
            </option>
          ))}
        </UiSelect>
      </div>
      {usersQuery.error ? (
        <p role="alert" className="admin-storage-error">
          {usersQuery.error instanceof Error ? usersQuery.error.message : t("api.loadStorageUsers")}
        </p>
      ) : null}
      {mutation.error ? (
        <p role="alert" className="admin-storage-error">
          {mutation.error instanceof Error ? mutation.error.message : t("api.updateStorageQuota")}
        </p>
      ) : null}
      <div className="admin-storage-table-wrap">
        <table className="admin-storage-table">
          <thead>
            <tr>
              <th scope="col">{t("storage.account")}</th>
              <th scope="col">{t("profile.accountRole")}</th>
              <th scope="col">{t("storage.lastLogin")}</th>
              <th scope="col">{t("storage.projects")}</th>
              <th scope="col">{t("storage.used")}</th>
              <th scope="col">{t("storage.quota")}</th>
              <th scope="col">
                <span className="naskah-visually-hidden">{t("storage.actions")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((user) => {
              const ratio = usageRatio(user.used_bytes, user.quota_bytes);
              return (
                <tr key={user.user_id}>
                  <td>
                    <strong>{user.display_name || user.email}</strong>
                    <small>{user.email}</small>
                  </td>
                  <td>{roleLabel(user.campus_role, t)}</td>
                  <td>
                    {user.last_login_at ? (
                      <time dateTime={user.last_login_at} title={absoluteTime(user.last_login_at, locale)}>
                        {relativeTime(user.last_login_at, now, locale, t("storage.justNow"))}
                      </time>
                    ) : (
                      <span className="admin-storage-muted">{t("storage.lastLoginNone")}</span>
                    )}
                  </td>
                  <td>{user.project_count}</td>
                  <td className={ratio >= 0.95 ? "is-full" : undefined}>
                    {formatBytes(user.used_bytes, locale)}
                  </td>
                  <td>
                    {user.quota_bytes == null
                      ? t("storage.unlimited")
                      : formatBytes(user.quota_bytes, locale)}
                    {user.quota_source === "override" && (
                      <small>{t("storage.overridden")}</small>
                    )}
                  </td>
                  <td>
                    {editing === user.user_id ? (
                      <QuotaEditor
                        user={user}
                        pending={mutation.isPending}
                        onCancel={() => setEditing(null)}
                        onSave={(setting) =>
                          mutation.mutate({ userId: user.user_id, setting })
                        }
                        t={t}
                      />
                    ) : (
                      <UiButton
                        size="sm"
                        aria-label={t("storage.editFor", { name: user.display_name || user.email })}
                        onClick={() => {
                          mutation.reset();
                          setEditing(user.user_id);
                        }}
                      >
                        {t("storage.edit")}
                      </UiButton>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </UiCard>
  );
}
