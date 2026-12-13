// Naskah FSTI: invite people to a project by email address.
import { useState, type FormEvent } from "react";
import { MailPlus, X } from "lucide-react";
import {
  UiButton,
  UiCard,
  UiIconButton,
  UiInput,
  UiSectionHeading,
  UiSelect
} from "@/components/ui";
import type { ProjectInvitation, ProjectPermission } from "@/lib/api";
import type { Translator } from "@/lib/i18n";

export type InviteOutcome = "granted" | "pending" | null;

export function ProjectInvitationsCard({
  invitations,
  canManageProject,
  onInvite,
  onRevoke,
  t
}: {
  invitations: ProjectInvitation[];
  canManageProject: boolean;
  onInvite: (email: string, permission: ProjectPermission) => Promise<InviteOutcome>;
  onRevoke: (invitationId: string) => Promise<void>;
  t: Translator;
}) {
  const [email, setEmail] = useState("");
  const [permission, setPermission] = useState<ProjectPermission>("write");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = email.trim();
    if (!address || pending) return;
    setPending(true);
    setNotice(null);
    const outcome = await onInvite(address, permission);
    setPending(false);
    if (outcome) {
      setEmail("");
      setNotice(
        t(outcome === "granted" ? "invite.granted" : "invite.pendingNotice", { email: address })
      );
    }
  }

  return (
    <UiCard
      className="settings-section-card"
      contentLayout="column gap:md pad:md align:horizontal-stretch"
    >
      <UiSectionHeading icon={<MailPlus size={18} aria-hidden />} title={t("invite.title")} />
      <small className="settings-empty-copy">{t("invite.description")}</small>
      {canManageProject && (
        <form className="settings-invite-form" onSubmit={submit}>
          <UiInput
            label={t("invite.email")}
            type="email"
            autoComplete="off"
            placeholder={t("invite.emailPlaceholder")}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <UiSelect
            label={t("settings.accessType")}
            value={permission}
            onChange={(event) =>
              setPermission(event.target.value === "read" ? "read" : "write")
            }
          >
            <option value="write">{t("settings.readWrite")}</option>
            <option value="read">{t("settings.readOnly")}</option>
          </UiSelect>
          <UiButton variant="primary" type="submit" disabled={pending || !email.trim()}>
            {t("invite.submit")}
          </UiButton>
        </form>
      )}
      {notice && (
        <small className="settings-invite-notice" role="status">
          {notice}
        </small>
      )}
      {invitations.length > 0 && (
        <div className="settings-subcard-list">
          <strong className="settings-invite-heading">{t("invite.pendingTitle")}</strong>
          {invitations.map((invitation) => (
            <div className="settings-organization-row" key={invitation.id}>
              <span className="settings-status-icon">
                <MailPlus size={15} aria-hidden />
              </span>
              <span className="settings-user-copy">
                <strong>{invitation.email}</strong>
                <small>
                  {invitation.permission === "write"
                    ? t("settings.readWrite")
                    : t("settings.readOnly")}
                </small>
              </span>
              {canManageProject && (
                <UiIconButton
                  tooltip={t("invite.revoke")}
                  label={t("invite.revokeFor", { email: invitation.email })}
                  onClick={() => onRevoke(invitation.id)}
                >
                  <X size={15} aria-hidden />
                </UiIconButton>
              )}
            </div>
          ))}
        </div>
      )}
    </UiCard>
  );
}
