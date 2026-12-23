import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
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
  Pencil,
  Trash2,
  Plus,
  RotateCcw,
  Search,
  Share2,
  User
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
  deleteProjectPermanently,
  setProjectTrashed,
  type ExternalGitProvider,
  type OrganizationMembership,
  type Project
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
import "@/pages/naskah-projects.css";

export type ProjectFilter = "all" | "mine" | "shared" | "archived" | "trash";

const NEW_PROJECT_MENU_ID = "naskah-new-project-menu";

/** Overleaf-style sidebar filters over the project list. */
export function filterProjects(projects: Project[], filter: ProjectFilter, search: string) {
  const keyword = search.trim().toLowerCase();
  return projects
    .filter((project) => !project.is_template)
    // Naskah FSTI: the trash holds a project whatever its archive state.
    .filter((project) => (filter === "trash" ? project.trashed : !project.trashed))
    .filter((project) => filter === "trash" || (filter === "archived" ? project.archived : !project.archived))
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
type UndoState = { project: Project; move: ProjectMove };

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
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);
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
  const [leftIds, setLeftIds] = useState<ReadonlySet<string>>(() => new Set());
  const [undo, setUndo] = useState<UndoState | null>(null);
  const [undoBusy, setUndoBusy] = useState(false);
  const [restoredId, setRestoredId] = useState<string | null>(null);
  const createNameRef = useRef<HTMLInputElement | null>(null);
  const tableRef = useRef<HTMLTableElement | null>(null);
  const pptxImport = usePptxImport({ userId: processingUserId ?? null, enabled: !!processingUserId });
  const latexEnabled = enabledProjectTypes.includes("latex");
  const showProjectType = enabledProjectTypes.length > 1;

  const filteredProjects = useMemo(
    () => filterProjects(projects, filter, search).filter((project) => !leftIds.has(project.id)),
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
  const filterTotal = counts[filter];

  // A refreshed list already reflects the archive, so the local hiding can go.
  useEffect(() => setLeftIds(new Set()), [projects]);

  useEffect(() => {
    if (!restoredId) return;
    const timer = window.setTimeout(() => setRestoredId(null), 1600);
    return () => window.clearTimeout(timer);
  }, [restoredId]);

  const changeFilter = (next: ProjectFilter) => {
    if (next === filter) return;
    updateWithListTransition(tableRef.current, () => setFilter(next));
  };
  const hideRow = (projectId: string) =>
    updateWithListTransition(tableRef.current, () =>
      setLeftIds((current) => new Set(current).add(projectId))
    );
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
      hideRow(deleteDialog.project.id);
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

  async function moveProject(project: Project, move: ProjectMove) {
    try {
      setError(null);
      setBusyProjectId(project.id);
      await applyMove(project, move);
      // The row leaves the current filter: let it fade out while the rest slide up.
      hideRow(project.id);
      setUndo({ project, move });
      await refreshProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : t(MOVE_FAILED[move]));
    } finally {
      setBusyProjectId(null);
    }
  }

  async function undoMove() {
    if (!undo) return;
    const { project, move } = undo;
    const inverse = MOVE_INVERSE[move];
    try {
      setUndoBusy(true);
      setError(null);
      await applyMove(project, inverse);
      setUndo(null);
      setLeftIds((current) => {
        const next = new Set(current);
        next.delete(project.id);
        return next;
      });
      await refreshProjects();
      setRestoredId(project.id);
    } catch (err) {
      setUndo(null);
      setError(err instanceof Error ? err.message : t(MOVE_FAILED[inverse]));
    } finally {
      setUndoBusy(false);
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
  const activeFilterLabel = filters.find((item) => item.id === filter)?.label ?? "";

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
        <nav className="naskah-dashboard-filters" aria-label={t("projects.filtersLabel")}>
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`naskah-filter${filter === item.id ? " active" : ""}`}
              aria-current={filter === item.id ? "page" : undefined}
              onClick={() => changeFilter(item.id)}
            >
              {/* The highlight glides between filters (view transition). */}
              {filter === item.id && <span className="naskah-filter-pill" aria-hidden />}
              <span className="naskah-filter-content" style={{ viewTransitionName: `nf-filter-${item.id}` }}>
                {item.icon}
                <span>{item.label}</span>
                <span className={`naskah-filter-count${counts[item.id] === 0 ? " is-zero" : ""}`}>
                  {counts[item.id]}
                </span>
              </span>
            </button>
          ))}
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
        <StorageSidebarMeter locale={locale} t={t} />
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
                {sortHeader("title", t("projects.tableTitle"))}
                {sortHeader("owner", t("projects.tableOwner"))}
                {sortHeader("edited", t("projects.tableLastEdited"))}
                <th scope="col" className="naskah-col-actions">
                  <span className="naskah-visually-hidden">{t("projects.tableActions")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleProjects.map((project) => (
                <tr key={project.id} className={restoredId === project.id ? "is-restored" : undefined}>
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
          message={t(MOVE_TOAST[undo.move], { name: undo.project.name })}
          undoLabel={t("projects.undo")}
          closeLabel={t("common.close")}
          busy={undoBusy}
          onUndo={() => void undoMove()}
          onClose={() => setUndo(null)}
        />
      )}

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
