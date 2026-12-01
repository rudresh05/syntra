-- Existing installs must reconnect GitHub after this migration.
BEGIN;

CREATE TABLE IF NOT EXISTS public.github_connections (
    github_account_id TEXT PRIMARY KEY,
    github_owner TEXT NOT NULL,
    github_repo TEXT NOT NULL,
    github_branch TEXT NOT NULL,
    encrypted_token TEXT NOT NULL
);

ALTER TABLE public.github_connections ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.github_connections FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.github_connections TO service_role;

ALTER TABLE public.profiles DROP COLUMN IF EXISTS github_token;

COMMIT;
