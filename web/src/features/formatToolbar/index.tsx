// Naskah FSTI: format toolbar above the LaTeX/Typst editor (undo, headings,
// bold/italic, math, symbols, link, comment, reference, citation, figure,
// table, lists, search). Every button only edits the source text, so the
// result is the same as typing it.

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type Ref
} from "react";
import { createPortal } from "react-dom";
import { redo, redoDepth, undo, undoDepth } from "@codemirror/commands";
import { openSearchPanel } from "@codemirror/search";
import { startCompletion } from "@codemirror/autocomplete";
import {
  AtSign,
  Bold,
  ImagePlus,
  Italic,
  Link,
  List,
  ListOrdered,
  MessageSquarePlus,
  Quote,
  Radical,
  Redo2,
  Search,
  SquareFunction,
  Table,
  Undo2
} from "lucide-react";
import type { Translator } from "@/lib/i18n";
import {
  LATEX_HEADINGS,
  headingAt,
  insertCitation,
  insertFigure,
  insertLink,
  insertList,
  insertMath,
  insertReference,
  insertTable,
  relativePath,
  setHeading,
  toggleInline,
  type FormatLanguage
} from "./formatting";
import type { FormatHandle } from "./handle";
import "./formatToolbar.css";

export { createFormatHandle, formatKeymap, type FormatHandle } from "./handle";
export { latexHasChapters } from "./formatting";

const TABLE_MAX_ROWS = 8;
const TABLE_MAX_COLUMNS = 8;

function useEditorVersion(handle: FormatHandle) {
  return useSyncExternalStore(handle.subscribe, handle.version, handle.version);
}

function ToolButton({
  label,
  shortcut,
  onClick,
  disabled,
  pressed,
  children,
  buttonRef,
  expanded
}: {
  label: string;
  shortcut?: string;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
  children: ReactNode;
  buttonRef?: Ref<HTMLButtonElement>;
  expanded?: boolean;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className="format-toolbar-button"
      aria-label={label}
      aria-pressed={pressed}
      aria-expanded={expanded}
      aria-haspopup={expanded === undefined ? undefined : "dialog"}
      title={shortcut ? `${label} (${shortcut})` : label}
      disabled={disabled}
      // Keep the editor selection while clicking.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** A popover anchored under a toolbar button; closes on outside click and Esc. */
function useAnchoredPopover() {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      const width = popoverRef.current?.offsetWidth ?? 280;
      setPosition({ top: rect.bottom + 6, left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)) });
    };
    place();
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (popoverRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("resize", place);
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", place);
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return { open, setOpen, position, buttonRef, popoverRef };
}

