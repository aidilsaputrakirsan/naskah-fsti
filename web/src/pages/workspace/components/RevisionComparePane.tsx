import { useMemo } from "react";
import { LoaderCircle, RotateCcw } from "lucide-react";
import { UiBadge, UiButton, UiDialog } from "@/components/ui";
import type { Translator } from "@/lib/i18n";
import {
  diffRevisionText,
  type RevisionFileChange
} from "@/pages/workspace/revisionCompare";
import type { RevisionRestoreRequest } from "@/pages/workspace/hooks/useRevisionRestore";

/**
 * Naskah FSTI: shows what changed in one file between the selected snapshot
 * and the current workspace, with restore actions for writers.
 */
export function RevisionComparePane({
  path,
  revisionText,
  liveText,
  changes,
  canWrite,
  restorePending,
  onSelectPath,
  onRestoreFile,
  onRestoreAll,
  t
}: {
  path: string;
  revisionText: string;
  /** null when the file no longer exists in the current workspace. */
  liveText: string | null;
  changes: RevisionFileChange[];
  canWrite: boolean;
  restorePending: boolean;
  onSelectPath: (path: string) => void;
  onRestoreFile: () => void;
  onRestoreAll: () => void;
  t: Translator;
}) {
  const diff = useMemo(
    () => diffRevisionText(revisionText, liveText ?? ""),
    [liveText, revisionText]
  );
  const changed = changes.filter((change) => change.status !== "unchanged");
  const restorable = changed.filter((change) => change.status !== "added");
  const fileChanged = liveText === null || diff.added + diff.removed > 0;

  return (
    <section className="revision-compare" aria-label={t("revisions.compare.title")}>
      <header className="revision-compare-heading">
        <div>
          <h3>{t("revisions.compare.title")}</h3>
          <p>{path}</p>
        </div>
        <div className="revision-compare-actions">
          {liveText === null ? (
            <UiBadge tone="danger">{t("revisions.compare.deletedNow")}</UiBadge>
          ) : (
            <>
              <UiBadge tone="success">+{diff.added}</UiBadge>
              <UiBadge tone="danger">−{diff.removed}</UiBadge>
            </>
          )}
          {canWrite && (
            <>
              <UiButton
                size="sm"
                onClick={onRestoreFile}
                disabled={!fileChanged || restorePending}
              >
                <RotateCcw size={13} aria-hidden />
                {t("revisions.restore.file")}
              </UiButton>
              <UiButton
                size="sm"
                variant="primary"
                onClick={onRestoreAll}
                disabled={restorable.length === 0 || restorePending}
              >
                {t("revisions.restore.all", { count: restorable.length })}
              </UiButton>
            </>
          )}
        </div>
      </header>
      <p className="revision-compare-legend">{t("revisions.compare.legend")}</p>
      {changed.length > 0 && (
        <nav className="revision-compare-files" aria-label={t("revisions.compare.changedFiles")}>
          {changed.map((change) => (
            <button
              key={change.path}
              type="button"
              className={`revision-compare-file revision-compare-file--${change.status}`}
              aria-current={change.path === path ? "true" : undefined}
              onClick={() => onSelectPath(change.path)}
              title={t(`revisions.compare.status.${change.status}`)}
            >
              <span className="revision-compare-file-mark" aria-hidden>
                {change.status === "modified" ? "M" : change.status === "removed" ? "D" : "A"}
              </span>
              {change.path}
            </button>
          ))}
        </nav>
      )}
      <div className="revision-compare-code" role="table" aria-label={path}>
        {!fileChanged && (
          <p className="revision-compare-empty">{t("revisions.compare.noChanges")}</p>
        )}
        {fileChanged && diff.coarse && (
          <p className="revision-compare-empty">{t("revisions.compare.coarse")}</p>
        )}
        {fileChanged && diff.rows.map((row, index) =>
          row.kind === "skip" ? (
            <div key={index} className="revision-compare-skip" role="row">
              {t("revisions.compare.skipped", { count: row.count })}
            </div>
          ) : (
            <div key={index} className={`revision-compare-row revision-compare-row--${row.kind}`} role="row">
              <span className="revision-compare-number" role="cell">{row.oldLine ?? ""}</span>
              <span className="revision-compare-number" role="cell">{row.newLine ?? ""}</span>
              <span className="revision-compare-sign" role="cell" aria-hidden>
                {row.kind === "add" ? "+" : row.kind === "remove" ? "−" : ""}
              </span>
              <code role="cell">{row.text || " "}</code>
            </div>
          )
        )}
      </div>
    </section>
  );
}

export function RevisionRestoreDialog({
  request,
  revisionLabel,
  pending,
  error,
  onCancel,
  onConfirm,
  t
}: {
  request: RevisionRestoreRequest | null;
  revisionLabel: string;
  pending: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
  t: Translator;
}) {
  const plan = request?.plan;
  const paths = plan
    ? [...plan.documents.map((item) => item.path), ...plan.assets.map((item) => item.path)]
    : [];
  return (
    <UiDialog
      open={!!request}
      title={
        request?.path
          ? t("revisions.restore.fileTitle", { path: request.path })
          : t("revisions.restore.allTitle")
      }
      description={t("revisions.restore.description", { name: revisionLabel })}
      onClose={onCancel}
      actions={
        <>
          <UiButton onClick={onCancel} disabled={pending}>
            {t("common.cancel")}
          </UiButton>
          <UiButton
            variant="primary"
            onClick={onConfirm}
            disabled={pending || paths.length === 0}
          >
            {pending ? (
              <>
                <LoaderCircle className="history-spin" size={14} aria-hidden />
                {t("revisions.restore.running")}
              </>
            ) : (
              t("revisions.restore.confirm")
            )}
          </UiButton>
        </>
      }
    >
      {paths.length === 0 ? (
        <p className="revision-restore-note">{t("revisions.restore.nothing")}</p>
      ) : (
        <>
          <p className="revision-restore-note">
            {t("revisions.restore.willOverwrite", { count: paths.length })}
          </p>
          <ul className="revision-restore-list">
            {paths.map((path) => (
              <li key={path}>{path}</li>
            ))}
          </ul>
        </>
      )}
      {plan && plan.keptNewerPaths.length > 0 && (
        <p className="revision-restore-note">
          {t("revisions.restore.keptNewer", { paths: plan.keptNewerPaths.join(", ") })}
        </p>
      )}
      <p className="revision-restore-note">{t("revisions.restore.backupNote")}</p>
      {error && <p className="revision-restore-error" role="alert">{error}</p>}
    </UiDialog>
  );
}
