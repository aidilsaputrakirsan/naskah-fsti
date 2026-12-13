import { useQuery } from "@tanstack/react-query";
import {
  useEffect,
  useRef,
  useState,
} from "react";
import {
  createProjectInvitation,
  createProjectShareLink,
  deleteProjectOrganizationAccess,
  listProjectAccessUsers,
  listProjectOrganizationAccess,
  listProjectInvitations,
  listProjectShareLinks,
  removeProjectMember,
  revokeProjectInvitation,
  revokeProjectShareLink,
  upsertProjectOrganizationAccess,
  type ProjectPermission,
} from "@/lib/api";
import type { Translator } from "@/lib/i18n";
import { useTemplateCatalog } from "@/templates/templateCatalog";

type UseWorkspaceAccessActionsInput = {
  projectId: string;
  sessionGeneration: string;
  projectIsTemplate: boolean;
  canManageProject: boolean;
  projectAccessEnabled: boolean;
  settingsPanelVisible: boolean;
  presenceMembershipKey: string;
  refreshProjects: () => Promise<void>;
  t: Translator;
};

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function useWorkspaceAccessActions(
  input: UseWorkspaceAccessActionsInput,
) {
  const templateCatalog = useTemplateCatalog();
  const {
    canManageProject,
    presenceMembershipKey,
    projectId,
    settingsPanelVisible,
  } = input;
  const copyNoticeTimerRef = useRef<number | null>(null);
  const [copiedControl, setCopiedControl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [templateEnabled, setTemplateEnabled] = useState(
    input.projectIsTemplate,
  );
  const accessQuery = useQuery({
    queryKey: [
      "project-access",
      input.sessionGeneration,
      presenceMembershipKey,
    ],
    queryFn: async () => {
      const [organizationAccess, accessUsers, shareLinks, invitations] = await Promise.all([
        listProjectOrganizationAccess(projectId),
        listProjectAccessUsers(projectId).then((response) => response.users),
        listProjectShareLinks(projectId),
        listProjectInvitations(projectId),
      ]);
      return { organizationAccess, accessUsers, shareLinks, invitations };
    },
    enabled:
      input.projectAccessEnabled &&
      !!projectId &&
      canManageProject &&
      settingsPanelVisible,
  });

  useEffect(() => {
    setTemplateEnabled(input.projectIsTemplate);
  }, [input.projectIsTemplate]);

  useEffect(
    () => () => {
      if (copyNoticeTimerRef.current !== null) {
        window.clearTimeout(copyNoticeTimerRef.current);
      }
    },
    [],
  );

  async function refreshProjectAccessData() {
    if (!input.projectAccessEnabled || !input.projectId || !input.canManageProject) return;
    await accessQuery.refetch();
  }

  async function createShare(permission: ProjectPermission, validDays?: number) {
    if (!input.projectAccessEnabled || !input.projectId || !input.canManageProject) return;
    try {
      // Naskah FSTI: share links expire; the server caps and defaults the date.
      const expires_at = validDays
        ? new Date(Date.now() + validDays * 24 * 60 * 60 * 1000).toISOString()
        : undefined;
      await createProjectShareLink(input.projectId, { permission, expires_at });
      await refreshProjectAccessData();
      setError(null);
    } catch (error) {
      setError(
        errorMessage(error, input.t("errors.createShare")),
      );
    }
  }

  async function revokeShare(shareLinkId: string) {
    if (!input.projectAccessEnabled || !input.projectId || !input.canManageProject) return;
    try {
      await revokeProjectShareLink(input.projectId, shareLinkId);
      await refreshProjectAccessData();
      setError(null);
    } catch (error) {
      setError(
        errorMessage(error, input.t("errors.revokeShare")),
      );
    }
  }

  // Naskah FSTI: email invitations and member removal.
  async function inviteByEmail(
    email: string,
    permission: ProjectPermission,
  ): Promise<"granted" | "pending" | null> {
    if (!input.projectAccessEnabled || !input.projectId || !input.canManageProject) return null;
    try {
      const outcome = await createProjectInvitation(input.projectId, { email, permission });
      await refreshProjectAccessData();
      setError(null);
      return outcome.status;
    } catch (error) {
      setError(errorMessage(error, input.t("errors.invite")));
      return null;
    }
  }

  async function revokeInvitation(invitationId: string) {
    if (!input.projectAccessEnabled || !input.projectId || !input.canManageProject) return;
    try {
      await revokeProjectInvitation(input.projectId, invitationId);
      await refreshProjectAccessData();
      setError(null);
    } catch (error) {
      setError(errorMessage(error, input.t("errors.revokeInvitation")));
    }
  }

  async function removeMember(userId: string) {
    if (!input.projectAccessEnabled || !input.projectId || !input.canManageProject) return;
    try {
      await removeProjectMember(input.projectId, userId);
      await refreshProjectAccessData();
      setError(null);
    } catch (error) {
      setError(errorMessage(error, input.t("errors.removeMember")));
    }
  }

  async function copyToClipboard(controlKey: string, value: string) {
    if (!value.trim()) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedControl(controlKey);
      if (copyNoticeTimerRef.current !== null) {
        window.clearTimeout(copyNoticeTimerRef.current);
      }
      copyNoticeTimerRef.current = window.setTimeout(() => {
        setCopiedControl((current) =>
          current === controlKey ? null : current,
        );
      }, 1600);
      setError(null);
    } catch {
      setError(input.t("errors.copyClipboard"));
    }
  }

  async function upsertOrganizationAccess(
    organizationId: string,
    permission: ProjectPermission,
  ) {
    if (!input.projectAccessEnabled || !input.projectId || !input.canManageProject) return;
    try {
      await upsertProjectOrganizationAccess(
        input.projectId,
        organizationId,
        permission,
      );
      await refreshProjectAccessData();
      setError(null);
    } catch (error) {
      setError(
        errorMessage(error, input.t("errors.updateOrganizationAccess")),
      );
    }
  }

  async function removeOrganizationAccess(organizationId: string) {
    if (!input.projectAccessEnabled || !input.projectId || !input.canManageProject) return;
    try {
      await deleteProjectOrganizationAccess(input.projectId, organizationId);
      await refreshProjectAccessData();
      setError(null);
    } catch (error) {
      setError(
        errorMessage(error, input.t("errors.removeOrganizationAccess")),
      );
    }
  }

  async function setTemplateState(next: boolean) {
    if (!input.projectId || !input.canManageProject) return;
    try {
      await templateCatalog.setProjectTemplate(input.projectId, next);
      setTemplateEnabled(next);
      await input.refreshProjects().catch(() => undefined);
      setError(null);
    } catch (error) {
      setError(
        errorMessage(error, input.t("errors.updateTemplate")),
      );
    }
  }

  return {
    error:
      error ??
      (input.projectAccessEnabled && accessQuery.error
        ? errorMessage(accessQuery.error, input.t("errors.loadAccess"))
        : null),
    copiedControl,
    templateEnabled,
    organizationAccess: accessQuery.data?.organizationAccess ?? [],
    accessUsers: accessQuery.data?.accessUsers ?? [],
    shareLinks: accessQuery.data?.shareLinks ?? [],
    invitations: accessQuery.data?.invitations ?? [],
    inviteByEmail,
    revokeInvitation,
    removeMember,
    createShare,
    revokeShare,
    copyToClipboard,
    upsertOrganizationAccess,
    removeOrganizationAccess,
    setTemplateState,
  };
}
