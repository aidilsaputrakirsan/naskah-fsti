-- Naskah FSTI: when each account last signed in, for the admin account list.
--
-- Sessions are deleted on sign-out, so the time is kept on the account. It is
-- set whenever a sign-in session is issued. Existing accounts start from their
-- newest remaining session, or stay empty when none is left.

ALTER TABLE public.users ADD COLUMN last_login_at timestamp with time zone;

UPDATE public.users AS u
SET last_login_at = s.latest
FROM (
    SELECT user_id, max(issued_at) AS latest
    FROM public.auth_sessions
    GROUP BY user_id
) AS s
WHERE s.user_id = u.id;
