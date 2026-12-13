-- Naskah FSTI: per-account storage quota overrides set by a site administrator.
-- Without a row, the quota comes from the account's campus role
-- (STORAGE_QUOTA_* environment values). quota_bytes NULL means unlimited.

CREATE TABLE public.user_storage_quotas (
    user_id uuid NOT NULL,
    quota_bytes bigint,
    updated_by uuid,
    updated_at timestamp with time zone NOT NULL,
    CONSTRAINT user_storage_quotas_pkey PRIMARY KEY (user_id),
    CONSTRAINT user_storage_quotas_quota_nonnegative CHECK (quota_bytes IS NULL OR quota_bytes >= 0),
    CONSTRAINT user_storage_quotas_user_id_fkey FOREIGN KEY (user_id)
        REFERENCES public.users(id) ON DELETE CASCADE,
    CONSTRAINT user_storage_quotas_updated_by_fkey FOREIGN KEY (updated_by)
        REFERENCES public.users(id) ON DELETE SET NULL
);
