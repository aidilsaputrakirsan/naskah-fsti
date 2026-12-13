-- Naskah FSTI: line comments with replies and resolved threads.
--
-- The baseline comments table had no endpoints yet. A thread is a root row
-- anchored to a line of a text document (path, line number, and the line's
-- text at the time, used to find the line again after edits). Replies point
-- to their root through parent_id and are removed with it.

ALTER TABLE public.comments
    ADD COLUMN parent_id uuid REFERENCES public.comments(id) ON DELETE CASCADE,
    ADD COLUMN document_path text,
    ADD COLUMN line_number integer,
    ADD COLUMN quoted_text text,
    ADD COLUMN edited_at timestamp with time zone,
    ADD COLUMN resolved_at timestamp with time zone,
    ADD COLUMN resolved_by uuid REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.comments
    ADD CONSTRAINT comments_body_length
        CHECK (char_length(body) BETWEEN 1 AND 5000) NOT VALID,
    ADD CONSTRAINT comments_thread_anchor
        CHECK (
            parent_id IS NOT NULL
            OR (document_path IS NOT NULL AND line_number >= 1)
        ) NOT VALID,
    ADD CONSTRAINT comments_reply_not_resolved
        CHECK (parent_id IS NULL OR resolved_at IS NULL) NOT VALID;

CREATE INDEX idx_comments_parent ON public.comments USING btree (parent_id);
