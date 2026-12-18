-- Existing and new accounts hide adult titles by default.
ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS hide_adult_content boolean NOT NULL DEFAULT true;