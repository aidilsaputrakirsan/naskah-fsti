import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  Copy,
  Download,
  FileText,
  FileUp,
  FolderOpen,
  Info,
  LayoutTemplate,
  PanelLeft,
  Pencil,
  Trash2,
  Plus,
  RotateCcw,
  Search,
  Share2,
  User,
  X
} from "lucide-react";
import {
  UiBadge,
  UiButton,
  UiDialog,
  UiEmptyState,
  UiIconButton,
  UiInput,
  UiSelect
} from "@/components/ui";
import {
  createProjectTag,
  deleteProjectPermanently,
  deleteProjectTag,
  downloadProjectArchive,
  listProjectTags,
  setProjectTagAssignment,
  setProjectTrashed,
  updateProjectTag,
  type ExternalGitProvider,
  type OrganizationMembership,
  type Project,
  type ProjectTag,
  type ProjectTagColor
} from "@/lib/api";
import { formatDateTime, type Translator, type UiLocale } from "@/lib/i18n";
import type { ProjectType } from "@/lib/deploymentCapabilities";
import { formatRelativeTime, newProjectNameIssue } from "@/pages/ProjectsPage";
import { ExternalGitImportDialog } from "@/pages/projects/ExternalGitImportDialog";
import { PptxImportDialog } from "@/pages/projects/PptxImportDialog";
import { usePptxImport } from "@/pages/processing/usePptxImport";
import { useProjectCatalog } from "@/projects/projectCatalog";
import { updateWithListTransition } from "@/pages/projects/listTransition";
import {
  nextProjectSort,
  readProjectSort,
  sortProjects,
  storeProjectSort,
  type ProjectSort,
  type ProjectSortKey
} from "@/pages/projects/projectSort";
import { UndoToast } from "@/pages/projects/UndoToast";
import { StorageSidebarMeter } from "@/features/storage/StorageSidebarMeter";
import { BulkActionBar } from "@/pages/projects/BulkActionBar";
import { TagChip, TagDialog, TagDot } from "@/pages/projects/projectTags";
import "@/pages/naskah-projects.css";

export type ProjectFilter = "all" | "mine" | "shared" | "archived" | "trash" | `tag:${string}`;

const tagOfFilter = (filter: ProjectFilter) => (filter.startsWith("tag:") ? filter.slice(4) : null);

const NEW_PROJECT_MENU_ID = "naskah-new-project-menu";

/** Overleaf-style sidebar filters over the project list. */
export function filterProjects(projects: Project[], filter: ProjectFilter, search: string) {
  const keyword = search.trim().toLowerCase();
  const tagId = tagOfFilter(filter);
  return projects
    .filter((project) => !project.is_template)
    // Naskah FSTI: the trash holds a project whatever its archive state, and a
    // tag shows its archived projects too.
    .filter((project) => (filter === "trash" ? project.trashed : !project.trashed))
    .filter(
      (project) =>
        filter === "trash" || tagId !== null || (filter === "archived" ? project.archived : !project.archived)
    )
    .filter((project) => tagId === null || project.tag_ids.includes(tagId))
    .filter((project) =>
      filter === "mine" ? project.my_role === "Owner" : filter === "shared" ? project.my_role !== "Owner" : true
    )
    .filter(
      (project) =>
        !keyword ||
        project.name.toLowerCase().includes(keyword) ||
        project.owner_display_name.toLowerCase().includes(keyword)
    )
    .sort((a, b) => Date.parse(b.last_edited_at) - Date.parse(a.last_edited_at));
}

/** A list move the user can take back from the notice. */
type ProjectMove = "archive" | "unarchive" | "trash" | "restore";
/** What the notice says, and how to take the action back. */
type UndoState = { message: string; revert: () => Promise<void>; failedKey: string };

const MOVE_TOAST: Record<ProjectMove, string> = {
  archive: "projects.archivedToast",
  unarchive: "projects.unarchivedToast",
  trash: "projects.trashedToast",
  restore: "projects.restoredToast"
};
const MOVE_FAILED: Record<ProjectMove, string> = {
  archive: "projects.archiveFailed",
  unarchive: "projects.unarchiveFailed",
  trash: "projects.trashFailed",
  restore: "projects.restoreFailed"
};
const MOVE_INVERSE: Record<ProjectMove, ProjectMove> = {
  archive: "unarchive",
  unarchive: "archive",
  trash: "restore",
  restore: "trash"
};

/** Owner-only moves; others act on every chosen project they apply to. */
const OWNER_ONLY_MOVES: ReadonlySet<ProjectMove> = new Set(["trash", "restore"]);

function appliesTo(project: Project, move: ProjectMove) {
  if (OWNER_ONLY_MOVES.has(move) && project.my_role !== "Owner") return false;
  if (move === "archive") return !project.archived;
  if (move === "unarchive") return project.archived;
  if (move === "trash") return !project.trashed;
  return project.trashed;
}

