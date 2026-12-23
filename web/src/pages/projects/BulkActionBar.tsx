import { Archive, ArchiveRestore, Check, ChevronDown, Download, Minus, Plus, RotateCcw, Tag, Trash2, X } from "lucide-react";
import type { Project, ProjectTag } from "@/lib/api";
import type { Translator } from "@/lib/i18n";
import { TagDot } from "@/pages/projects/projectTags";

const TAG_MENU_ID = "naskah-bulk-tag-menu";

export type TagState = "all" | "some" | "none";

/** Whether every, some, or none of the selected projects carry a tag. */
export function tagState(tag: ProjectTag, selected: Project[]): TagState {
  const tagged = selected.filter((project) => project.tag_ids.includes(tag.id)).length;
  return tagged === 0 ? "none" : tagged === selected.length ? "all" : "some";
}

/**
 * Actions for the checked projects, shown above the table while anything is
 * checked. Which actions appear follows the current list: the trash only
 * restores, elsewhere projects can be archived, trashed, tagged, and
 * downloaded.
 */
export function BulkActionBar({
  selected,
  inTrash,
  tags,
  busy,
  onArchive,
  onTrash,
  onRestore,
  onDownload,
  onToggleTag,
  onNewTag,
  onClear,
  t
}: {
  selected: Project[];
  inTrash: boolean;
  tags: ProjectTag[];
  busy: boolean;
  onArchive: (archive: boolean) => void;
  onTrash: () => void;
  onRestore: () => void;
  onDownload: () => void;
  onToggleTag: (tag: ProjectTag, assign: boolean) => void;
  onNewTag: () => void;
  onClear: () => void;
  t: Translator;
}) {
  const allArchived = selected.every((project) => project.archived);
  const closeTagMenu = () => document.getElementById(TAG_MENU_ID)?.hidePopover?.();
  return (
    <div className="naskah-bulk-bar" role="toolbar" aria-label={t("projects.selectedCount", { count: selected.length })}>
      <span className="naskah-bulk-count" aria-live="polite">
        {t("projects.selectedCount", { count: selected.length })}
      </span>
      <div className="naskah-bulk-actions">
        {inTrash ? (
          <button type="button" className="naskah-bulk-button" disabled={busy} onClick={onRestore}>
            <RotateCcw size={15} aria-hidden />
            {t("projects.restore")}
          </button>
        ) : (
          <>
            <button
              type="button"
              className="naskah-bulk-button"
              disabled={busy}
              onClick={() => onArchive(!allArchived)}
            >
              {allArchived ? <ArchiveRestore size={15} aria-hidden /> : <Archive size={15} aria-hidden />}
              {allArchived ? t("projects.unarchive") : t("projects.archive")}
            </button>
            <button type="button" className="naskah-bulk-button" disabled={busy} onClick={onTrash}>
              <Trash2 size={15} aria-hidden />
              {t("projects.moveToTrash")}
            </button>
            <button
              type="button"
              className="naskah-bulk-button"
              disabled={busy}
              popoverTarget={TAG_MENU_ID}
              data-action="bulk-tag"
            >
              <Tag size={15} aria-hidden />
              {t("projects.applyTag")}
              <ChevronDown size={13} aria-hidden />
            </button>
            <nve-dropdown id={TAG_MENU_ID} position="bottom" alignment="start">
              <nve-menu>
                {tags.map((tag) => {
                  const state = tagState(tag, selected);
                  return (
                    <nve-menu-item
                      key={tag.id}
                      role="menuitemcheckbox"
                      aria-checked={state === "all" ? "true" : state === "some" ? "mixed" : "false"}
                      data-tag-id={tag.id}
                      onClick={() => {
                        closeTagMenu();
                        onToggleTag(tag, state !== "all");
                      }}
                    >
                      <span className="naskah-tag-menu-item">
                        <span className="naskah-tag-menu-check" aria-hidden>
                          {state === "all" ? <Check size={14} /> : state === "some" ? <Minus size={14} /> : null}
                        </span>
                        <TagDot color={tag.color} />
                        <span>{tag.name}</span>
                      </span>
                    </nve-menu-item>
                  );
                })}
                {tags.length > 0 && <nve-divider />}
                <nve-menu-item
                  role="menuitem"
                  data-action="bulk-new-tag"
                  onClick={() => {
                    closeTagMenu();
                    onNewTag();
                  }}
                >
                  <span className="naskah-tag-menu-item">
                    <span className="naskah-tag-menu-check" aria-hidden>
                      <Plus size={14} />
                    </span>
                    <span>{t("projects.tagMenuNew")}</span>
                  </span>
                </nve-menu-item>
              </nve-menu>
            </nve-dropdown>
            <button type="button" className="naskah-bulk-button" disabled={busy} onClick={onDownload}>
              <Download size={15} aria-hidden />
              {t("projects.downloadZip")}
            </button>
          </>
        )}
      </div>
      <button
        type="button"
        className="naskah-bulk-clear"
        aria-label={t("projects.clearSelection")}
        title={t("projects.clearSelection")}
        onClick={onClear}
      >
        <X size={16} aria-hidden />
      </button>
    </div>
  );
}
