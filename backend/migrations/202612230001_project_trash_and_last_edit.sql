-- Naskah FSTI: a per-user project trash, and who last edited each project.
--
-- Trash works like the per-user archive: the owner moves a project there and
-- can restore it; permanent deletion is only offered for projects already in
-- the owner's trash. Collaborators keep their access until that deletion.
--
-- project_last_edits keeps one row per project with the account behind the
-- most recent recorded edit (realtime typing, file and upload changes). The
-- user is cleared when the account is deleted; a guest edit stores no user.

CREATE TABLE public.project_user_trash (
    project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    trashed_at timestamp with time zone NOT NULL,
    PRIMARY KEY (project_id, user_id)
);

CREATE INDEX idx_project_user_trash_user ON public.project_user_trash USING btree (user_id);

CREATE TABLE public.project_last_edits (
    project_id uuid PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE,
    user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
    edited_at timestamp with time zone NOT NULL
);
