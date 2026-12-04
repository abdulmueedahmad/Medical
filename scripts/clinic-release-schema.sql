-- Apply only to a specifically authorized clinic database after a verified backup.
-- Idempotent additive schema migration; no patient rows are modified.
BEGIN;
CREATE TABLE IF NOT EXISTS public.clinic_offline_devices (
 device_id uuid PRIMARY KEY,
 role text NOT NULL CHECK(role='doctor'),
 token_hash text NOT NULL CHECK(token_hash ~ '^[a-f0-9]{64}$'),
 label text NOT NULL CHECK(length(label) BETWEEN 1 AND 80),
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 revoked_at timestamptz,
 CHECK(expires_at>created_at)
);
CREATE INDEX IF NOT EXISTS clinic_offline_devices_active_idx ON public.clinic_offline_devices(role,expires_at) WHERE revoked_at IS NULL;
ALTER TABLE public.clinic_staff_credentials ADD COLUMN IF NOT EXISTS recovery_email_encrypted text;
ALTER TABLE public.clinic_staff_credentials ADD COLUMN IF NOT EXISTS recovery_verified_at timestamptz;
CREATE TABLE IF NOT EXISTS public.clinic_staff_challenges (
 role text NOT NULL CHECK(role IN ('admin','doctor')),
 purpose text NOT NULL CHECK(purpose IN ('setup','reset')),
 challenge_id text NOT NULL,
 email_encrypted text NOT NULL,
 otp_hash text NOT NULL,
 issued_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 attempts int NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 5),
 consumed boolean NOT NULL DEFAULT false,
 PRIMARY KEY(role,purpose)
);
-- Defense in depth: enforce uniqueness even if an application write bypasses the queue lock.
CREATE UNIQUE INDEX IF NOT EXISTS clinic_payment_reference_unique
 ON public.clinic_items ((doc->>'paymentRefHash'))
 WHERE kind='appointments' AND doc->>'paymentRefHash' IS NOT NULL;
COMMIT;
-- Owner must explicitly grant SELECT, INSERT, UPDATE on the two optional tables to the intended application role.
-- Verify privileges and table constraints before enabling offline or recovery features.
