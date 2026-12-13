// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes
} from "react";
import { describe, expect, it, vi } from "vitest";
import type { ProjectInvitation } from "@/lib/api";
import { translate } from "@/lib/i18n";
import { ProjectInvitationsCard } from "./ProjectInvitationsCard";

vi.mock("@/components/ui", () => ({
  UiButton: ({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
  UiIconButton: ({
    children,
    label,
    tooltip: _tooltip,
    ...props
  }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; tooltip: string }) => (
    <button aria-label={label} {...props}>
      {children}
    </button>
  ),
  UiCard: ({ children }: { children: ReactNode }) => <section>{children}</section>,
  UiSectionHeading: ({ title }: { title: string }) => <h2>{title}</h2>,
  UiInput: ({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode }) => (
    <label>
      {label}
      <input {...props} />
    </label>
  ),
  UiSelect: ({
    label,
    children,
    ...props
  }: SelectHTMLAttributes<HTMLSelectElement> & { label?: ReactNode }) => (
    <label>
      {label}
      <select {...props}>{children}</select>
    </label>
  )
}));

const t = (key: string, values?: Record<string, string | number>) =>
  translate("id", key, values);

const invitation: ProjectInvitation = {
  id: "11111111-1111-4111-8111-111111111111",
  project_id: "22222222-2222-4222-8222-222222222222",
  email: "mahasiswa@student.itk.ac.id",
  permission: "read",
  invited_by: null,
  created_at: "2026-12-13T00:00:00Z"
};

describe("ProjectInvitationsCard", () => {
  it("invites with the chosen permission and reports a pending invitation", async () => {
    const onInvite = vi.fn().mockResolvedValue("pending");
    render(
      <ProjectInvitationsCard
        invitations={[]}
        canManageProject
        onInvite={onInvite}
        onRevoke={vi.fn()}
        t={t}
      />
    );
    fireEvent.change(screen.getByLabelText("Alamat email"), {
      target: { value: " dosen.dua@itk.ac.id " }
    });
    fireEvent.change(screen.getByLabelText(t("settings.accessType")), {
      target: { value: "read" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Undang" }));
    await waitFor(() => expect(onInvite).toHaveBeenCalledWith("dosen.dua@itk.ac.id", "read"));
    expect((await screen.findByRole("status")).textContent).toBe(
      "Undangan tersimpan. dosen.dua@itk.ac.id mendapat akses saat pertama kali masuk."
    );
  });

  it("lists pending invitations and cancels one", () => {
    const onRevoke = vi.fn().mockResolvedValue(undefined);
    render(
      <ProjectInvitationsCard
        invitations={[invitation]}
        canManageProject
        onInvite={vi.fn()}
        onRevoke={onRevoke}
        t={t}
      />
    );
    expect(screen.getByText("mahasiswa@student.itk.ac.id")).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Batalkan undangan untuk mahasiswa@student.itk.ac.id"
      })
    );
    expect(onRevoke).toHaveBeenCalledWith(invitation.id);
  });

  it("hides the form from members who cannot manage the project", () => {
    render(
      <ProjectInvitationsCard
        invitations={[]}
        canManageProject={false}
        onInvite={vi.fn()}
        onRevoke={vi.fn()}
        t={t}
      />
    );
    expect(screen.queryByRole("button", { name: "Undang" })).toBeNull();
  });
});
