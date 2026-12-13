// Naskah FSTI: link project .bib files to Zotero libraries and sync them.
import { BookMarked, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UiButton, UiInput, UiSelect } from "@/components/ui";
import { formatDateTime, type Translator, type UiLocale } from "@/lib/i18n";
import type { ProjectZoteroLink, SyncProjectZoteroInput } from "@/lib/api/types";
import {
  getZoteroStatus,
  listProjectZoteroLinks,
  listZoteroCollections,
  listZoteroLibraries,
  orderCollections,
  syncProjectZotero,
  unlinkProjectZotero
} from "@/features/zotero/api";
import { ZOTERO_STATUS_QUERY_KEY } from "@/features/zotero/ZoteroAccountCard";
import "@/features/zotero/zotero.css";

export const ZOTERO_SETTINGS_SECTION_ID = "feature:zotero" as const;

function message(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function linkSource(link: ProjectZoteroLink, t: Translator) {
  const library = link.library_type === "user"
    ? t("zotero.personalLibrary", { name: link.library_name })
    : link.library_name;
  return link.collection_name ? `${library} / ${link.collection_name}` : library;
}

export function ZoteroProjectSection({
  projectId,
  canWrite,
  existingPaths,
  onSynced,
  locale,
  t
}: {
  projectId: string;
  canWrite: boolean;
  /** Text files of the project, to warn before overwriting one. */
  existingPaths: readonly string[];
  onSynced: () => void;
  locale: UiLocale;
  t: Translator;
}) {
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: ZOTERO_STATUS_QUERY_KEY, queryFn: getZoteroStatus, retry: false });
  const linksKey = ["naskah-zotero-links", projectId];
  const links = useQuery({ queryKey: linksKey, queryFn: () => listProjectZoteroLinks(projectId), retry: false });
  const connected = !!status.data?.connected;
  const libraries = useQuery({
    queryKey: ["naskah-zotero-libraries", status.data?.zotero_user_id],
    queryFn: listZoteroLibraries,
    enabled: connected && canWrite,
    retry: false,
    staleTime: 60_000
  });
  const [libraryValue, setLibraryValue] = useState("");
  const [collectionKey, setCollectionKey] = useState("");
  const [path, setPath] = useState("pustaka.bib");
  const [libraryType, libraryIdText] = libraryValue.split(":");
  const libraryId = Number(libraryIdText);
  const collections = useQuery({
    queryKey: ["naskah-zotero-collections", libraryType, libraryId],
    queryFn: () => listZoteroCollections(libraryType ?? "", libraryId),
    enabled: connected && !!libraryType && libraryId > 0,
    retry: false,
    staleTime: 60_000
  });
  const sync = useMutation({
    mutationFn: (input: SyncProjectZoteroInput) => syncProjectZotero(projectId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: linksKey });
      onSynced();
    }
  });
  const unlink = useMutation({
    mutationFn: (linkPath: string) => unlinkProjectZotero(projectId, linkPath),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: linksKey })
  });

  const linkedPaths = new Set((links.data ?? []).map((link) => link.path));
  const trimmedPath = path.trim();
  const overwrites = existingPaths.includes(trimmedPath) && !linkedPaths.has(trimmedPath);
  const pathValid = /\.bib$/i.test(trimmedPath);
  const error = sync.error ?? unlink.error ?? links.error ?? libraries.error ?? collections.error;

  return (
    <div className="settings-card zotero-section">
      <h3 className="zotero-section-title">
        <BookMarked size={14} aria-hidden />
        {t("zotero.projectTitle")}
      </h3>
      <p className="zotero-copy zotero-muted">{t("zotero.projectIntro")}</p>

      {(links.data ?? []).length > 0 && (
        <ul className="zotero-links">
          {(links.data ?? []).map((link) => (
            <li key={link.path}>
              <div>
                <code>{link.path}</code>
                <span>{linkSource(link, t)}</span>
                <small>
                  {t("zotero.linkMeta", {
                    count: link.entry_count,
                    time: formatDateTime(locale, link.last_synced_at)
                  })}
                </small>
              </div>
              {canWrite && (
                <div className="zotero-actions">
                  <UiButton
                    size="sm"
                    onClick={() =>
                      sync.mutate({
                        path: link.path,
                        library_type: link.library_type,
                        library_id: link.library_id,
                        collection_key: link.collection_key ?? null
                      })
                    }
                    disabled={sync.isPending || !connected}
                  >
                    <span className="zotero-button">
                      <RefreshCw size={13} aria-hidden className={sync.isPending ? "history-spin" : undefined} />
                      {t("zotero.syncNow")}
                    </span>
                  </UiButton>
                  <UiButton size="sm" onClick={() => unlink.mutate(link.path)} disabled={unlink.isPending}>
                    {t("zotero.unlink")}
                  </UiButton>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {canWrite && !connected && (
        <p className="zotero-copy">
          {t("zotero.connectFirst")} <a href="/profile">{t("zotero.openProfile")}</a>
        </p>
      )}

      {canWrite && connected && (
        <form
          className="zotero-link-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!libraryType || !(libraryId > 0) || !pathValid) return;
            if (overwrites && !window.confirm(t("zotero.overwriteConfirm", { path: trimmedPath }))) return;
            sync.mutate({
              path: trimmedPath,
              library_type: libraryType,
              library_id: libraryId,
              collection_key: collectionKey || null
            });
          }}
        >
          <UiSelect
            label={t("zotero.library")}
            value={libraryValue}
            onChange={(event) => {
              setLibraryValue(event.target.value);
              setCollectionKey("");
            }}
            disabled={libraries.isPending}
          >
            <option value="">{libraries.isPending ? t("zotero.loading") : t("zotero.chooseLibrary")}</option>
            {(libraries.data ?? []).map((library) => (
              <option key={`${library.library_type}:${library.library_id}`} value={`${library.library_type}:${library.library_id}`}>
                {library.library_type === "user"
                  ? t("zotero.personalLibrary", { name: library.name })
                  : t("zotero.groupLibrary", { name: library.name })}
              </option>
            ))}
          </UiSelect>
          <UiSelect
            label={t("zotero.collection")}
            value={collectionKey}
            onChange={(event) => setCollectionKey(event.target.value)}
            disabled={!libraryValue || collections.isPending}
          >
            <option value="">{t("zotero.wholeLibrary")}</option>
            {orderCollections(collections.data ?? []).map(({ collection, depth }) => (
              <option key={collection.key} value={collection.key}>
                {`${"  ".repeat(depth)}${collection.name}`}
              </option>
            ))}
          </UiSelect>
          <UiInput
            label={t("zotero.filePath")}
            value={path}
            onChange={(event) => setPath(event.target.value)}
            spellCheck={false}
          />
          {!pathValid && <p className="zotero-error">{t("zotero.pathMustBeBib")}</p>}
          {overwrites && <p className="zotero-warning">{t("zotero.overwriteWarning", { path: trimmedPath })}</p>}
          <div className="zotero-actions">
            <UiButton
              type="submit"
              variant="primary"
              disabled={!libraryValue || !pathValid || sync.isPending}
            >
              {sync.isPending ? t("zotero.syncing") : t("zotero.linkAndSync")}
            </UiButton>
          </div>
        </form>
      )}
      <p className="zotero-copy zotero-muted">{t("zotero.overwriteNote")}</p>
      {error && (
        <p className="zotero-error" role="alert">
          {message(error, t("api.zotero"))}
        </p>
      )}
    </div>
  );
}
