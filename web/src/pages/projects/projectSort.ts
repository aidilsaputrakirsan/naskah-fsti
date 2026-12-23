import type { Project } from "@/lib/api";

/** Columns of the project table a user can sort by. */
export type ProjectSortKey = "title" | "owner" | "edited";
export type ProjectSortDirection = "asc" | "desc";
export type ProjectSort = { key: ProjectSortKey; direction: ProjectSortDirection };

export const DEFAULT_PROJECT_SORT: ProjectSort = { key: "edited", direction: "desc" };

const STORAGE_KEY = "naskah-fsti.projects.sort";

/** Newest first is the useful start for dates; A to Z for names. */
const FIRST_DIRECTION: Record<ProjectSortKey, ProjectSortDirection> = {
  title: "asc",
  owner: "asc",
  edited: "desc"
};

/** Clicking the active column flips it; another column starts at its natural direction. */
export function nextProjectSort(current: ProjectSort, key: ProjectSortKey): ProjectSort {
  if (current.key === key) {
    return { key, direction: current.direction === "asc" ? "desc" : "asc" };
  }
  return { key, direction: FIRST_DIRECTION[key] };
}

function editedAt(project: Project) {
  const at = Date.parse(project.last_edited_at);
  return Number.isFinite(at) ? at : 0;
}

/**
 * Sorts a copy of the list. Owner sorts the user's own projects ("You") as one
 * group ahead of others. Ties fall back to the most recently edited first so
 * the order never jumps between renders.
 */
export function sortProjects(projects: Project[], sort: ProjectSort, locale: string): Project[] {
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  const sign = sort.direction === "asc" ? 1 : -1;
  const ownerKey = (project: Project) => (project.my_role === "Owner" ? "" : project.owner_display_name);
  return [...projects].sort((a, b) => {
    let order = 0;
    if (sort.key === "title") order = collator.compare(a.name, b.name);
    else if (sort.key === "owner") order = collator.compare(ownerKey(a), ownerKey(b));
    else order = editedAt(a) - editedAt(b);
    if (order !== 0) return order * sign;
    return editedAt(b) - editedAt(a) || collator.compare(a.name, b.name);
  });
}

export function readProjectSort(): ProjectSort {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROJECT_SORT;
    const parsed = JSON.parse(raw) as Partial<ProjectSort>;
    const key = parsed.key;
    const direction = parsed.direction;
    if ((key === "title" || key === "owner" || key === "edited") && (direction === "asc" || direction === "desc")) {
      return { key, direction };
    }
  } catch {
    // Unavailable storage or a damaged value: use the default.
  }
  return DEFAULT_PROJECT_SORT;
}

export function storeProjectSort(sort: ProjectSort) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sort));
  } catch {
    // Private mode or full storage: the choice simply is not remembered.
  }
}