function FigureButton({
  language,
  handle,
  imagePaths,
  activePath,
  entryPath,
  disabled,
  t
}: {
  language: FormatLanguage;
  handle: FormatHandle;
  disabled: boolean;
  imagePaths: string[];
  activePath: string;
  entryPath: string;
  t: Translator;
}) {
  const popover = useAnchoredPopover();
  const insert = (path: string | null) => {
    // \includegraphics resolves from the main file, Typst image() from the current file.
    const written = path ? relativePath(language === "latex" ? entryPath : activePath, path) : null;
    handle.run((state) =>
      insertFigure(state, language, written, { caption: t("format.figureCaption"), label: "gambar" })
    );
    popover.setOpen(false);
  };
  return (
    <>
      <ToolButton
        label={t("format.figure")}
        disabled={disabled}
        buttonRef={popover.buttonRef}
        expanded={popover.open}
        onClick={() => popover.setOpen((value) => !value)}
      >
        <ImagePlus size={15} aria-hidden />
      </ToolButton>
      {popover.open &&
        createPortal(
          <div
            ref={popover.popoverRef}
            className="format-popover format-figure-popover"
            role="dialog"
            aria-label={t("format.figure")}
            style={popover.position ?? { visibility: "hidden" }}
          >
            <p className="format-popover-title">{t("format.figurePick")}</p>
            {imagePaths.length === 0 ? (
              <p className="format-popover-empty">{t("format.figureNone")}</p>
            ) : (
              <ul className="format-figure-list">
                {imagePaths.map((path) => (
                  <li key={path}>
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => insert(path)}
                      title={path}
                    >
                      {path}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className="format-popover-secondary"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => insert(null)}
            >
              {t("format.figureTemplate")}
            </button>
          </div>,
          document.body
        )}
    </>
  );
}

function TableButton({
  language,
  handle,
  disabled,
  t
}: {
  language: FormatLanguage;
  handle: FormatHandle;
  disabled: boolean;
  t: Translator;
}) {
  const popover = useAnchoredPopover();
  const [hover, setHover] = useState({ rows: 2, columns: 2 });
  const insert = (rows: number, columns: number) => {
    handle.run((state) =>
      insertTable(state, language, rows, columns, {
        caption: t("format.tableCaption"),
        header: (column) => t("format.tableColumn", { n: column })
      })
    );
    popover.setOpen(false);
  };
  return (
    <>
      <ToolButton
        label={t("format.table")}
        disabled={disabled}
        buttonRef={popover.buttonRef}
        expanded={popover.open}
        onClick={() => popover.setOpen((value) => !value)}
      >
        <Table size={15} aria-hidden />
      </ToolButton>
      {popover.open &&
        createPortal(
          <div
            ref={popover.popoverRef}
            className="format-popover format-table-popover"
            role="dialog"
            aria-label={t("format.table")}
            style={popover.position ?? { visibility: "hidden" }}
          >
            <p className="format-popover-title">
              {t("format.tableSize", { rows: hover.rows, columns: hover.columns })}
            </p>
            <div
              className="format-table-grid"
              style={{ gridTemplateColumns: `repeat(${TABLE_MAX_COLUMNS}, 18px)` }}
            >
              {Array.from({ length: TABLE_MAX_ROWS * TABLE_MAX_COLUMNS }, (_, index) => {
                const rows = Math.floor(index / TABLE_MAX_COLUMNS) + 1;
                const columns = (index % TABLE_MAX_COLUMNS) + 1;
                const active = rows <= hover.rows && columns <= hover.columns;
                return (
                  <button
                    key={index}
                    type="button"
                    className={active ? "is-active" : undefined}
                    aria-label={t("format.tableSize", { rows, columns })}
                    onMouseEnter={() => setHover({ rows, columns })}
                    onFocus={() => setHover({ rows, columns })}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => insert(rows, columns)}
                  />
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

export function FormatToolbar({
  language,
  handle,
  hasChapters,
  imagePaths,
  activePath,
  entryPath,
  symbolButton,
  leading,
  onComment,
  t
}: {
  language: FormatLanguage;
  handle: FormatHandle;
  /** LaTeX: whether the document class has \chapter (report, book). */
  hasChapters: boolean;
  /** Image files in the project, for the figure picker. */
  imagePaths: string[];
  activePath: string;
  entryPath: string;
  /** The symbol palette, rendered in the toolbar. */
  symbolButton?: ReactNode;
  /** Shown first in the toolbar (the Code/Visual switch). */
  leading?: ReactNode;
  /** Opens a comment draft on the given line; hidden when absent. */
  onComment?: (line: number) => void;
  t: Translator;
}) {
  useEditorVersion(handle);
  const view = handle.view();
  const state = view?.state;
  const editable = !!state && !state.readOnly;
  const heading = state ? headingAt(state, language) : "";
  const canUndo = !!state && editable && undoDepth(state) > 0;
  const canRedo = !!state && editable && redoDepth(state) > 0;
  const mod = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";

  const headingOptions: Array<{ value: string; label: string }> =
    language === "latex"
      ? [
          { value: "", label: t("format.heading.normal") },
          ...LATEX_HEADINGS.filter((name) => name !== "chapter" || hasChapters || heading === "chapter").map((name) => ({
            value: name,
            label: t(`format.heading.${name}`)
          }))
        ]
      : [
          { value: "", label: t("format.heading.normal") },
          ...[1, 2, 3, 4].map((level) => ({ value: String(level), label: t("format.heading.level", { level }) }))
        ];
  if (heading && !headingOptions.some((option) => option.value === heading)) {
    headingOptions.push({ value: heading, label: language === "latex" ? `\\${heading}` : "=".repeat(Number(heading)) });
  }

  return (
    <div className="format-toolbar" role="toolbar" aria-label={t("format.toolbar")}>
      {leading && (
        <>
          {leading}
          <span className="format-toolbar-divider" aria-hidden />
        </>
      )}
      <div className="format-toolbar-group">
        <ToolButton label={t("format.undo")} shortcut={`${mod}Z`} disabled={!canUndo} onClick={() => handle.command(undo)}>
          <Undo2 size={15} aria-hidden />
        </ToolButton>
        <ToolButton
          label={t("format.redo")}
          shortcut={mod === "⌘" ? "⇧⌘Z" : "Ctrl+Y"}
          disabled={!canRedo}
          onClick={() => handle.command(redo)}
        >
          <Redo2 size={15} aria-hidden />
        </ToolButton>
      </div>
      <span className="format-toolbar-divider" aria-hidden />
      <select
        className="format-toolbar-heading"
        aria-label={t("format.heading")}
        value={heading}
        disabled={!editable}
        onChange={(event) => {
          const value = event.target.value;
          handle.run((current) => setHeading(current, language, value));
        }}
      >
        {headingOptions.map((option) => (
          <option key={option.value || "normal"} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <span className="format-toolbar-divider" aria-hidden />
      <div className="format-toolbar-group">
        <ToolButton
          label={t("format.bold")}
          shortcut={`${mod}B`}
          disabled={!editable}
          onClick={() => handle.run((current) => toggleInline(current, language, "bold"))}
        >
          <Bold size={15} aria-hidden />
        </ToolButton>
        <ToolButton
          label={t("format.italic")}
          shortcut={`${mod}I`}
          disabled={!editable}
          onClick={() => handle.run((current) => toggleInline(current, language, "italic"))}
        >
          <Italic size={15} aria-hidden />
        </ToolButton>
      </div>
      <span className="format-toolbar-divider" aria-hidden />
      <div className="format-toolbar-group">
        <ToolButton
          label={t("format.mathInline")}
          disabled={!editable}
          onClick={() => handle.run((current) => insertMath(current, language, false))}
        >
          <Radical size={15} aria-hidden />
        </ToolButton>
        <ToolButton
          label={t("format.mathDisplay")}
          disabled={!editable}
          onClick={() => handle.run((current) => insertMath(current, language, true))}
        >
          <SquareFunction size={15} aria-hidden />
        </ToolButton>
        {symbolButton}
      </div>
      <span className="format-toolbar-divider" aria-hidden />
      <div className="format-toolbar-group">
        <ToolButton
          label={t("format.link")}
          disabled={!editable}
          onClick={() => handle.run((current) => insertLink(current, language, t("format.linkText")))}
        >
          <Link size={15} aria-hidden />
        </ToolButton>
        <ToolButton
          label={t("format.reference")}
          disabled={!editable}
          onClick={() => handle.run((current) => insertReference(current, language))}
        >
          <AtSign size={15} aria-hidden />
        </ToolButton>
        <ToolButton
          label={t("format.citation")}
          disabled={!editable}
          onClick={() => {
            if (handle.run((current) => insertCitation(current, language))) {
              handle.command(startCompletion);
            }
          }}
        >
          <Quote size={15} aria-hidden />
        </ToolButton>
        {onComment && (
          <ToolButton
            label={t("format.comment")}
            disabled={!state}
            onClick={() => {
              const current = handle.view()?.state;
              if (current) onComment(current.doc.lineAt(current.selection.main.head).number);
            }}
          >
            <MessageSquarePlus size={15} aria-hidden />
          </ToolButton>
        )}
      </div>
      <span className="format-toolbar-divider" aria-hidden />
      <div className="format-toolbar-group">
        <FigureButton
          language={language}
          handle={handle}
          imagePaths={imagePaths}
          activePath={activePath}
          entryPath={entryPath}
          disabled={!editable}
          t={t}
        />
        <TableButton language={language} handle={handle} disabled={!editable} t={t} />
        <ToolButton
          label={t("format.bulletList")}
          disabled={!editable}
          onClick={() => handle.run((current) => insertList(current, language, "bullet"))}
        >
          <List size={15} aria-hidden />
        </ToolButton>
        <ToolButton
          label={t("format.numberedList")}
          disabled={!editable}
          onClick={() => handle.run((current) => insertList(current, language, "numbered"))}
        >
          <ListOrdered size={15} aria-hidden />
        </ToolButton>
      </div>
      <span className="format-toolbar-spacer" />
      <ToolButton
        label={t("format.search")}
        shortcut={`${mod}F`}
        disabled={!state}
        onClick={() => handle.command(openSearchPanel)}
      >
        <Search size={15} aria-hidden />
      </ToolButton>
    </div>
  );
}
