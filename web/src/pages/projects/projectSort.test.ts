// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import type { Project } from "@/lib/api";
import {
  DEFAULT_PROJECT_SORT,
  nextProjectSort,
  readProjectSort,
  sortProjects,
  storeProjectSort
} from "@/pages/projects/projectSort";

function project(overrides: Partial<Project>): Project {
  return {
    archived: false,
    archived_at: null,
    trashed: false,
    trashed_at: null,
    last_edited_by_user_id: null,
    last_edited_by_name: null,
    tag_ids: [],
    can_read: true,
    created_at: "2026-07-13T00:00:00Z",
    has_thumbnail: false,
    id: "p",
    is_template: false,
    last_edited_at: "2026-07-13T00:00:00Z",
    latex_engine: null,
    my_role: "Owner",
    name: "p",
    owner_display_name: "dosen.satu",
    owner_user_id: "u1",
    project_type: "typst",
    ...overrides
  };
}

const list = [
  project({ id: "a", name: "bab 10", last_edited_at: "2026-07-10T00:00:00Z" }),
  project({ id: "b", name: "Bab 2", last_edited_at: "2026-07-12T00:00:00Z", my_role: "ReadWrite", owner_display_name: "Zainal" }),
  project({ id: "c", name: "Abstrak", last_edited_at: "2026-07-11T00:00:00Z", my_role: "ReadOnly", owner_display_name: "Budi" })
];

const ids = (projects: Project[]) => projects.map((item) => item.id);

afterEach(() => window.localStorage.clear());

describe("sortProjects", () => {
  it("sorts titles alphabetically, ignoring case and reading numbers as numbers", () => {
    expect(ids(sortProjects(list, { key: "title", direction: "asc" }, "id"))).toEqual(["c", "b", "a"]);
    expect(ids(sortProjects(list, { key: "title", direction: "desc" }, "id"))).toEqual(["a", "b", "c"]);
  });

  it("groups the user's own projects first when sorting by owner", () => {
    expect(ids(sortProjects(list, { key: "owner", direction: "asc" }, "id"))).toEqual(["a", "c", "b"]);
  });

  it("sorts by last edit and breaks ties with the most recent edit", () => {
    expect(ids(sortProjects(list, DEFAULT_PROJECT_SORT, "id"))).toEqual(["b", "c", "a"]);
    expect(ids(sortProjects(list, { key: "edited", direction: "asc" }, "id"))).toEqual(["a", "c", "b"]);
    const sameOwner = [list[0]!, project({ id: "d", name: "Zeta", last_edited_at: "2026-07-14T00:00:00Z" })];
    expect(ids(sortProjects(sameOwner, { key: "owner", direction: "asc" }, "id"))).toEqual(["d", "a"]);
  });

  it("does not change the list it was given", () => {
    const copy = [...list];
    sortProjects(list, { key: "title", direction: "asc" }, "id");
    expect(list).toEqual(copy);
  });
});

describe("nextProjectSort", () => {
  it("flips the active column and starts a new column at its natural direction", () => {
    expect(nextProjectSort(DEFAULT_PROJECT_SORT, "edited")).toEqual({ key: "edited", direction: "asc" });
    expect(nextProjectSort(DEFAULT_PROJECT_SORT, "title")).toEqual({ key: "title", direction: "asc" });
    expect(nextProjectSort({ key: "title", direction: "asc" }, "edited")).toEqual(DEFAULT_PROJECT_SORT);
  });
});

describe("stored sort", () => {
  it("remembers the choice and ignores damaged values", () => {
    expect(readProjectSort()).toEqual(DEFAULT_PROJECT_SORT);
    storeProjectSort({ key: "title", direction: "desc" });
    expect(readProjectSort()).toEqual({ key: "title", direction: "desc" });
    window.localStorage.setItem("naskah-fsti.projects.sort", "{\"key\":\"size\"}");
    expect(readProjectSort()).toEqual(DEFAULT_PROJECT_SORT);
    window.localStorage.setItem("naskah-fsti.projects.sort", "not json");
    expect(readProjectSort()).toEqual(DEFAULT_PROJECT_SORT);
  });
});
