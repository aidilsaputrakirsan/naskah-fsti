import { useCallback, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { listDocuments } from "@/lib/api";
import type { Translator } from "@/lib/i18n";
import {
  planRevisionRestore,
  type RevisionRestorePlan
} from "@/pages/workspace/revisionCompare";
import type { AssetMeta } from "@/pages/workspace/types";
import { useWorkspaceBackend } from "@/workspace/workspaceBackend";

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

/**
 * Current server content of every text document while a revision is open.
 * The workspace projection does not follow realtime keystrokes, so the
 * comparison reads the persisted live state instead. Falls back to the
 * projection until the request completes.
 */
export function useLiveDocumentsForRevision(
  projectId: string,
  activeRevisionId: string | null,
  fallback: Record<string, string>
) {
  const query = useQuery({
    queryKey: ["naskah-revision-live-documents", projectId, activeRevisionId],
    queryFn: async () => {
      const documents: Record<string, string> = {};
      let cursor: number | null = null;
      for (let page = 0; page < 1000; page += 1) {
        const response = await listDocuments(projectId, { afterChangeSequence: cursor });
        for (const document of response.documents) documents[document.path] = document.content;
        if (!response.has_more || response.cursor === null) break;
        cursor = response.cursor;
      }
      return documents;
    },
    enabled: !!projectId && !!activeRevisionId,
    staleTime: 0,
    gcTime: 0
  });
  const data = query.data;
  return useMemo(() => {
    if (!activeRevisionId || !data) return fallback;
    return data;
  }, [activeRevisionId, data, fallback]);
}

export type RevisionRestoreRequest = {
  /** null restores every file of the snapshot. */
  path: string | null;
  plan: RevisionRestorePlan;
};

/**
 * Naskah FSTI: restore files from a revision snapshot.
 *
 * The restore first records a snapshot of the current workspace, so it can be
 * undone from the history panel, then writes the snapshot content through the
 * ordinary document and asset endpoints. The backend checks the Write role on
 * every one of those calls and broadcasts the change to open editors.
 */
export function useRevisionRestore(input: {
  projectId: string;
  canWrite: boolean;
  contentEpoch: number | null;
  revisionDocs: Record<string, string>;
  revisionAssets: Record<string, string>;
  revisionAssetMeta: Record<string, AssetMeta>;
  liveDocs: Record<string, string>;
  liveAssets: Record<string, string>;
  revisionLabel: string;
  createRevision: (summary: string) => Promise<void>;
  updateDocumentContent: (path: string, content: string) => void;
  refreshProjectData: () => Promise<unknown>;
  leaveRevision: () => void;
  selectActivePath: (path: string) => void;
  t: Translator;
}) {
  const workspaceBackend = useWorkspaceBackend();
  const [request, setRequest] = useState<RevisionRestoreRequest | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingRef = useRef(false);

  const requestRestore = useCallback(
    (path: string | null) => {
      if (!input.canWrite) return;
      setError(null);
      setRequest({
        path,
        plan: planRevisionRestore(
          {
            revisionDocs: input.revisionDocs,
            revisionAssets: input.revisionAssets,
            revisionAssetMeta: input.revisionAssetMeta,
            liveDocs: input.liveDocs,
            liveAssets: input.liveAssets
          },
          path
        )
      });
    },
    [
      input.canWrite,
      input.liveAssets,
      input.liveDocs,
      input.revisionAssetMeta,
      input.revisionAssets,
      input.revisionDocs
    ]
  );

  const cancelRestore = useCallback(() => {
    if (pendingRef.current) return;
    setRequest(null);
    setError(null);
  }, []);

  const confirmRestore = useCallback(async () => {
    if (!request || pendingRef.current || !input.canWrite || input.contentEpoch === null) return;
    const { plan, path } = request;
    if (plan.documents.length === 0 && plan.assets.length === 0) {
      setRequest(null);
      return;
    }
    pendingRef.current = true;
    setPending(true);
    setError(null);
    try {
      await input.createRevision(
        input.t("revisions.restore.backupSummary", { name: input.revisionLabel })
      );
      for (const document of plan.documents) {
        await workspaceBackend.upsertText(
          input.projectId,
          document.path,
          document.content,
          input.contentEpoch
        );
        input.updateDocumentContent(document.path, document.content);
      }
      for (const asset of plan.assets) {
        await workspaceBackend.uploadAsset(input.projectId, {
          path: asset.path,
          content_base64: asset.contentBase64,
          content_type: asset.contentType
        });
      }
      await input.refreshProjectData();
      setRequest(null);
      input.leaveRevision();
      const focus = path ?? plan.documents[0]?.path ?? null;
      if (focus) input.selectActivePath(focus);
    } catch (cause) {
      setError(errorMessage(cause, input.t("revisions.restore.failed")));
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }, [input, request, workspaceBackend]);

  return { request, pending, error, requestRestore, cancelRestore, confirmRestore };
}
