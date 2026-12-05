-- Additive migration: apply to the authorized production DB only after backup.
-- Grant SELECT, INSERT, UPDATE on this table to the actual clinic application role.
-- Do not copy preview data or credentials into this table.
CREATE TABLE IF NOT EXISTS public.clinic_gateway_live_credentials (
 provider text NOT NULL CHECK(provider IN ('jazzcash','easypaisa')),
 credential_version uuid NOT NULL,
 merchant_id text NOT NULL CHECK(merchant_id ~ '^[A-Za-z0-9_-]{1,100}$'),
 encrypted_credentials text NOT NULL CHECK(length(encrypted_credentials) BETWEEN 40 AND 12000),
 is_current boolean NOT NULL DEFAULT true,
 state text NOT NULL DEFAULT 'pending_verification' CHECK(state IN ('pending_verification','active','verification_failed','disabled')),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(provider,credential_version)
);
CREATE UNIQUE INDEX IF NOT EXISTS clinic_gateway_live_current ON public.clinic_gateway_live_credentials(provider) WHERE is_current;
