-- Apply only after verified backup and isolated migration rehearsal.
-- Additive migration. Existing patient, session and appointment rows are unchanged.
BEGIN;
CREATE TABLE IF NOT EXISTS public.clinic_google_drive_connection (
 id integer PRIMARY KEY CHECK (id=1),
 folder_id text NOT NULL CHECK (folder_id ~ '^[-_a-zA-Z0-9]{10,200}$'),
 encrypted_refresh_token text NOT NULL CHECK (length(encrypted_refresh_token) BETWEEN 29 AND 8192),
 verified_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.clinic_google_drive_connection FROM PUBLIC;
COMMIT;
-- Grant SELECT and INSERT to the exact approved application role if it is not the owner.
-- No automatic token replacement or patient-data export is enabled by this migration.
