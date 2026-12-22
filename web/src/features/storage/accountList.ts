// Naskah FSTI: ordering and last-sign-in text for the admin account list.
import type { AdminStorageUser } from "@/lib/api";

export const ACCOUNT_SORTS = ["name", "lastLogin", "lastLoginOldest", "used", "projects", "newest"] as const;
export type AccountSort = (typeof ACCOUNT_SORTS)[number];

const time = (value: string | null | undefined) => (value ? Date.parse(value) : Number.NaN);

function nameOf(user: AdminStorageUser) {
  return (user.display_name || user.email).trim();
}

/**
 * Returns a sorted copy. Accounts without a recorded sign-in go last for
 * "newest sign-in" and first for "oldest sign-in", so inactive accounts are
 * easy to find. Ties fall back to the name.
 */
export function sortAccounts(users: readonly AdminStorageUser[], sort: AccountSort, locale?: string) {
  const byName = (a: AdminStorageUser, b: AdminStorageUser) =>
    nameOf(a).localeCompare(nameOf(b), locale, { sensitivity: "base" });
  const compare = (a: AdminStorageUser, b: AdminStorageUser): number => {
    switch (sort) {
      case "name":
        return 0;
      case "lastLogin":
      case "lastLoginOldest": {
        const left = time(a.last_login_at);
        const right = time(b.last_login_at);
        const leftMissing = Number.isNaN(left);
        const rightMissing = Number.isNaN(right);
        if (leftMissing || rightMissing) {
          if (leftMissing && rightMissing) return 0;
          const missingFirst = sort === "lastLoginOldest";
          return leftMissing === missingFirst ? -1 : 1;
        }
        return sort === "lastLogin" ? right - left : left - right;
      }
      case "used":
        return b.used_bytes - a.used_bytes;
      case "projects":
        return b.project_count - a.project_count;
      case "newest":
        return time(b.created_at) - time(a.created_at);
    }
  };
  return [...users].sort((a, b) => compare(a, b) || byName(a, b));
}

const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60]
];

/** "3 jam yang lalu", "kemarin", ... `justNow` under a minute, or null when the time is missing. */
export function relativeTime(
  value: string | null | undefined,
  now: number,
  locale: string | undefined,
  justNow: string
): string | null {
  const at = time(value);
  if (Number.isNaN(at)) return null;
  const seconds = Math.round((at - now) / 1000);
  const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
  }
  return justNow;
}

export function absoluteTime(value: string, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" }).format(new Date(value));
}
