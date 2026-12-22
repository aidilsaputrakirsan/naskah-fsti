import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Check, MessageSquare, MessageSquarePlus, RotateCcw } from "lucide-react";
import { UiBadge, UiButton, UiTextarea } from "@/components/ui";
import { formatDateTime, type Translator, type UiLocale } from "@/lib/i18n";
import type { ProjectComment } from "@/lib/api/types";
import {
  placeCommentThreads,
  type CommentThread,
  type PlacedCommentThread
} from "@/features/comments/commentThreads";
import type { ProjectCommentsController } from "@/features/comments/useProjectComments";

/** The quoted source line: three lines at most, with a toggle for the rest. */
export function CommentQuote({ text, t }: { text: string; t: Translator }) {
  const [expanded, setExpanded] = useState(false);
  const [clipped, setClipped] = useState(false);
  const ref = useRef<HTMLPreElement | null>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (element && !expanded) setClipped(element.scrollHeight > element.clientHeight + 1);
  }, [expanded, text]);
  return (
    <div className="comment-thread-quote-wrap">
      <pre ref={ref} className={`comment-thread-quote${expanded ? " is-expanded" : ""}`}>
        {text}
      </pre>
      {(clipped || expanded) && (
        <button
          type="button"
          className="comment-thread-quote-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? t("comments.quoteLess") : t("comments.quoteMore")}
        </button>
      )}
    </div>
  );
}

export type CommentDraft = { path: string; line: number; quotedText: string };

function errorText(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function CommentItem({
  comment,
  locale,
  onEdit,
  onDelete,
  t
}: {
  comment: ProjectComment;
  locale: UiLocale;
  onEdit: (body: string) => Promise<unknown>;
  onDelete: () => Promise<unknown>;
  t: Translator;
}) {
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(comment.body);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(operation: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await operation();
      setEditing(false);
    } catch (cause) {
      setError(errorText(cause, t("comments.saveFailed")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="comment-item">
      <div className="comment-item-meta">
        <strong>{comment.author_name ?? t("comments.formerMember")}</strong>
        <time dateTime={comment.created_at}>{formatDateTime(locale, comment.created_at)}</time>
        {comment.edited_at && <span>{t("comments.edited")}</span>}
      </div>
      {editing ? (
        <>
          <UiTextarea
            aria-label={t("comments.editLabel")}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={3}
            disabled={busy}
          />
          <div className="comment-actions">
            <UiButton size="sm" onClick={() => setEditing(false)} disabled={busy}>
              {t("common.cancel")}
            </UiButton>
            <UiButton
              size="sm"
              variant="primary"
              onClick={() => void act(() => onEdit(body))}
              disabled={busy || !body.trim()}
            >
              {t("comments.save")}
            </UiButton>
          </div>
        </>
      ) : (
        <p className="comment-item-body">{comment.body}</p>
      )}
      {!editing && (comment.can_edit || comment.can_delete) && (
        <div className="comment-item-links">
          {comment.can_edit && (
            <button type="button" onClick={() => { setBody(comment.body); setEditing(true); }}>
              {t("comments.edit")}
            </button>
          )}
          {comment.can_delete && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm(t(comment.parent_id ? "comments.deleteReplyConfirm" : "comments.deleteThreadConfirm"))) {
                  void act(onDelete);
                }
              }}
              disabled={busy}
            >
              {t("comments.delete")}
            </button>
          )}
        </div>
      )}
      {error && <p className="comment-error" role="alert">{error}</p>}
    </div>
  );
}

