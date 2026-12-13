// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ButtonHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";
import { CommentsPanel, commentsWorkspacePanel, COMMENTS_PANEL_ID } from "@/features/comments";
import { groupCommentThreads } from "@/features/comments/commentThreads";
import type { ProjectCommentsController } from "@/features/comments/useProjectComments";
import type { ProjectComment } from "@/lib/api/types";
import { translate } from "@/lib/i18n";

vi.mock("@/components/ui", () => ({
  UiButton: ({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string; size?: string }) => {
    const { variant: _variant, size: _size, ...rest } = props as typeof props & { variant?: string; size?: string };
    return <button {...rest}>{children}</button>;
  },
  UiBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  UiTextarea: (props: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...props} />
}));

const t = (key: string, values?: Record<string, string | number>) => translate("id", key, values);

function comment(partial: Partial<ProjectComment> & { id: string }): ProjectComment {
  return {
    body: "isi",
    created_at: "2026-12-13T10:00:00Z",
    author_name: "Dosen A",
    can_delete: false,
    can_edit: false,
    can_resolve: false,
    ...partial
  } as ProjectComment;
}

function controller(comments: ProjectComment[]): ProjectCommentsController {
  return {
    threads: groupCommentThreads(comments),
    loading: false,
    error: null,
    refresh: vi.fn(),
    createThread: vi.fn(async () => comments[0]),
    reply: vi.fn(async () => comments[0]),
    edit: vi.fn(async () => comments[0]),
    setResolved: vi.fn(async () => comments[0]),
    remove: vi.fn(async () => undefined)
  } as unknown as ProjectCommentsController;
}

const baseProps = {
  width: 320,
  activePath: "main.typ",
  activeText: "= Judul\nKalimat pertama.\nKalimat kedua.\n",
  canComment: true,
  getCursorLine: () => 2,
  focusedThreadId: null,
  onReveal: vi.fn(),
  onCancelDraft: vi.fn(),
  locale: "id" as const,
  t
};

describe("commentsWorkspacePanel", () => {
  it("shows the number of open threads in the toolbar label", () => {
    expect(commentsWorkspacePanel(false, 0, t)).toMatchObject({ panel: COMMENTS_PANEL_ID, label: "Komentar" });
    expect(commentsWorkspacePanel(true, 3, t).label).toBe("Komentar (3)");
  });
});

describe("CommentsPanel", () => {
  it("starts a draft on the cursor line and sends it with the quoted text", async () => {
    const onStartDraft = vi.fn();
    const control = controller([]);
    const { rerender } = render(
      <CommentsPanel {...baseProps} controller={control} draft={null} onStartDraft={onStartDraft} />
    );
    fireEvent.click(screen.getByText("Komentari baris kursor"));
    expect(onStartDraft).toHaveBeenCalledWith(2);

    rerender(
      <CommentsPanel
        {...baseProps}
        controller={control}
        draft={{ path: "main.typ", line: 2, quotedText: "Kalimat pertama." }}
        onStartDraft={onStartDraft}
      />
    );
    expect(screen.getByText("Baris 2 di main.typ")).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText(/Tulis komentar/), {
      target: { value: "Perlu sitasi" }
    });
    fireEvent.click(screen.getByText("Kirim"));
    await waitFor(() =>
      expect(control.createThread).toHaveBeenCalledWith({
        document_path: "main.typ",
        line_number: 2,
        quoted_text: "Kalimat pertama.",
        body: "Perlu sitasi"
      })
    );
  });

  it("lists open threads with their current line and resolves them", async () => {
    const control = controller([
      comment({
        id: "a",
        document_path: "main.typ",
        line_number: 1,
        quoted_text: "Kalimat kedua.",
        body: "Kurang jelas",
        can_resolve: true
      }),
      comment({ id: "b", parent_id: "a", body: "Sudah saya ubah", author_name: "Dosen B" }),
      comment({
        id: "c",
        document_path: "main.typ",
        line_number: 2,
        body: "Sudah beres",
        resolved_at: "2026-12-13T11:00:00Z"
      })
    ]);
    render(<CommentsPanel {...baseProps} controller={control} draft={null} onStartDraft={vi.fn()} />);
    expect(screen.getByText("main.typ:3")).toBeTruthy();
    expect(screen.getByText("Sudah saya ubah")).toBeTruthy();
    expect(screen.queryByText("Sudah beres")).toBeNull();
    fireEvent.click(screen.getByText("Selesai"));
    await waitFor(() => expect(control.setResolved).toHaveBeenCalledWith("a", true));
    fireEvent.click(screen.getByText("Selesai (1)"));
    expect(screen.getByText("Sudah beres")).toBeTruthy();
  });

  it("hides the composer for guests", () => {
    render(
      <CommentsPanel
        {...baseProps}
        canComment={false}
        controller={controller([])}
        draft={null}
        onStartDraft={vi.fn()}
      />
    );
    expect(screen.queryByText("Komentari baris kursor")).toBeNull();
    expect(screen.getByText(/Masuk dengan akun/)).toBeTruthy();
  });
});