const safeFileName = (name: string) => name.replace(/[\\/:*?"<>|]+/g, "-").trim() || "proyek";

/**
 * What the server will say about a project once the list is refreshed. A row
 * stays hidden only while the list still shows the old state, so a refresh
 * that lands before (or after) the leave animation can never strand it.
 */
type ExpectedState = { archived: boolean; trashed: boolean } | "deleted";

function afterMove(project: Project, move: ProjectMove): Project {
  return {
    ...project,
    archived: move === "archive" ? true : move === "unarchive" ? false : project.archived,
    trashed: move === "trash" ? true : move === "restore" ? false : project.trashed
  };
}

function isStale(project: Project, expected: ExpectedState | undefined) {
  if (!expected) return false;
  if (expected === "deleted") return true;
  return project.archived !== expected.archived || project.trashed !== expected.trashed;
}

type TagDialogState = { tag: ProjectTag | null; assignTo: Project[] };

type CreateDialogState = { type: "typst" | "latex"; name: string; engine: "pdftex" | "xetex"; validate: boolean };

/**
 * Project dashboard in the familiar Overleaf layout: a "New project" menu and
 * filters in a sidebar, and a compact searchable table of projects.
 */
export function NaskahProjectsPage({
  projects,
  organizations,
  enabledProjectTypes,
  externalGitProviders,
  processingUserId,
  refreshProjects,
  canCreateProjects = true,
  currentUserId,
  locale,
  t
}: {
  projects: Project[];
  organizations: OrganizationMembership[];
  enabledProjectTypes: ProjectType[];
  externalGitProviders: ExternalGitProvider[];
  processingUserId?: string;
  refreshProjects: () => Promise<void>;
  /** False for student accounts while project creation is closed to them. */
  canCreateProjects?: boolean;
  /** Names the user's own edits "You" in the last-edited column. */
  currentUserId?: string;
  locale: UiLocale;
  t: Translator;
}) {
  const projectCatalog = useProjectCatalog();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<ProjectFilter>("all");
  const [search, setSearch] = useState("");
  // Phones and tablets: the sidebar slides in as a drawer.
  const [navOpen, setNavOpen] = useState(false);
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [tagDialog, setTagDialog] = useState<TagDialogState | null>(null);
  const [tagBusy, setTagBusy] = useState(false);
  const [tagError, setTagError] = useState<string | null>(null);
  const [createDialog, setCreateDialog] = useState<CreateDialogState | null>(null);
  const [createBusy, setCreateBusy] = useState(false);
  const [renameDialog, setRenameDialog] = useState<{ project: Project; name: string } | null>(null);
  const [copyDialog, setCopyDialog] = useState<{ project: Project; name: string } | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{ project: Project; typed: string } | null>(null);
  const [dialogBusy, setDialogBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [externalGitImportDialogOpen, setExternalGitImportDialogOpen] = useState(false);
  const [pptxImportDialogOpen, setPptxImportDialogOpen] = useState(false);
  const [sort, setSort] = useState<ProjectSort>(readProjectSort);
  // Rows already archived on the server but not yet gone from the refreshed list.
  const [leftIds, setLeftIds] = useState<ReadonlyMap<string, ExpectedState>>(() => new Map());
  const [undo, setUndo] = useState<UndoState | null>(null);
  const [undoBusy, setUndoBusy] = useState(false);
  const [restoredIds, setRestoredIds] = useState<ReadonlySet<string>>(() => new Set());
  const createNameRef = useRef<HTMLInputElement | null>(null);
  const tableRef = useRef<HTMLTableElement | null>(null);
  const selectAllRef = useRef<HTMLInputElement | null>(null);
  const lastCheckedIndex = useRef<number | null>(null);
  const tagsQuery = useQuery({ queryKey: ["project-tags"], queryFn: listProjectTags, retry: false });
  const tags = useMemo(() => tagsQuery.data?.tags ?? [], [tagsQuery.data]);
  const tagsById = useMemo(() => new Map(tags.map((tag) => [tag.id, tag])), [tags]);
  const activeTag = tagsById.get(tagOfFilter(filter) ?? "") ?? null;
  const pptxImport = usePptxImport({ userId: processingUserId ?? null, enabled: !!processingUserId });
  const latexEnabled = enabledProjectTypes.includes("latex");
  const showProjectType = enabledProjectTypes.length > 1;

  const filteredProjects = useMemo(
    () => filterProjects(projects, filter, search).filter((project) => !isStale(project, leftIds.get(project.id))),
    [projects, filter, search, leftIds]
  );
  const visibleProjects = useMemo(() => sortProjects(filteredProjects, sort, locale), [filteredProjects, sort, locale]);
  const counts = useMemo(
    () => ({
      all: filterProjects(projects, "all", "").length,
      mine: filterProjects(projects, "mine", "").length,
      shared: filterProjects(projects, "shared", "").length,
      archived: filterProjects(projects, "archived", "").length,
      trash: filterProjects(projects, "trash", "").length
    }),
    [projects]
  );
  const tagCounts = useMemo(() => {
    const result = new Map<string, number>();
    for (const project of projects) {
      if (project.is_template || project.trashed) continue;
      for (const tagId of project.tag_ids) result.set(tagId, (result.get(tagId) ?? 0) + 1);
    }
    return result;
  }, [projects]);
  const tagId = tagOfFilter(filter);
  const filterTotal = tagId === null ? counts[filter as keyof typeof counts] : (tagCounts.get(tagId) ?? 0);
  const selectedProjects = useMemo(
    () => visibleProjects.filter((project) => selectedIds.has(project.id)),
    [visibleProjects, selectedIds]
  );
  const allSelected = visibleProjects.length > 0 && selectedProjects.length === visibleProjects.length;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = selectedProjects.length > 0 && !allSelected;
    }
  }, [selectedProjects.length, allSelected]);

  // A tag deleted elsewhere (or here) leaves its filter: fall back to all.
  useEffect(() => {
    if (tagId !== null && tagsQuery.isSuccess && !tagsById.has(tagId)) setFilter("all");
  }, [tagId, tagsQuery.isSuccess, tagsById]);

  useEffect(() => {
    if (restoredIds.size === 0) return;
    const timer = window.setTimeout(() => setRestoredIds(new Set()), 1600);
    return () => window.clearTimeout(timer);
  }, [restoredIds]);

  const clearSelection = () => {
    setSelectedIds(new Set());
    lastCheckedIndex.current = null;
  };
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navOpen]);

  const changeFilter = (next: ProjectFilter) => {
    setNavOpen(false);
    if (next === filter) return;
    clearSelection();
    updateWithListTransition(tableRef.current, () => setFilter(next));
  };
  const hideRows = (entries: [string, ExpectedState][]) => {
    if (entries.length === 0) return;
    updateWithListTransition(tableRef.current, () =>
      setLeftIds((current) => new Map([...current, ...entries]))
    );
  };
  const unhideRows = (projectIds: string[]) =>
    setLeftIds((current) => {
      const next = new Map(current);
      for (const id of projectIds) next.delete(id);
      return next;
    });

  /** Shift-click checks the whole run from the previous click. */
  const toggleSelected = (index: number, shiftKey: boolean) => {
    const project = visibleProjects[index];
    if (!project) return;
    const checking = !selectedIds.has(project.id);
    const from = shiftKey && lastCheckedIndex.current !== null ? Math.min(lastCheckedIndex.current, index) : index;
    const to = shiftKey && lastCheckedIndex.current !== null ? Math.max(lastCheckedIndex.current, index) : index;
    setSelectedIds((current) => {
      const next = new Set(current);
      for (const item of visibleProjects.slice(from, to + 1)) {
        if (checking) next.add(item.id);
        else next.delete(item.id);
      }
      return next;
    });
    lastCheckedIndex.current = index;
  };
  const toggleAll = () =>
    setSelectedIds(allSelected ? new Set() : new Set(visibleProjects.map((project) => project.id)));
  const changeSort = (key: ProjectSortKey) => {
    const next = nextProjectSort(sort, key);
    storeProjectSort(next);
    updateWithListTransition(tableRef.current, () => setSort(next));
  };
  const createIssue = createDialog?.validate ? newProjectNameIssue(createDialog.name, projects) : null;

  useEffect(() => {
    if (createDialog) window.setTimeout(() => createNameRef.current?.focus(), 0);
  }, [createDialog?.type]); // eslint-disable-line react-hooks/exhaustive-deps

  const closeNewMenu = () => document.getElementById(NEW_PROJECT_MENU_ID)?.hidePopover?.();
  const startCreate = (type: "typst" | "latex") => {
    closeNewMenu();
    setError(null);
    setCreateDialog({ type, name: "", engine: "xetex", validate: false });
  };

  async function submitCreate() {
    if (!createDialog) return;
    if (newProjectNameIssue(createDialog.name, projects)) {
      setCreateDialog({ ...createDialog, validate: true });
      createNameRef.current?.focus();
      return;
    }
    try {
      setCreateBusy(true);
      const created = await projectCatalog.create({
        name: createDialog.name.trim(),
        project_type: createDialog.type,
        latex_engine: createDialog.type === "latex" ? createDialog.engine : undefined
      });
      setCreateDialog(null);
      await refreshProjects();
      navigate(`/project/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("projects.createFailed"));
    } finally {
      setCreateBusy(false);
    }
  }

  async function submitRename() {
    if (!renameDialog || !renameDialog.name.trim()) return;
    try {
      setDialogBusy(true);
      await projectCatalog.rename(renameDialog.project.id, renameDialog.name.trim());
      setRenameDialog(null);
      await refreshProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("projects.renameFailed"));
    } finally {
      setDialogBusy(false);
    }
  }

  async function submitCopy() {
    if (!copyDialog || !copyDialog.name.trim()) return;
    try {
      setDialogBusy(true);
      const created = await projectCatalog.copy(copyDialog.project.id, { name: copyDialog.name.trim() });
      setCopyDialog(null);
      await refreshProjects();
      navigate(`/project/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("projects.copyFailed"));
    } finally {
      setDialogBusy(false);
    }
  }

  // Naskah FSTI: permanent deletion, confirmed by typing the project name.
  async function submitDelete() {
    if (!deleteDialog || deleteDialog.typed.trim() !== deleteDialog.project.name.trim()) return;
    try {
      setDialogBusy(true);
      await deleteProjectPermanently(deleteDialog.project.id);
      setDeleteDialog(null);
      hideRows([[deleteDialog.project.id, "deleted"]]);
      void queryClient.invalidateQueries({ queryKey: ["my-storage"] });
      await refreshProjects();
    } catch (err) {
      setDeleteDialog(null);
      setError(err instanceof Error ? err.message : t("projects.deleteFailed"));
    } finally {
      setDialogBusy(false);
    }
  }

  function applyMove(project: Project, move: ProjectMove) {
    if (move === "archive" || move === "unarchive") {
      return projectCatalog.setArchived(project.id, move === "archive");
    }
    return setProjectTrashed(project.id, move === "trash");
  }

  /**
   * Archives, trashes, or restores the chosen projects that the move applies
   * to; the rest are counted as skipped. Rows leave with an animation and the
   * notice can take the whole batch back.
   */
  async function moveProjects(targets: Project[], move: ProjectMove) {
    const eligible = targets.filter((project) => appliesTo(project, move));
    const skipped = targets.length - eligible.length;
    if (eligible.length === 0) {
      setError(t("projects.bulkSkipped", { count: skipped }));
      return;
    }
    const single = targets.length === 1 ? targets[0] : undefined;
    const done: Project[] = [];
    setError(null);
    if (single) setBusyProjectId(single.id);
    else setBulkBusy(true);
    try {
      for (const project of eligible) {
        await applyMove(project, move);
        done.push(project);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t(MOVE_FAILED[move]));
    } finally {
      setBusyProjectId(null);
      setBulkBusy(false);
    }
    if (done.length === 0) return;
    const doneIds = done.map((project) => project.id);
    // Only rows that leave the current list animate out; in a tag view an
    // archived project stays where it is.
    hideRows(
      done
        .map((project) => afterMove(project, move))
        .filter((moved) => filterProjects([moved], filter, "").length === 0)
        .map((moved): [string, ExpectedState] => [moved.id, { archived: moved.archived, trashed: moved.trashed }])
    );
    clearSelection();
    const inverse = MOVE_INVERSE[move];
    const message =
      done.length === 1 && skipped === 0
        ? t(MOVE_TOAST[move], { name: done[0]!.name })
        : [
            t(`projects.bulkDone.${move}`, { count: done.length }),
            ...(skipped > 0 ? [t("projects.bulkSkipped", { count: skipped })] : [])
          ].join(" · ");
    setUndo({
      message,
      failedKey: MOVE_FAILED[inverse],
      revert: async () => {
        for (const project of done) await applyMove(project, inverse);
        unhideRows(doneIds);
        await refreshProjects();
        setRestoredIds(new Set(doneIds));
      }
    });
    try {
      await refreshProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("projects.loadFailed"));
    }
  }

  const moveProject = (project: Project, move: ProjectMove) => moveProjects([project], move);

  async function undoLast() {
    if (!undo) return;
    try {
      setUndoBusy(true);
      setError(null);
      await undo.revert();
      setUndo(null);
    } catch (err) {
      setUndo(null);
      setError(err instanceof Error ? err.message : t(undo.failedKey));
    } finally {
      setUndoBusy(false);
    }
  }

  async function downloadZips(targets: Project[]) {
    setBulkBusy(true);
    setError(null);
    let failed = 0;
    for (const project of targets) {
      try {
        const blob = await downloadProjectArchive(project.id);
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${safeFileName(project.name)}.zip`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 2000);
        // Browsers drop downloads that start all at once.
        await new Promise((resolve) => window.setTimeout(resolve, 350));
      } catch {
        failed += 1;
      }
    }
    setBulkBusy(false);
    if (failed > 0) setError(t("projects.bulkDownloadFailed"));
  }

  /** Adds a tag to the chosen projects that lack it, or removes it from all. */
  async function toggleTag(tag: ProjectTag, assign: boolean, targets: Project[]) {
    const changed = targets.filter((project) => project.tag_ids.includes(tag.id) !== assign);
    if (changed.length === 0) return;
    const ids = changed.map((project) => project.id);
    try {
      setBulkBusy(true);
      setError(null);
      await setProjectTagAssignment(tag.id, ids, assign);
      setUndo({
        message: t(assign ? "projects.tagAdded" : "projects.tagRemoved", { tag: tag.name, count: ids.length }),
        failedKey: "projects.tagFailed",
        revert: async () => {
          await setProjectTagAssignment(tag.id, ids, !assign);
          await refreshProjects();
        }
      });
      await refreshProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("projects.tagFailed"));
    } finally {
      setBulkBusy(false);
    }
  }

  async function saveTag(name: string, color: ProjectTagColor) {
    if (!tagDialog) return;
    const clash = tags.find(
      (tag) => tag.id !== tagDialog.tag?.id && tag.name.toLocaleLowerCase() === name.toLocaleLowerCase()
    );
    if (clash) {
      setTagError(t("projects.tagDuplicate"));
      return;
    }
    try {
      setTagBusy(true);
      setTagError(null);
      if (tagDialog.tag) {
        await updateProjectTag(tagDialog.tag.id, { name, color });
      } else {
        const created = await createProjectTag({ name, color });
        if (tagDialog.assignTo.length > 0) {
          await setProjectTagAssignment(
            created.id,
            tagDialog.assignTo.map((project) => project.id),
            true
          );
          await refreshProjects();
        }
      }
      await queryClient.invalidateQueries({ queryKey: ["project-tags"] });
      setTagDialog(null);
    } catch (err) {
      setTagError(err instanceof Error ? err.message : t("projects.tagFailed"));
    } finally {
      setTagBusy(false);
    }
  }

  async function removeTag() {
    const tag = tagDialog?.tag;
    if (!tag) return;
    try {
      setTagBusy(true);
      setTagError(null);
      await deleteProjectTag(tag.id);
      if (tagOfFilter(filter) === tag.id) setFilter("all");
      await queryClient.invalidateQueries({ queryKey: ["project-tags"] });
      setTagDialog(null);
      await refreshProjects();
    } catch (err) {
      setTagError(err instanceof Error ? err.message : t("projects.tagFailed"));
    } finally {
      setTagBusy(false);
    }
  }

  const editedLabel = (project: Project) => {
    const time = formatRelativeTime(project.last_edited_at, locale);
    if (!project.last_edited_by_name) return time;
    const name =
      currentUserId && project.last_edited_by_user_id === currentUserId
        ? t("projects.ownerYou")
        : project.last_edited_by_name;
    return t("projects.editedBy", { time, name });
  };

  const sortHeader = (key: ProjectSortKey, label: string) => {
    const active = sort.key === key;
    const Icon = !active ? ArrowUpDown : sort.direction === "asc" ? ArrowUp : ArrowDown;
    return (
      <th scope="col" aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}>
        <button
          type="button"
          className={`naskah-sort${active ? " active" : ""}`}
          data-sort={key}
          onClick={() => changeSort(key)}
        >
          {label}
          <Icon size={13} aria-hidden />
        </button>
      </th>
    );
  };

  const filters: { id: ProjectFilter; label: string; icon: ReactNode }[] = [
    { id: "all", label: t("projects.filterAll"), icon: <FolderOpen size={16} aria-hidden /> },
    { id: "mine", label: t("projects.filterMine"), icon: <User size={16} aria-hidden /> },
    { id: "shared", label: t("projects.filterShared"), icon: <Share2 size={16} aria-hidden /> },
    { id: "archived", label: t("projects.archived"), icon: <Archive size={16} aria-hidden /> },
    { id: "trash", label: t("projects.filterTrash"), icon: <Trash2 size={16} aria-hidden /> }
  ];
  const activeFilterLabel = activeTag?.name ?? filters.find((item) => item.id === filter)?.label ?? "";

  const filterButton = (id: ProjectFilter, label: string, icon: ReactNode, count: number) => (
    <button
      key={id}
      type="button"
      className={`naskah-filter${filter === id ? " active" : ""}`}
      aria-current={filter === id ? "page" : undefined}
      onClick={() => changeFilter(id)}
    >
      {/* The highlight glides between filters (view transition). */}
      {filter === id && <span className="naskah-filter-pill" aria-hidden />}
      <span
        className="naskah-filter-content"
        style={{ viewTransitionName: `nf-filter-${id.replace(":", "-")}`, viewTransitionClass: "nf-filter-label" }}
      >
        {icon}
        <span className="naskah-filter-label">{label}</span>
        <span className={`naskah-filter-count${count === 0 ? " is-zero" : ""}`}>{count}</span>
      </span>
    </button>
  );

  return (
    <section className="naskah-dashboard">
      <aside className="naskah-dashboard-sidebar">
        {canCreateProjects ? (
          <div className="naskah-new-project">
            <nve-button
              role="button"
              interaction="emphasis"
              popovertarget={NEW_PROJECT_MENU_ID}
              className="naskah-new-project-trigger"
              data-action="new-project"
            >
              <Plus size={16} aria-hidden />
              {t("projects.newProject")}
              <ChevronDown size={14} aria-hidden />
            </nve-button>
            <nve-dropdown id={NEW_PROJECT_MENU_ID} position="bottom" alignment="start">
              <nve-menu>
                <nve-menu-item role="menuitem" data-action="new-typst" onClick={() => startCreate("typst")}>
                  <FileText size={14} aria-hidden /> {t("projects.newTypst")}
                </nve-menu-item>
                {latexEnabled && (
                  <nve-menu-item role="menuitem" data-action="new-latex" onClick={() => startCreate("latex")}>
                    <FileText size={14} aria-hidden /> {t("projects.newLatex")}
                  </nve-menu-item>
                )}
                <nve-divider />
                <nve-menu-item
                  role="menuitem"
                  onClick={() => {
                    closeNewMenu();
                    navigate("/gallery");
                  }}
                >
                  <LayoutTemplate size={14} aria-hidden /> {t("projects.newFromTemplate")}
                </nve-menu-item>
                {externalGitProviders.length > 0 && (
                  <nve-menu-item
                    role="menuitem"
                    onClick={() => {
                      closeNewMenu();
                      setExternalGitImportDialogOpen(true);
                    }}
                  >
                    <Download size={14} aria-hidden />{" "}
                    {t("externalGit.importFrom", {
                      provider:
                        externalGitProviders.length === 1
                          ? externalGitProviders[0]?.display_name ?? t("externalGit.providerGeneric")
                          : t("externalGit.providerGeneric")
                    })}
                  </nve-menu-item>
                )}
                {pptxImport.visible && (
                  <nve-menu-item
                    role="menuitem"
                    onClick={() => {
                      closeNewMenu();
                      pptxImport.reset();
                      setPptxImportDialogOpen(true);
                    }}
                  >
                    <FileUp size={14} aria-hidden /> {t("processing.importPptx")}
                  </nve-menu-item>
                )}
              </nve-menu>
            </nve-dropdown>
          </div>
        ) : (
          <p className="naskah-new-project-notice" role="note">
            {t("projects.studentNotice")}
          </p>
        )}
        <button
          type="button"
          className="naskah-sidebar-toggle"
          aria-expanded={navOpen}
          aria-controls="naskah-sidebar-panel"
          onClick={() => setNavOpen(true)}
        >
          <PanelLeft size={16} aria-hidden />
          <span className="naskah-filter-label">{activeFilterLabel}</span>
          <ChevronDown size={14} aria-hidden />
        </button>
        {navOpen && <div className="naskah-sidebar-backdrop" aria-hidden onClick={() => setNavOpen(false)} />}
        <div
          id="naskah-sidebar-panel"
          className={`naskah-sidebar-panel${navOpen ? " is-open" : ""}`}
        >
          <div className="naskah-sidebar-panel-head">
            <span>{t("projects.filtersLabel")}</span>
            <UiIconButton tooltip={t("common.close")} label={t("common.close")} onClick={() => setNavOpen(false)}>
              <X size={16} />
            </UiIconButton>
          </div>
          <nav className="naskah-dashboard-filters" aria-label={t("projects.filtersLabel")}>
            {filters.map((item) => filterButton(item.id, item.label, item.icon, counts[item.id as keyof typeof counts]))}
          </nav>
          {organizations.length > 0 && (
            <div className="naskah-dashboard-orgs">
              <span className="naskah-dashboard-section">{t("projects.organizations")}</span>
              {organizations.map((org) => (
                <span key={org.organization_id} className="naskah-dashboard-org">
                  {org.organization_name}
                </span>
              ))}
            </div>
          )}
          <section className="naskah-dashboard-tags" aria-label={t("projects.tags")}>
            <div className="naskah-dashboard-section-row">
              <span className="naskah-dashboard-section">{t("projects.tags")}</span>
              {tags.length > 0 && (
                <UiIconButton
                  tooltip={t("projects.newTag")}
                  label={t("projects.newTag")}
                  data-action="new-tag"
                  onClick={() => {
                    setTagError(null);
                    setTagDialog({ tag: null, assignTo: [] });
                  }}
                >
                  <Plus size={14} />
                </UiIconButton>
              )}
            </div>
            {tags.length === 0 ? (
              <button
                type="button"
                className="naskah-filter naskah-tag-add"
                data-action="new-tag"
                title={t("projects.tagsHint")}
                onClick={() => {
                  setTagError(null);
                  setTagDialog({ tag: null, assignTo: [] });
                }}
              >
                <span className="naskah-filter-content">
                  <Plus size={15} aria-hidden />
                  <span className="naskah-filter-label">{t("projects.newTag")}</span>
                </span>
              </button>
            ) : (
              <div className="naskah-dashboard-filters">
                {tags.map((tag) => (
                  <div key={tag.id} className="naskah-tag-filter-row">
                    {filterButton(`tag:${tag.id}`, tag.name, <TagDot color={tag.color} />, tagCounts.get(tag.id) ?? 0)}
                    <button
                      type="button"
                      className="naskah-tag-edit"
                      aria-label={t("projects.editTag", { name: tag.name })}
                      title={t("projects.editTag", { name: tag.name })}
                      onClick={() => {
                        setTagError(null);
                        setTagDialog({ tag, assignTo: [] });
                      }}
                    >
                      <Pencil size={13} aria-hidden />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
          <StorageSidebarMeter locale={locale} t={t} />
          {/* The app pages drop the site footer; its links live here instead. */}
          <nav className="naskah-sidebar-links" aria-label={t("footer.label")}>
            <Link to="/help">{t("nav.help")}</Link>
            <Link to="/compare">{t("footer.compare")}</Link>
            <Link to="/about">{t("footer.about")}</Link>
          </nav>
        </div>
      </aside>

      <div className="naskah-dashboard-main">
        <header className="naskah-dashboard-header">
          <h1>{activeFilterLabel}</h1>
          <div className="naskah-dashboard-search">
            <Search size={15} aria-hidden />
            <UiInput
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("projects.searchPlaceholder")}
              aria-label={t("projects.searchPlaceholder")}
            />
          </div>
        </header>

        {error && (
          <nve-alert status="danger" role="alert">
            <span>{error}</span>
          </nve-alert>
        )}

        {filter === "trash" && filterTotal > 0 && (
          <p className="naskah-dashboard-note" role="note">
            <Info size={15} aria-hidden />
            <span>{t("projects.trashNote")}</span>
          </p>
        )}

        {selectedProjects.length > 0 && (
          <BulkActionBar
            selected={selectedProjects}
            inTrash={filter === "trash"}
            tags={tags}
            busy={bulkBusy}
            onArchive={(archive) => void moveProjects(selectedProjects, archive ? "archive" : "unarchive")}
            onTrash={() => void moveProjects(selectedProjects, "trash")}
            onRestore={() => void moveProjects(selectedProjects, "restore")}
            onDownload={() => void downloadZips(selectedProjects)}
            onToggleTag={(tag, assign) => void toggleTag(tag, assign, selectedProjects)}
            onNewTag={() => {
              setTagError(null);
              setTagDialog({ tag: null, assignTo: selectedProjects });
            }}
            onClear={clearSelection}
            t={t}
          />
        )}

        {visibleProjects.length === 0 ? (
          <div className="naskah-dashboard-empty">
            <UiEmptyState
              description={t(filter === "trash" && filterTotal === 0 ? "projects.trashEmpty" : "projects.empty")}
            />
          </div>
        ) : (
          <table className="naskah-projects-table" ref={tableRef}>
            <thead>
              <tr>
                <th scope="col" className="naskah-col-select">
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    className="naskah-check"
                    checked={allSelected}
                    aria-label={t("projects.selectAll")}
                    onChange={toggleAll}
                  />
                </th>
                {sortHeader("title", t("projects.tableTitle"))}
                {sortHeader("owner", t("projects.tableOwner"))}
                {sortHeader("edited", t("projects.tableLastEdited"))}
                <th scope="col" className="naskah-col-actions">
                  <span className="naskah-visually-hidden">{t("projects.tableActions")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleProjects.map((project, index) => (
                <tr
                  key={project.id}
                  className={
                    [restoredIds.has(project.id) && "is-restored", selectedIds.has(project.id) && "is-selected"]
                      .filter(Boolean)
                      .join(" ") || undefined
                  }
                >
                  <td className="naskah-col-select">
                    <input
                      type="checkbox"
                      className="naskah-check"
                      checked={selectedIds.has(project.id)}
                      aria-label={t("projects.selectProject", { name: project.name })}
                      onChange={() => undefined}
                      onClick={(event) => toggleSelected(index, event.shiftKey)}
                    />
                  </td>
                  <td className="naskah-col-title">
                    <button
                      type="button"
                      className="naskah-project-link"
                      data-action="open-project"
                      onClick={() => navigate(`/project/${project.id}`)}
                    >
                      {project.name}
                    </button>
                    {showProjectType && (
                      <span className={`naskah-type naskah-type--${project.project_type}`}>
                        {project.project_type === "latex" ? "LaTeX" : "Typst"}
                      </span>
                    )}
                    {project.is_template && <UiBadge tone="accent">{t("projects.templateBadge")}</UiBadge>}
                    {project.tag_ids.map((id) => {
                      const tag = tagsById.get(id);
                      return tag ? <TagChip key={id} tag={tag} /> : null;
                    })}
                  </td>
                  <td className="naskah-col-owner" data-label={t("projects.tableOwner")}>
                    {project.my_role === "Owner" ? t("projects.ownerYou") : project.owner_display_name}
                  </td>
                  <td
                    className="naskah-col-edited"
                    data-label={t("projects.tableLastEdited")}
                    title={formatDateTime(locale, project.last_edited_at)}
                  >
                    {editedLabel(project)}
                  </td>
                  <td className="naskah-col-actions">
                    {project.trashed ? (
                      <>
                        <UiIconButton
                          tooltip={t("projects.restore")}
                          label={t("projects.restore")}
                          disabled={busyProjectId === project.id}
                          onClick={() => void moveProject(project, "restore")}
                        >
                          <RotateCcw size={15} />
                        </UiIconButton>
                        <UiIconButton
                          tooltip={t("projects.delete")}
                          label={t("projects.deleteNamed", { name: project.name })}
                          onClick={() => {
                            setError(null);
                            setDeleteDialog({ project, typed: "" });
                          }}
                        >
                          <Trash2 size={15} />
                        </UiIconButton>
                      </>
                    ) : (
                      <>
                        <UiIconButton
                          tooltip={t("projects.rename")}
                          label={t("projects.rename")}
                          disabled={project.my_role !== "Owner"}
                          onClick={() => setRenameDialog({ project, name: project.name })}
                        >
                          <Pencil size={15} />
                        </UiIconButton>
                        {canCreateProjects && (
                          <UiIconButton
                            tooltip={t("projects.copy")}
                            label={t("projects.copy")}
                            onClick={() =>
                              setCopyDialog({ project, name: `${project.name} ${t("projects.copySuffix")}` })
                            }
                          >
                            <Copy size={15} />
                          </UiIconButton>
                        )}
                        <UiIconButton
                          tooltip={project.archived ? t("projects.unarchive") : t("projects.archive")}
                          label={project.archived ? t("projects.unarchive") : t("projects.archive")}
                          disabled={busyProjectId === project.id}
                          onClick={() => void moveProject(project, project.archived ? "unarchive" : "archive")}
                        >
                          {project.archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
                        </UiIconButton>
                        {project.my_role === "Owner" && (
                          <UiIconButton
                            tooltip={t("projects.moveToTrash")}
                            label={t("projects.moveToTrash")}
                            disabled={busyProjectId === project.id}
                            onClick={() => void moveProject(project, "trash")}
                          >
                            <Trash2 size={15} />
                          </UiIconButton>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {filterTotal > 0 && (
          <p className="naskah-dashboard-count" aria-live="polite">
            {t("projects.showingCount", { shown: visibleProjects.length, total: filterTotal })}
          </p>
        )}
      </div>

      {undo && (
        <UndoToast
          message={undo.message}
          undoLabel={t("projects.undo")}
          closeLabel={t("common.close")}
          busy={undoBusy}
          onUndo={() => void undoLast()}
          onClose={() => setUndo(null)}
        />
      )}

      <TagDialog
        open={!!tagDialog}
        tag={tagDialog?.tag ?? null}
        busy={tagBusy}
        error={tagError}
        onClose={() => setTagDialog(null)}
        onSave={(name, color) => void saveTag(name, color)}
        onDelete={() => void removeTag()}
        t={t}
      />

      <UiDialog
        open={!!createDialog}
        title={
          createDialog?.type === "latex" ? t("projects.newLatex") : t("projects.newTypst")
        }
        onClose={() => setCreateDialog(null)}
        actions={
          <>
            <UiButton onClick={() => setCreateDialog(null)}>{t("common.cancel")}</UiButton>
            <UiButton variant="primary" data-action="create-project" onClick={submitCreate} disabled={createBusy}>
              {t("projects.createAction")}
            </UiButton>
          </>
        }
      >
        <form
          className="naskah-create-form"
          onSubmit={(event) => {
            event.preventDefault();
            void submitCreate();
          }}
        >
          <UiInput
            ref={createNameRef}
            name="project-name"
            label={t("projects.namePlaceholder")}
            value={createDialog?.name ?? ""}
            onChange={(event) => setCreateDialog((current) => (current ? { ...current, name: event.target.value } : current))}
            placeholder={t("projects.namePlaceholder")}
            error={
              createIssue === "required"
                ? t("projects.nameRequired")
                : createIssue === "duplicate"
                  ? t("projects.nameDuplicate")
                  : undefined
            }
          />
          {createDialog?.type === "latex" && (
            <UiSelect
              label={t("settings.latexEngine")}
              value={createDialog.engine}
              onChange={(event) =>
                setCreateDialog((current) =>
                  current ? { ...current, engine: event.target.value === "pdftex" ? "pdftex" : "xetex" } : current
                )
              }
            >
              <option value="xetex">XeTeX</option>
              <option value="pdftex">pdfTeX</option>
            </UiSelect>
          )}
        </form>
      </UiDialog>

      <UiDialog
        open={!!renameDialog}
        title={t("projects.renameDialogTitle")}
        onClose={() => setRenameDialog(null)}
        actions={
          <>
            <UiButton onClick={() => setRenameDialog(null)}>{t("common.cancel")}</UiButton>
            <UiButton variant="primary" onClick={submitRename} disabled={dialogBusy || !renameDialog?.name.trim()}>
              {dialogBusy ? t("projects.renaming") : t("projects.renameAction")}
            </UiButton>
          </>
        }
      >
        <UiInput
          label={t("projects.namePlaceholder")}
          value={renameDialog?.name ?? ""}
          onChange={(event) => setRenameDialog((current) => (current ? { ...current, name: event.target.value } : current))}
        />
      </UiDialog>

      <UiDialog
        open={!!copyDialog}
        title={t("projects.copyDialogTitle")}
        description={copyDialog ? `${t("projects.copyDialogHint")} ${copyDialog.project.name}` : undefined}
        onClose={() => setCopyDialog(null)}
        actions={
          <>
            <UiButton onClick={() => setCopyDialog(null)}>{t("common.cancel")}</UiButton>
            <UiButton variant="primary" onClick={submitCopy} disabled={dialogBusy || !copyDialog?.name.trim()}>
              {dialogBusy ? t("projects.copying") : t("projects.copyAction")}
            </UiButton>
          </>
        }
      >
        <UiInput
          label={t("projects.namePlaceholder")}
          value={copyDialog?.name ?? ""}
          onChange={(event) => setCopyDialog((current) => (current ? { ...current, name: event.target.value } : current))}
        />
      </UiDialog>

      <UiDialog
        open={!!deleteDialog}
        title={t("projects.deleteDialogTitle")}
        description={
          deleteDialog ? t("projects.deleteDialogHint", { name: deleteDialog.project.name }) : undefined
        }
        onClose={() => setDeleteDialog(null)}
        actions={
          <>
            <UiButton onClick={() => setDeleteDialog(null)}>{t("common.cancel")}</UiButton>
            <UiButton
              variant="danger"
              data-action="delete-project"
              onClick={submitDelete}
              disabled={
                dialogBusy ||
                !deleteDialog ||
                deleteDialog.typed.trim() !== deleteDialog.project.name.trim()
              }
            >
              {dialogBusy ? t("projects.deleting") : t("projects.deleteAction")}
            </UiButton>
          </>
        }
      >
        <UiInput
          label={t("projects.deleteTypeName")}
          autoComplete="off"
          value={deleteDialog?.typed ?? ""}
          onChange={(event) =>
            setDeleteDialog((current) => (current ? { ...current, typed: event.target.value } : current))
          }
        />
      </UiDialog>

      {externalGitProviders.length > 0 && (
        <ExternalGitImportDialog
          open={externalGitImportDialogOpen}
          providers={externalGitProviders}
          enabledProjectTypes={enabledProjectTypes}
          onClose={() => {
            setExternalGitImportDialogOpen(false);
            void refreshProjects();
          }}
          onComplete={async (projectId) => {
            await refreshProjects();
            setExternalGitImportDialogOpen(false);
            navigate(`/project/${projectId}`);
          }}
          t={t}
        />
      )}
      {pptxImport.visible && (
        <PptxImportDialog
          open={pptxImportDialogOpen}
          state={pptxImport.state}
          reason={pptxImport.reason}
          pending={pptxImport.pending}
          error={pptxImport.error}
          inputProfileSelector={pptxImport.inputProfileSelector}
          locale={locale}
          onClose={() => setPptxImportDialogOpen(false)}
          onSubmit={(file, inputProfile) => pptxImport.submit({ file, inputProfile })}
          t={t}
        />
      )}
    </section>
  );
}
