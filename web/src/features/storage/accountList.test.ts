import { describe, expect, it } from "vitest";
import type { AdminStorageUser } from "@/lib/api";
import { relativeTime, sortAccounts } from "./accountList";

function user(name: string, extra: Partial<AdminStorageUser> = {}): AdminStorageUser {
  return {
    user_id: name,
    email: `${name.toLowerCase()}@lecturer.itk.ac.id`,
    display_name: name,
    campus_role: "dosen",
    created_at: "2026-12-01T00:00:00Z",
    last_login_at: null,
    project_count: 0,
    used_bytes: 0,
    quota_bytes: 2 * 1024 ** 3,
    quota_source: "role",
    ...extra
  };
}

const users = [
  user("Citra", { last_login_at: "2026-12-20T08:00:00Z", used_bytes: 10, project_count: 2, created_at: "2026-12-03T00:00:00Z" }),
  user("adam", { last_login_at: "2026-12-22T08:00:00Z", used_bytes: 300, project_count: 1 }),
  user("Budi", { used_bytes: 50, project_count: 3, created_at: "2026-12-10T00:00:00Z" })
];
const names = (list: AdminStorageUser[]) => list.map((item) => item.display_name);

describe("sortAccounts", () => {
  it("sorts by name ignoring case", () => {
    expect(names(sortAccounts(users, "name", "id"))).toEqual(["adam", "Budi", "Citra"]);
  });

  it("puts accounts without a sign-in last for newest and first for oldest", () => {
    expect(names(sortAccounts(users, "lastLogin", "id"))).toEqual(["adam", "Citra", "Budi"]);
    expect(names(sortAccounts(users, "lastLoginOldest", "id"))).toEqual(["Budi", "Citra", "adam"]);
  });

  it("sorts by storage, projects and account age", () => {
    expect(names(sortAccounts(users, "used", "id"))).toEqual(["adam", "Budi", "Citra"]);
    expect(names(sortAccounts(users, "projects", "id"))).toEqual(["Budi", "Citra", "adam"]);
    expect(names(sortAccounts(users, "newest", "id"))).toEqual(["Budi", "Citra", "adam"]);
  });

  it("does not change the input", () => {
    const copy = [...users];
    sortAccounts(users, "used");
    expect(users).toEqual(copy);
  });
});

describe("relativeTime", () => {
  const now = Date.parse("2026-12-22T12:00:00Z");
  it("describes recent sign-ins in words", () => {
    expect(relativeTime("2026-12-22T09:00:00Z", now, "id", "baru saja")).toBe("3 jam yang lalu");
    expect(relativeTime("2026-12-21T12:00:00Z", now, "id", "baru saja")).toBe("kemarin");
    expect(relativeTime("2026-12-22T11:59:40Z", now, "id", "baru saja")).toBe("baru saja");
    expect(relativeTime(null, now, "id", "baru saja")).toBeNull();
  });
});
