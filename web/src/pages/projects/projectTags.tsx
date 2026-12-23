import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { UiButton, UiDialog, UiInput } from "@/components/ui";
import type { ProjectTag, ProjectTagColor } from "@/lib/api";
import type { Translator } from "@/lib/i18n";

/** The palette offered for tags, in the order the dialog shows it. */
export const TAG_COLORS: ProjectTagColor[] = ["green", "blue", "teal", "purple", "amber", "red", "gray"];

export function TagChip({ tag }: { tag: ProjectTag }) {
  return <span className={`naskah-tag-chip naskah-tag--${tag.color}`}>{tag.name}</span>;
}

export function TagDot({ color }: { color: ProjectTagColor }) {
  return <span className={`naskah-tag-dot naskah-tag--${color}`} aria-hidden />;
}

/**
 * Create or edit one tag: a name and a color from the fixed palette. Editing
 * also offers deletion, which asks once more before it happens.
 */
export function TagDialog({
  open,
  tag,
  busy,
  error,
  onClose,
  onSave,
  onDelete,
  t
}: {
  open: boolean;
  /** The tag being edited; null creates a new one. */
  tag: ProjectTag | null;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (name: string, color: ProjectTagColor) => void;
  onDelete: () => void;
  t: Translator;
}) {
  const [name, setName] = useState("");
  const [color, setColor] = useState<ProjectTagColor>("green");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const nameRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(tag?.name ?? "");
    setColor(tag?.color ?? "green");
    setConfirmDelete(false);
    window.setTimeout(() => nameRef.current?.focus(), 0);
  }, [open, tag]);

  const trimmed = name.trim();
  return (
    <UiDialog
      open={open}
      title={tag ? t("projects.tagDialogEdit") : t("projects.tagDialogNew")}
      description={confirmDelete && tag ? t("projects.deleteTagConfirm", { name: tag.name }) : undefined}
      onClose={onClose}
      actions={
        <>
          {tag && (
            <UiButton
              variant="danger"
              className="naskah-tag-delete"
              data-action="delete-tag"
              disabled={busy}
              onClick={() => (confirmDelete ? onDelete() : setConfirmDelete(true))}
            >
              {t("projects.deleteTag")}
            </UiButton>
          )}
          <UiButton onClick={onClose}>{t("common.cancel")}</UiButton>
          <UiButton
            variant="primary"
            data-action="save-tag"
            disabled={busy || !trimmed}
            onClick={() => onSave(trimmed, color)}
          >
            {tag ? t("projects.tagSave") : t("projects.tagCreate")}
          </UiButton>
        </>
      }
    >
      <form
        className="naskah-tag-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (trimmed && !busy) onSave(trimmed, color);
        }}
      >
        <UiInput
          ref={nameRef}
          label={t("projects.tagName")}
          placeholder={t("projects.tagNamePlaceholder")}
          value={name}
          maxLength={40}
          error={error ?? undefined}
          onChange={(event) => setName(event.target.value)}
        />
        <fieldset className="naskah-tag-colors">
          <legend>{t("projects.tagColor")}</legend>
          {TAG_COLORS.map((option) => (
            <label key={option} className={`naskah-tag-swatch naskah-tag--${option}`}>
              <input
                type="radio"
                name="tag-color"
                value={option}
                checked={color === option}
                aria-label={t(`projects.tagColor.${option}`)}
                onChange={() => setColor(option)}
              />
              {color === option && <Check size={14} aria-hidden />}
            </label>
          ))}
        </fieldset>
      </form>
    </UiDialog>
  );
}
