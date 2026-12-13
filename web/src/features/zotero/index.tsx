import { BookMarked } from "lucide-react";
import type { Translator, UiLocale } from "@/lib/i18n";
import type { WorkspaceOptionalSettingsSectionDescriptor } from "@/pages/workspace/types";
import {
  ZOTERO_SETTINGS_SECTION_ID,
  ZoteroProjectSection
} from "@/features/zotero/ZoteroProjectSection";

import { useQuery } from "@tanstack/react-query";
import { getZoteroStatus } from "@/features/zotero/api";
import { ZOTERO_STATUS_QUERY_KEY } from "@/features/zotero/ZoteroAccountCard";

/** Whether this server offers Zotero to the signed-in account. */
export function useZoteroAvailable(enabled: boolean) {
  const status = useQuery({
    queryKey: ZOTERO_STATUS_QUERY_KEY,
    queryFn: getZoteroStatus,
    enabled,
    retry: false,
    staleTime: 60_000
  });
  return enabled && !!status.data?.available;
}

/** The project settings section, offered only when the server enables Zotero. */
export function zoteroSettingsSection(input: {
  available: boolean;
  projectId: string;
  canWrite: boolean;
  existingPaths: readonly string[];
  onSynced: () => void;
  locale: UiLocale;
  t: Translator;
}): WorkspaceOptionalSettingsSectionDescriptor | null {
  if (!input.available || !input.projectId) return null;
  return {
    section: ZOTERO_SETTINGS_SECTION_ID,
    label: input.t("zotero.sectionLabel"),
    icon: <BookMarked size={14} aria-hidden />,
    content: (
      <ZoteroProjectSection
        projectId={input.projectId}
        canWrite={input.canWrite}
        existingPaths={input.existingPaths}
        onSynced={input.onSynced}
        locale={input.locale}
        t={input.t}
      />
    )
  };
}
