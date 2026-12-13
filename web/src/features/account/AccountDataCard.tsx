// Naskah FSTI: "download all my data" and "delete my account".
import { Download, Trash2, UserX } from "lucide-react";
import { useState } from "react";
import { UiButton, UiCard, UiDialog, UiInput, UiSectionHeading } from "@/components/ui";
import { deleteMyAccount, downloadMyData, logout } from "@/lib/api";
import type { Translator } from "@/lib/i18n";

export function AccountDataCard({
  email,
  onAccountDeleted = () => window.location.assign("/signin"),
  t
}: {
  email: string;
  onAccountDeleted?: () => void;
  t: Translator;
}) {
  const [exporting, setExporting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirmed = typed.trim().toLowerCase() === email.trim().toLowerCase();

  async function exportData() {
    setExporting(true);
    setError(null);
    try {
      await downloadMyData();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("api.exportData"));
    } finally {
      setExporting(false);
    }
  }

  async function confirmDelete() {
    if (!confirmed) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteMyAccount(typed.trim());
      await logout().catch(() => undefined);
      onAccountDeleted();
    } catch (err) {
      setDeleteOpen(false);
      setError(err instanceof Error ? err.message : t("api.deleteAccount"));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <UiCard className="account-data-card">
      <UiSectionHeading headingLevel={2} icon={<UserX size={18} aria-hidden />} title={t("accountData.title")} />
      <p className="account-data-copy">{t("accountData.exportDescription")}</p>
      <div className="account-data-actions">
        <UiButton onClick={() => void exportData()} disabled={exporting}>
          <span className="account-data-button">
            <Download size={15} aria-hidden />
            {exporting ? t("accountData.exporting") : t("accountData.export")}
          </span>
        </UiButton>
        <UiButton
          variant="danger"
          onClick={() => {
            setTyped("");
            setError(null);
            setDeleteOpen(true);
          }}
        >
          <span className="account-data-button">
            <Trash2 size={15} aria-hidden />
            {t("accountData.delete")}
          </span>
        </UiButton>
      </div>
      {error && (
        <p className="account-data-error" role="alert">
          {error}
        </p>
      )}
      <UiDialog
        open={deleteOpen}
        title={t("accountData.deleteDialogTitle")}
        description={t("accountData.deleteDialogHint")}
        onClose={() => setDeleteOpen(false)}
        actions={
          <>
            <UiButton onClick={() => setDeleteOpen(false)}>{t("common.cancel")}</UiButton>
            <UiButton
              variant="danger"
              data-action="delete-account"
              onClick={() => void confirmDelete()}
              disabled={!confirmed || deleting}
            >
              {deleting ? t("accountData.deleting") : t("accountData.deleteAction")}
            </UiButton>
          </>
        }
      >
        <UiInput
          label={t("accountData.typeEmail", { email })}
          autoComplete="off"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
      </UiDialog>
    </UiCard>
  );
}
