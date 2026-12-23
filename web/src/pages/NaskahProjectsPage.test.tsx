// @vitest-environment jsdom

import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  PropsWithChildren,
  ReactNode,
  SelectHTMLAttributes
} from "react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createProject,
  createProjectTag,
  deleteProjectPermanently,
  listProjectTags,
  setProjectArchived,
  setProjectTagAssignment,
  setProjectTrashed,
  type Project
} from "@/lib/api";
import type { Translator } from "@/lib/i18n";
import { NaskahProjectsPage, filterProjects } from "@/pages/NaskahProjectsPage";
import { ApplicationRuntimeProvider } from "@/composition/applicationRuntime";
import { coreProjectCatalog } from "@/projects/coreProjectCatalog";
import { createTestApplicationRuntime } from "@/testSupport/applicationRuntime";

vi.mock("@/lib/api", () => ({
  copyProject: vi.fn(),
  getProcessingCapabilities: vi.fn(),
  createProject: vi.fn(),
  createProjectTag: vi.fn(),
  deleteProjectTag: vi.fn(),
  downloadProjectArchive: vi.fn(),
  listProjectTags: vi.fn().mockResolvedValue({ tags: [] }),
  setProjectTagAssignment: vi.fn(),
  updateProjectTag: vi.fn(),
  deleteProjectPermanently: vi.fn(),
  getMyStorage: vi.fn().mockResolvedValue({ used_bytes: 1048576, quota_bytes: 1073741824, quota_source: "role" }),
  listProjects: vi.fn(),
  projectThumbnailUrl: vi.fn(),
  renameProject: vi.fn(),
  setProjectArchived: vi.fn(),
  setProjectTrashed: vi.fn(),
  uploadProjectThumbnail: vi.fn()
}));

vi.mock("@/components/ui", () => ({
  UiBadge: ({ children }: PropsWithChildren) => <span>{children}</span>,
  UiButton: ({
    children,
    variant: _variant,
    ...props
  }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string }) => <button {...props}>{children}</button>,
  UiDialog: ({ open, title, children, actions }: PropsWithChildren<{ open: boolean; title?: ReactNode; actions?: ReactNode }>) =>
    open ? (
      <div role="dialog">
        <h2>{title}</h2>
        {children}
        {actions}
      </div>
    ) : null,
  UiEmptyState: ({ description }: { description?: ReactNode }) => <div>{description}</div>,
  UiIconButton: ({
    children,
    tooltip: _tooltip,
    label,
    ...props
  }: ButtonHTMLAttributes<HTMLButtonElement> & { tooltip: string; label: string }) => (
    <button {...props} aria-label={label}>{children}</button>
  ),
  UiInput: ({
    label,
    error,
    ...props
  }: InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode; error?: ReactNode }) => (
    <label>
      {label}
      <input {...props} />
      {error && <span role="alert">{error}</span>}
    </label>
  ),
  UiSelect: ({ label, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label?: ReactNode }) => (
    <label>
      {label}
      <select {...props}>{children}</select>
    </label>
  )
}));

vi.mock("@/pages/projects/ExternalGitImportDialog", () => ({ ExternalGitImportDialog: () => null }));

const t: Translator = (key) => key;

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

const projects = [
  project({ id: "a", name: "Laporan Hibah", last_edited_at: "2026-07-14T00:00:00Z" }),
  project({ id: "b", name: "Modul Ajar", my_role: "ReadWrite", owner_display_name: "dosen.dua" }),
  project({ id: "c", name: "Catatan Lama", archived: true }),
  project({ id: "d", name: "Template Prodi", is_template: true }),
  project({ id: "e", name: "Draf Usang", trashed: true, archived: true })
];

function renderPage(list: Project[] = projects, canCreateProjects = true) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <ApplicationRuntimeProvider runtime={createTestApplicationRuntime({ projects: coreProjectCatalog })}>
        <MemoryRouter>
          <NaskahProjectsPage
            projects={list}
            currentUserId="u1"
            organizations={[]}
            enabledProjectTypes={["typst", "latex"]}
            externalGitProviders={[]}
            refreshProjects={vi.fn().mockResolvedValue(undefined)}
            canCreateProjects={canCreateProjects}
            locale="en"
            t={t}
          />
        </MemoryRouter>
      </ApplicationRuntimeProvider>
    </QueryClientProvider>
  );
}

afterEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
});

