// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, PropsWithChildren, ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { deleteMyAccount, logout } from "@/lib/api";
import { translate } from "@/lib/i18n";
import { AccountDataCard } from "./AccountDataCard";

vi.mock("@/components/ui", () => ({
  UiButton: ({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
  UiCard: ({ children }: PropsWithChildren) => <section>{children}</section>,
  UiSectionHeading: ({ title }: { title: ReactNode }) => <h2>{title}</h2>,
  UiDialog: ({
    open,
    children,
    actions
  }: PropsWithChildren<{ open: boolean; actions?: ReactNode }>) =>
    open ? (
      <div role="dialog">
        {children}
        {actions}
      </div>
    ) : null,
  UiInput: ({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode }) => (
    <label>
      {label}
      <input {...props} />
    </label>
  )
}));

vi.mock("@/lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...original,
    deleteMyAccount: vi.fn(),
    downloadMyData: vi.fn(),
    logout: vi.fn()
  };
});

const t = (key: string, values?: Record<string, string | number>) =>
  translate("id", key, values);

afterEach(() => {
  vi.clearAllMocks();
});

describe("AccountDataCard", () => {
  it("deletes the account only after the email is typed", async () => {
    vi.mocked(deleteMyAccount).mockResolvedValue(undefined);
    vi.mocked(logout).mockResolvedValue(undefined as never);
    const onAccountDeleted = vi.fn();
    render(
      <AccountDataCard
        email="dosen.satu@lecturer.itk.ac.id"
        onAccountDeleted={onAccountDeleted}
        t={t}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Hapus akun saya" }));
    const confirm = screen.getByRole("button", { name: "Hapus akun" });
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Ketik dosen.satu@lecturer.itk.ac.id untuk konfirmasi"), {
      target: { value: "Dosen.Satu@lecturer.itk.ac.id " }
    });
    expect((confirm as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(confirm);
    await waitFor(() => expect(onAccountDeleted).toHaveBeenCalled());
    expect(deleteMyAccount).toHaveBeenCalledWith("Dosen.Satu@lecturer.itk.ac.id");
    expect(logout).toHaveBeenCalled();
  });
});
