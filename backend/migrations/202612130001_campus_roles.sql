-- Naskah FSTI: campus role derived from the verified email domain at sign-in.
-- NULL keeps upstream behaviour (local development accounts, or no allowlist).

ALTER TABLE public.users
    ADD COLUMN campus_role text;

ALTER TABLE public.users
    ADD CONSTRAINT users_campus_role_valid
    CHECK (campus_role IS NULL OR campus_role IN ('dosen', 'staf', 'mahasiswa'));