describe("filterProjects", () => {
  it("separates own, shared, and archived projects and hides templates", () => {
    expect(filterProjects(projects, "all", "").map((p) => p.id)).toEqual(["a", "b"]);
    expect(filterProjects(projects, "mine", "").map((p) => p.id)).toEqual(["a"]);
    expect(filterProjects(projects, "shared", "").map((p) => p.id)).toEqual(["b"]);
    expect(filterProjects(projects, "archived", "").map((p) => p.id)).toEqual(["c"]);
    expect(filterProjects(projects, "trash", "").map((p) => p.id)).toEqual(["e"]);
  });

  it("searches by project name and owner", () => {
    expect(filterProjects(projects, "all", "hibah").map((p) => p.id)).toEqual(["a"]);
    expect(filterProjects(projects, "all", "DOSEN.DUA").map((p) => p.id)).toEqual(["b"]);
  });
});

describe("NaskahProjectsPage", () => {
  it("replaces project creation with a notice for student accounts", () => {
    renderPage(projects, false);
    expect(screen.queryByText("projects.newProject")).toBeNull();
    expect(screen.queryByText("projects.newTypst")).toBeNull();
    expect(screen.getByRole("note").textContent).toBe("projects.studentNotice");
    expect(screen.queryByRole("button", { name: "projects.copy" })).toBeNull();
    expect(within(screen.getByRole("table")).getByText("dosen.dua")).toBeTruthy();
  });

  it("lists projects in a table and switches filters from the sidebar", () => {
    renderPage();
    const table = screen.getByRole("table");
    expect(within(table).getByRole("button", { name: "Laporan Hibah" })).toBeTruthy();
    expect(within(table).getByText("projects.ownerYou")).toBeTruthy();
    expect(within(table).getByText("dosen.dua")).toBeTruthy();
    expect(within(table).queryByText("Template Prodi")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /projects\.archived/ }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("projects.archived");
    expect(within(screen.getByRole("table")).getByText("Catatan Lama")).toBeTruthy();
  });

  it("opens the sidebar as a drawer and closes it on a filter or Escape", () => {
    renderPage();
    const toggle = document.querySelector(".naskah-sidebar-toggle") as HTMLElement;
    const panel = document.getElementById("naskah-sidebar-panel") as HTMLElement;
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(panel.classList.contains("is-open")).toBe(false);

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(panel.classList.contains("is-open")).toBe(true);
    fireEvent.click(within(panel).getByRole("button", { name: /projects\.archived/ }));
    expect(panel.classList.contains("is-open")).toBe(false);
    expect(toggle.textContent).toContain("projects.archived");

    fireEvent.click(toggle);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(panel.classList.contains("is-open")).toBe(false);
  });

  it("carries the footer links and a first-tag button in the sidebar", () => {
    renderPage();
    const links = screen.getByRole("navigation", { name: "footer.label" });
    expect(within(links).getByRole("link", { name: "footer.compare" }).getAttribute("href")).toBe("/compare");
    expect(within(links).getByRole("link", { name: "footer.about" }).getAttribute("href")).toBe("/about");
    fireEvent.click(screen.getByRole("button", { name: "projects.newTag" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("validates the name in the new-project dialog before creating", () => {
    renderPage();
    fireEvent.click(screen.getByText("projects.newTypst"));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "projects.createAction" }));
    expect(createProject).not.toHaveBeenCalled();
    expect(within(dialog).getByRole("alert").textContent).toBe("projects.nameRequired");

    fireEvent.change(within(dialog).getByPlaceholderText("projects.namePlaceholder"), {
      target: { value: " LAPORAN HIBAH " }
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "projects.createAction" }));
    expect(createProject).not.toHaveBeenCalled();
    expect(within(dialog).getByRole("alert").textContent).toBe("projects.nameDuplicate");
  });

  it("offers a LaTeX engine choice only for LaTeX projects", () => {
    renderPage();
    fireEvent.click(screen.getByText("projects.newLatex"));
    expect(within(screen.getByRole("dialog")).getByText("settings.latexEngine")).toBeTruthy();
  });

  it("sorts by a column header and remembers the choice", () => {
    renderPage([
      project({ id: "a", name: "Bab 2", last_edited_at: "2026-07-14T00:00:00Z" }),
      project({ id: "b", name: "Abstrak", last_edited_at: "2026-07-12T00:00:00Z" })
    ]);
    const rowNames = () =>
      within(screen.getByRole("table"))
        .getAllByRole("button", { name: /Bab 2|Abstrak/ })
        .map((button) => button.textContent);
    expect(rowNames()).toEqual(["Bab 2", "Abstrak"]);
    const header = screen.getByRole("button", { name: "projects.tableTitle" });
    fireEvent.click(header);
    expect(rowNames()).toEqual(["Abstrak", "Bab 2"]);
    expect(header.closest("th")?.getAttribute("aria-sort")).toBe("ascending");
    expect(window.localStorage.getItem("naskah-fsti.projects.sort")).toContain("title");
  });

  it("says how many projects the search shows out of the current filter", () => {
    renderPage();
    expect(screen.getByText("projects.showingCount").textContent).toBe("projects.showingCount");
    fireEvent.change(screen.getByLabelText("projects.searchPlaceholder"), { target: { value: "hibah" } });
    expect(within(screen.getByRole("table")).queryByText("Modul Ajar")).toBeNull();
  });

  it("hides an archived project at once and offers to undo it", async () => {
    vi.mocked(setProjectArchived).mockResolvedValue(undefined);
    renderPage();
    fireEvent.click(within(screen.getByRole("table")).getAllByRole("button", { name: "projects.archive" })[0]!);
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("projects.archivedToast"));
    expect(setProjectArchived).toHaveBeenCalledWith("a", true);
    expect(within(screen.getByRole("table")).queryByText("Laporan Hibah")).toBeNull();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "projects.undo" }));
    });
    expect(setProjectArchived).toHaveBeenLastCalledWith("a", false);
    expect(screen.queryByText("projects.undo")).toBeNull();
  });

  it("moves an owned project to the trash, and deletes for good only from there", async () => {
    vi.mocked(setProjectTrashed).mockResolvedValue(undefined);
    vi.mocked(deleteProjectPermanently).mockResolvedValue(undefined);
    renderPage();
    const firstRow = within(screen.getByRole("table")).getAllByRole("row")[1]!;
    expect(within(firstRow).queryByRole("button", { name: "projects.deleteNamed" })).toBeNull();
    fireEvent.click(within(firstRow).getByRole("button", { name: "projects.moveToTrash" }));
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("projects.trashedToast"));
    expect(setProjectTrashed).toHaveBeenCalledWith("a", true);

    fireEvent.click(screen.getByRole("button", { name: /projects\.filterTrash/ }));
    expect(screen.getByRole("note").textContent).toBe("projects.trashNote");
    const trashRow = within(screen.getByRole("table")).getAllByRole("row")[1]!;
    expect(within(trashRow).getByText("Draf Usang")).toBeTruthy();
    expect(within(trashRow).queryByRole("button", { name: "projects.archive" })).toBeNull();
    fireEvent.click(within(trashRow).getByRole("button", { name: "projects.restore" }));
    await waitFor(() => expect(setProjectTrashed).toHaveBeenLastCalledWith("e", false));
  });

  it("names who edited last, calling the user's own edits You", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-07-14T00:05:00Z"));
    try {
      renderPage([
        project({ id: "a", name: "Milik saya", last_edited_by_user_id: "u1", last_edited_by_name: "Aidil" }),
        project({ id: "b", name: "Bersama", last_edited_by_user_id: "u2", last_edited_by_name: "Budi" }),
        project({ id: "c", name: "Tanpa jejak" })
      ]);
      const edited = Array.from(document.querySelectorAll(".naskah-col-edited")).map((cell) => cell.textContent);
      expect(edited).toEqual(["projects.editedBy", "projects.editedBy", expect.not.stringContaining("editedBy")]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("checks a run of projects with shift-click and trashes them together", async () => {
    vi.mocked(setProjectArchived).mockResolvedValue(undefined);
    renderPage([
      project({ id: "a", name: "Satu", last_edited_at: "2026-07-14T00:00:04Z" }),
      project({ id: "b", name: "Dua", last_edited_at: "2026-07-14T00:00:03Z" }),
      project({ id: "c", name: "Tiga", last_edited_at: "2026-07-14T00:00:02Z", my_role: "ReadWrite" }),
      project({ id: "d", name: "Empat", last_edited_at: "2026-07-14T00:00:01Z" })
    ]);
    const boxes = screen.getAllByRole("checkbox", { name: "projects.selectProject" });
    fireEvent.click(boxes[0]!);
    expect(screen.getByRole("toolbar").textContent).toContain("projects.selectedCount");
    fireEvent.click(boxes[2]!, { shiftKey: true });
    expect(boxes.slice(0, 3).every((box) => (box as HTMLInputElement).checked)).toBe(true);
    expect((boxes[3] as HTMLInputElement).checked).toBe(false);
    const selectAll = screen.getByRole("checkbox", { name: "projects.selectAll" }) as HTMLInputElement;
    expect(selectAll.indeterminate).toBe(true);

    // Trash is owner-only: the shared project is skipped and the rest go.
    vi.mocked(setProjectTrashed).mockResolvedValue(undefined);
    fireEvent.click(within(screen.getByRole("toolbar")).getByRole("button", { name: /projects\.moveToTrash/ }));
    await waitFor(() => expect(setProjectTrashed).toHaveBeenCalledTimes(2));
    expect(screen.getByRole("status").textContent).toContain("projects.bulkSkipped");
    expect(screen.queryByRole("toolbar")).toBeNull();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "projects.undo" }));
    });
    expect(setProjectTrashed).toHaveBeenLastCalledWith("b", false);
  });

  it("filters by a tag and tags the checked projects from the bar", async () => {
    vi.mocked(listProjectTags).mockResolvedValue({ tags: [{ id: "t1", name: "Penelitian", color: "green" }] });
    vi.mocked(setProjectTagAssignment).mockResolvedValue(undefined);
    renderPage([
      project({ id: "a", name: "Hibah", tag_ids: ["t1"] }),
      project({ id: "b", name: "Modul" }),
      project({ id: "c", name: "Lama", archived: true, tag_ids: ["t1"] })
    ]);
    const tagFilter = await screen.findByRole("button", { name: /Penelitian/ });
    expect(within(screen.getByRole("table")).getByText("Penelitian")).toBeTruthy();
    fireEvent.click(tagFilter);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Penelitian");
    // A tag also shows its archived projects.
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(3);

    fireEvent.click(screen.getByRole("button", { name: /projects\.filterAll/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: "projects.selectAll" }));
    const item = document.querySelector('[data-tag-id="t1"]') as HTMLElement;
    expect(item.getAttribute("aria-checked")).toBe("mixed");
    fireEvent.click(item);
    await waitFor(() => expect(setProjectTagAssignment).toHaveBeenCalledWith("t1", ["b"], true));
  });

  it("creates a tag for the checked projects", async () => {
    vi.mocked(createProjectTag).mockResolvedValue({ id: "t9", name: "Mengajar", color: "blue" });
    vi.mocked(setProjectTagAssignment).mockResolvedValue(undefined);
    renderPage([project({ id: "a", name: "Modul" })]);
    fireEvent.click(screen.getByRole("checkbox", { name: "projects.selectAll" }));
    fireEvent.click(document.querySelector('[data-action="bulk-new-tag"]') as HTMLElement);
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/projects\.tagName/), { target: { value: " Mengajar " } });
    fireEvent.click(within(dialog).getByLabelText("projects.tagColor.blue"));
    fireEvent.click(within(dialog).getByRole("button", { name: "projects.tagCreate" }));
    await waitFor(() => expect(setProjectTagAssignment).toHaveBeenCalledWith("t9", ["a"], true));
    expect(createProjectTag).toHaveBeenCalledWith({ name: "Mengajar", color: "blue" });
  });

  it("keeps archived projects in a tag view instead of hiding them", async () => {
    vi.mocked(listProjectTags).mockResolvedValue({ tags: [{ id: "t1", name: "Penelitian", color: "green" }] });
    vi.mocked(setProjectArchived).mockResolvedValue(undefined);
    renderPage([project({ id: "a", name: "Hibah", tag_ids: ["t1"] })]);
    fireEvent.click(await screen.findByRole("button", { name: /Penelitian/ }));
    fireEvent.click(within(screen.getByRole("table")).getByRole("button", { name: "projects.archive" }));
    await waitFor(() => expect(setProjectArchived).toHaveBeenCalledWith("a", true));
    expect(within(screen.getByRole("table")).getByText("Hibah")).toBeTruthy();
  });

  it("refuses a second tag with the same name before asking the server", async () => {
    vi.mocked(listProjectTags).mockResolvedValue({ tags: [{ id: "t1", name: "Penelitian", color: "green" }] });
    renderPage();
    await screen.findByRole("button", { name: /Penelitian/ });
    fireEvent.click(document.querySelector('[data-action="new-tag"]') as HTMLElement);
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/projects\.tagName/), { target: { value: "PENELITIAN" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "projects.tagCreate" }));
    expect(within(dialog).getByRole("alert").textContent).toBe("projects.tagDuplicate");
    expect(createProjectTag).not.toHaveBeenCalled();
  });
});
