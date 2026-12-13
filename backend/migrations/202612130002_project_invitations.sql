-- Naskah FSTI: project invitations addressed by email.
-- A pending row is created when the invited address has no account yet; it is
-- turned into a project role the first time that address signs in with a
-- verified campus identity, then deleted.

CREATE TABLE public.project_invitations (
    id uuid NOT NULL,
    project_id uuid NOT NULL,
    email text NOT NULL,
    role text NOT NULL,
    invited_by uuid,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT project_invitations_pkey PRIMARY KEY (id),
    CONSTRAINT project_invitations_project_email_key UNIQUE (project_id, email),
    CONSTRAINT project_invitations_role_check CHECK (role IN ('ReadWrite', 'ReadOnly')),
    CONSTRAINT project_invitations_email_normalized CHECK (email = lower(btrim(email))),
    CONSTRAINT project_invitations_project_id_fkey FOREIGN KEY (project_id)
        REFERENCES public.projects(id) ON DELETE CASCADE,
    CONSTRAINT project_invitations_invited_by_fkey FOREIGN KEY (invited_by)
        REFERENCES public.users(id) ON DELETE SET NULL
);

CREATE INDEX project_invitations_email_idx ON public.project_invitations (email);