function ThreadCard({
  thread,
  focused,
  canComment,
  controller,
  onReveal,
  locale,
  t
}: {
  thread: PlacedCommentThread;
  focused: boolean;
  canComment: boolean;
  controller: ProjectCommentsController;
  onReveal: (path: string, line: number) => void;
  locale: UiLocale;
  t: Translator;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [reply, setReply] = useState("");
  const [replying, setReplying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { root } = thread;
  const path = root.document_path ?? "";
  const line = thread.currentLine ?? root.line_number ?? 1;

  useEffect(() => {
    if (focused) ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [focused]);

  async function act(operation: () => Promise<unknown>, after?: () => void) {
    setBusy(true);
    setError(null);
    try {
      await operation();
      after?.();
    } catch (cause) {
      setError(errorText(cause, t("comments.saveFailed")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article
      ref={ref}
      className={`comment-thread${focused ? " comment-thread--focused" : ""}${root.resolved_at ? " comment-thread--resolved" : ""}`}
      data-thread-id={root.id}
    >
      <header className="comment-thread-header">
        <button type="button" className="comment-thread-location" onClick={() => onReveal(path, line)}>
          {path}:{line}
        </button>
        {thread.currentLine === null && (
          <UiBadge tone="warning">{t("comments.lineChanged")}</UiBadge>
        )}
        {root.resolved_at && (
          <UiBadge tone="success">{t("comments.resolvedBadge")}</UiBadge>
        )}
      </header>
      {root.quoted_text && <CommentQuote text={root.quoted_text} t={t} />}
      <CommentItem
        comment={root}
        locale={locale}
        onEdit={(body) => controller.edit(root.id, body)}
        onDelete={() => controller.remove(root.id)}
        t={t}
      />
      {thread.replies.map((item) => (
        <CommentItem
          key={item.id}
          comment={item}
          locale={locale}
          onEdit={(body) => controller.edit(item.id, body)}
          onDelete={() => controller.remove(item.id)}
          t={t}
        />
      ))}
      {root.resolved_at && root.resolved_by_name && (
        <p className="comment-thread-note">
          {t("comments.resolvedBy", { name: root.resolved_by_name })}
        </p>
      )}
      {replying ? (
        <div className="comment-reply">
          <UiTextarea
            aria-label={t("comments.replyLabel")}
            value={reply}
            onChange={(event) => setReply(event.target.value)}
            rows={2}
            autoFocus
            disabled={busy}
          />
          <div className="comment-actions">
            <UiButton size="sm" onClick={() => setReplying(false)} disabled={busy}>
              {t("common.cancel")}
            </UiButton>
            <UiButton
              size="sm"
              variant="primary"
              disabled={busy || !reply.trim()}
              onClick={() => void act(() => controller.reply(root.id, reply), () => {
                setReply("");
                setReplying(false);
              })}
            >
              {t("comments.send")}
            </UiButton>
          </div>
        </div>
      ) : (
        <div className="comment-actions">
          {canComment && (
            <UiButton size="sm" onClick={() => setReplying(true)} disabled={busy}>
              {t("comments.reply")}
            </UiButton>
          )}
          {root.can_resolve && (
            <UiButton
              size="sm"
              onClick={() => void act(() => controller.setResolved(root.id, !root.resolved_at))}
              disabled={busy}
            >
              {root.resolved_at ? (
                <><RotateCcw size={13} aria-hidden />{t("comments.reopen")}</>
              ) : (
                <><Check size={13} aria-hidden />{t("comments.resolve")}</>
              )}
            </UiButton>
          )}
        </div>
      )}
      {error && <p className="comment-error" role="alert">{error}</p>}
    </article>
  );
}

export function CommentsPanel({
  width,
  controller,
  activePath,
  activeText,
  canComment,
  getCursorLine,
  draft,
  onStartDraft,
  onCancelDraft,
  focusedThreadId,
  onReveal,
  locale,
  t
}: {
  width: number;
  controller: ProjectCommentsController;
  activePath: string;
  /** Text of the active document, or null when it is not a text document. */
  activeText: string | null;
  canComment: boolean;
  /** Line of the editor cursor at the moment of the click. */
  getCursorLine: () => number | null;
  draft: CommentDraft | null;
  onStartDraft: (line: number) => void;
  onCancelDraft: () => void;
  focusedThreadId: string | null;
  onReveal: (path: string, line: number) => void;
  locale: UiLocale;
  t: Translator;
}) {
  const [filter, setFilter] = useState<"open" | "resolved">("open");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ordered = useMemo(() => {
    const active = activeText === null
      ? []
      : placeCommentThreads(controller.threads, activePath, activeText).sort(
          (left, right) => (left.currentLine ?? Infinity) - (right.currentLine ?? Infinity)
        );
    const others: PlacedCommentThread[] = controller.threads
      .filter((thread: CommentThread) => activeText === null || thread.root.document_path !== activePath)
      .map((thread) => ({ ...thread, currentLine: thread.root.line_number ?? null }))
      .sort((left, right) =>
        (left.root.document_path ?? "").localeCompare(right.root.document_path ?? "") ||
        (left.currentLine ?? 0) - (right.currentLine ?? 0)
      );
    return [...active, ...others];
  }, [activeText, activePath, controller.threads]);
  const openCount = ordered.filter((thread) => !thread.root.resolved_at).length;
  const resolvedCount = ordered.length - openCount;
  const visible = ordered.filter((thread) => (filter === "open") === !thread.root.resolved_at);

  useEffect(() => {
    setBody("");
    setError(null);
  }, [draft?.path, draft?.line]);

  useEffect(() => {
    if (!focusedThreadId) return;
    const thread = ordered.find((item) => item.root.id === focusedThreadId);
    if (thread) setFilter(thread.root.resolved_at ? "resolved" : "open");
  }, [focusedThreadId, ordered]);

  async function submitThread() {
    if (!draft || !body.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await controller.createThread({
        document_path: draft.path,
        line_number: draft.line,
        quoted_text: draft.quotedText,
        body
      });
      setBody("");
      setFilter("open");
      onCancelDraft();
    } catch (cause) {
      setError(errorText(cause, t("comments.saveFailed")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="panel panel-right comments-panel" style={{ width }}>
      <div className="panel-header">
        <h2 className="comments-panel-title">
          <MessageSquare size={13} aria-hidden />
          {t("comments.title")}
        </h2>
        <span className="panel-header-count">{openCount}</span>
      </div>
      <div className="comments-panel-body">
        {canComment && activeText !== null && !draft && (
          <UiButton
            size="sm"
            className="comments-start"
            onClick={() => onStartDraft(getCursorLine() ?? 1)}
          >
            <MessageSquarePlus size={14} aria-hidden />
            {t("comments.addAtCursor")}
          </UiButton>
        )}
        {!canComment && <p className="comments-hint">{t("comments.signInToComment")}</p>}
        {draft && (
          <section className="comment-draft" aria-label={t("comments.newThread")}>
            <p className="comment-draft-location">
              {t("comments.draftLocation", { path: draft.path, line: draft.line })}
            </p>
            {draft.quotedText && <CommentQuote text={draft.quotedText} t={t} />}
            <UiTextarea
              aria-label={t("comments.newThread")}
              placeholder={t("comments.placeholder")}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={3}
              autoFocus
              disabled={busy}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault();
                  void submitThread();
                }
              }}
            />
            <div className="comment-actions">
              <UiButton size="sm" onClick={onCancelDraft} disabled={busy}>
                {t("common.cancel")}
              </UiButton>
              <UiButton
                size="sm"
                variant="primary"
                onClick={() => void submitThread()}
                disabled={busy || !body.trim()}
              >
                {t("comments.send")}
              </UiButton>
            </div>
            {error && <p className="comment-error" role="alert">{error}</p>}
          </section>
        )}
        <div className="comments-filter" role="tablist" aria-label={t("comments.filterLabel")}>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "open"}
            onClick={() => setFilter("open")}
          >
            {t("comments.filterOpen", { count: openCount })}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "resolved"}
            onClick={() => setFilter("resolved")}
          >
            {t("comments.filterResolved", { count: resolvedCount })}
          </button>
        </div>
        {controller.error ? (
          <p className="comment-error" role="alert">
            {errorText(controller.error, t("comments.loadFailed"))}
          </p>
        ) : controller.loading ? (
          <p className="comments-hint">{t("comments.loading")}</p>
        ) : visible.length === 0 ? (
          <p className="comments-hint">
            {filter === "open" ? t("comments.emptyOpen") : t("comments.emptyResolved")}
          </p>
        ) : (
          <div className="comments-list">
            {visible.map((thread) => (
              <ThreadCard
                key={thread.root.id}
                thread={thread}
                focused={thread.root.id === focusedThreadId}
                canComment={canComment}
                controller={controller}
                onReveal={onReveal}
                locale={locale}
                t={t}
              />
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
