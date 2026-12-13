-- Naskah FSTI: let a lecturer delete their account.
--
-- The account's own projects are deleted by the application first. What
-- remains are traces in other people's projects (uploads, revisions, comments,
-- share links). Those rows stay and lose the reference to the deleted account.
-- External Git links and import jobs started by the account are removed with
-- it, because they depend on its OAuth grant, which is removed too.
--
-- audit_events keeps the actor id as a plain value without a foreign key, so
-- the audit trail survives account deletion as a pseudonymous id.

ALTER TABLE public.audit_events
    DROP CONSTRAINT audit_events_actor_user_id_fkey;

ALTER TABLE public.comments
    DROP CONSTRAINT comments_actor_user_id_fkey,
    ADD CONSTRAINT comments_actor_user_id_fkey FOREIGN KEY (actor_user_id)
        REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.project_assets
    DROP CONSTRAINT project_assets_uploaded_by_fkey,
    ADD CONSTRAINT project_assets_uploaded_by_fkey FOREIGN KEY (uploaded_by)
        REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.project_organization_access
    DROP CONSTRAINT project_organization_access_granted_by_fkey,
    ADD CONSTRAINT project_organization_access_granted_by_fkey FOREIGN KEY (granted_by)
        REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.project_pdf_artifacts
    DROP CONSTRAINT project_pdf_artifacts_created_by_fkey,
    ADD CONSTRAINT project_pdf_artifacts_created_by_fkey FOREIGN KEY (created_by)
        REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.project_share_links
    DROP CONSTRAINT project_share_links_created_by_fkey,
    ADD CONSTRAINT project_share_links_created_by_fkey FOREIGN KEY (created_by)
        REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.project_snapshots
    DROP CONSTRAINT project_snapshots_created_by_fkey,
    ADD CONSTRAINT project_snapshots_created_by_fkey FOREIGN KEY (created_by)
        REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.project_template_organization_access
    DROP CONSTRAINT project_template_organization_access_granted_by_fkey,
    ADD CONSTRAINT project_template_organization_access_granted_by_fkey FOREIGN KEY (granted_by)
        REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.project_thumbnails
    DROP CONSTRAINT project_thumbnails_updated_by_fkey,
    ADD CONSTRAINT project_thumbnails_updated_by_fkey FOREIGN KEY (updated_by)
        REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.revisions
    DROP CONSTRAINT revisions_actor_user_id_fkey,
    ADD CONSTRAINT revisions_actor_user_id_fkey FOREIGN KEY (actor_user_id)
        REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.external_git_inbound_jobs
    DROP CONSTRAINT external_git_inbound_jobs_requested_by_user_id_fkey,
    ADD CONSTRAINT external_git_inbound_jobs_requested_by_user_id_fkey FOREIGN KEY (requested_by_user_id)
        REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE public.external_git_project_links
    DROP CONSTRAINT external_git_project_links_linked_by_user_id_fkey,
    ADD CONSTRAINT external_git_project_links_linked_by_user_id_fkey FOREIGN KEY (linked_by_user_id)
        REFERENCES public.users(id) ON DELETE CASCADE;
