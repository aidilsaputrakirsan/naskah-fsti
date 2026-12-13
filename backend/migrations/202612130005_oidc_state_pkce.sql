-- Naskah FSTI (AUDIT L3): keep the PKCE code verifier with the one-time OIDC
-- login state. Nullable so logins started before this migration still finish.
ALTER TABLE public.oidc_states ADD COLUMN pkce_verifier text;
