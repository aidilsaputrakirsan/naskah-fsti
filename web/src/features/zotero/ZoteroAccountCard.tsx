// Naskah FSTI: connect a personal Zotero account with an API key.
import { BookMarked, ExternalLink, Unplug } from "lucide-react";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UiButton, UiCard, UiInput, UiSectionHeading } from "@/components/ui";
import type { Translator } from "@/lib/i18n";
import { connectZotero, disconnectZotero, getZoteroStatus } from "@/features/zotero/api";
import "@/features/zotero/zotero.css";

export const ZOTERO_STATUS_QUERY_KEY = ["naskah-zotero-status"] as const;
export const ZOTERO_NEW_KEY_URL = "https://www.zotero.org/settings/keys/new";

function message(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function ZoteroAccountCard({ t }: { t: Translator }) {
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: ZOTERO_STATUS_QUERY_KEY, queryFn: getZoteroStatus, retry: false });
  const [apiKey, setApiKey] = useState("");
  const connect = useMutation({
    mutationFn: () => connectZotero(apiKey.trim()),
    onSuccess: (next) => {
      setApiKey("");
      queryClient.setQueryData(ZOTERO_STATUS_QUERY_KEY, next);
    }
  });
  const disconnect = useMutation({
    mutationFn: disconnectZotero,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ZOTERO_STATUS_QUERY_KEY })
  });

  if (!status.data?.available) return null;
  const error = connect.error ?? disconnect.error;

  return (
    <UiCard className="zotero-card">
      <UiSectionHeading
        headingLevel={2}
        icon={<BookMarked size={18} aria-hidden />}
        title={t("zotero.accountTitle")}
      />
      {status.data.connected ? (
        <>
          <p className="zotero-copy">
            {t("zotero.connectedAs", { name: status.data.zotero_username ?? "" })}
          </p>
          <p className="zotero-copy zotero-muted">{t("zotero.keyStoredNote")}</p>
          <div className="zotero-actions">
            <UiButton onClick={() => disconnect.mutate()} disabled={disconnect.isPending}>
              <span className="zotero-button">
                <Unplug size={15} aria-hidden />
                {t("zotero.disconnect")}
              </span>
            </UiButton>
          </div>
        </>
      ) : (
        <form
          className="zotero-connect"
          onSubmit={(event) => {
            event.preventDefault();
            if (apiKey.trim()) connect.mutate();
          }}
        >
          <p className="zotero-copy">{t("zotero.connectIntro")}</p>
          <a className="zotero-link" href={ZOTERO_NEW_KEY_URL} target="_blank" rel="noreferrer">
            {t("zotero.createKey")}
            <ExternalLink size={13} aria-hidden />
          </a>
          <UiInput
            label={t("zotero.apiKeyLabel")}
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
          />
          <div className="zotero-actions">
            <UiButton type="submit" variant="primary" disabled={!apiKey.trim() || connect.isPending}>
              {connect.isPending ? t("zotero.connecting") : t("zotero.connect")}
            </UiButton>
          </div>
        </form>
      )}
      {error && (
        <p className="zotero-error" role="alert">
          {message(error, t("api.zotero"))}
        </p>
      )}
    </UiCard>
  );
}
