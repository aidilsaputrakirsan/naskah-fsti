import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  Archive,
  ArchiveRestore,
  ChevronDown,
  Copy,
  Download,
  FileText,
  FileUp,
  FolderOpen,
  LayoutTemplate,
  Pencil,
  Trash2,
  Plus,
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
import "@/pages/naskah-projects.css";

export type ProjectFilter = "all" | "mine" | "shared" | "archived";

const NEW_PROJECT_MENU_ID = "naskah-new-project-menu";

/** Overleaf-style sidebar filters over the project list. */
export function filterProjects(projects: Project[], filter: ProjectFilter, search: string) {
  const keyword = search.trim().toLowerCase();
  return projects
    .filter((project) => !project.is_template)
    .filter((project) => (filter === "archived" ? project.archived : !project.archived))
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
  locale: UiLocale;
  t: Translator;
}) {
  const projectCatalog = useProjectCatalog();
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
  const createNameRef = useRef<HTMLInputElement | null>(null);
  const pptxImport = usePptxImport({ userId: processingUserId ?? null, enabled: !!processingUserId });
  const latexEnabled = enabledProjectTypes.includes("latex");
  const showProjectType = enabledProjectTypes.length > 1;

  const visibleProjects = useMemo(() => filterProjects(projects, filter, search), [projects, filter, search]);
  const counts = useMemo(
    () => ({
      all: filterProjects(projects, "all", "").length,
      mine: filterProjects(projects, "mine", "").length,
      shared: filterProjects(projects, "shared", "").length,
      archived: filterProjects(projects, "archived", "").length
    }),
    [projects]
  );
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
      await refreshProjects();
    } catch (err) {
      setDeleteDialog(null);
      setError(err instanceof Error ? err.message : t("projects.deleteFailed"));
    } finally {
      setDialogBusy(false);
    }
  }

  async function toggleArchived(project: Project) {
    try {
      setError(null);
      setBusyProjectId(project.id);
      await projectCatalog.setArchived(project.id, !project.archived);
      await refreshProjects();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t(project.archived ? "projects.unarchiveFailed" : "projects.archiveFailed")
      );
    } finally {
      setBusyProjectId(null);
    }
  }

  const filters: { id: ProjectFilter; label: string; icon: ReactNode }[] = [
    { id: "all", label: t("projects.filterAll"), icon: <FolderOpen size={16} aria-hidden /> },
    { id: "mine", label: t("projects.filterMine"), icon: <User size={16} aria-hidden /> },
    { id: "shared", label: t("projects.filterShared"), icon: <Share2 size={16} aria-hidden /> },
    { id: "archived", label: t("projects.archived"), icon: <Archive size={16} aria-hidden /> }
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
              onClick={() => setFilter(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
              <span className="naskah-filter-count">{counts[item.id]}</span>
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

        {visibleProjects.length === 0 ? (
          <div className="naskah-dashboard-empty">
            <UiEmptyState description={t("projects.empty")} />
          </div>
        ) : (
          <table className="naskah-projects-table">
            <thead>
              <tr>
                <th scope="col">{t("projects.tableTitle")}</th>
                <th scope="col">{t("projects.tableOwner")}</th>
                <th scope="col">{t("projects.tableLastEdited")}</th>
                <th scope="col" className="naskah-col-actions">
                  <span className="naskah-visually-hidden">{t("projects.tableActions")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleProjects.map((project) => (
                <tr key={project.id}>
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
                    {formatRelativeTime(project.last_edited_at, locale)}
                  </td>
                  <td className="naskah-col-actions">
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
                      onClick={() => void toggleArchived(project)}
                    >
                      {project.archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
                    </UiIconButton>
                    {project.my_role === "Owner" && (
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
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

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
