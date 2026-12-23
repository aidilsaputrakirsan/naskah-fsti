-- Naskah FSTI: personal project tags ("Penelitian", "Mengajar", ...).
--
-- Tags belong to one account and are never shown to anyone else, like the
-- per-user archive and trash. A project can carry several of the owner's
-- tags; removing a tag or the project removes the assignment.

CREATE TABLE public.project_tags (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    name text NOT NULL,
    color text NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT project_tags_name_length CHECK (char_length(name) BETWEEN 1 AND 40)
);

CREATE UNIQUE INDEX idx_project_tags_user_name ON public.project_tags USING btree (user_id, lower(name));

CREATE TABLE public.project_tag_assignments (
    tag_id uuid NOT NULL REFERENCES public.project_tags(id) ON DELETE CASCADE,
    project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    PRIMARY KEY (tag_id, project_id)
);

CREATE INDEX idx_project_tag_assignments_project ON public.project_tag_assignments USING btree (project_id);
