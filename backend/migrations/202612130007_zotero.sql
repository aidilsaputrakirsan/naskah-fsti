-- Naskah FSTI: Zotero reference libraries.
--
-- Each account may store one Zotero API key, encrypted with AES-256-GCM under
-- the deployment key ZOTERO_API_KEY_ENCRYPTION_KEY; the plaintext never
-- reaches the database or the browser. A project .bib file can be linked to a
-- Zotero library or collection and regenerated from it on request.

CREATE TABLE public.zotero_connections (
    user_id uuid PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    zotero_user_id bigint NOT NULL,
    zotero_username text NOT NULL,
    encrypted_api_key bytea NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE public.project_zotero_links (
    project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    path text NOT NULL,
    library_type text NOT NULL CHECK (library_type IN ('user', 'group')),
    library_id bigint NOT NULL,
    library_name text NOT NULL,
    collection_key text,
    collection_name text,
    linked_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
    last_synced_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
    last_synced_at timestamp with time zone NOT NULL,
    entry_count integer NOT NULL,
    PRIMARY KEY (project_id, path)
);
