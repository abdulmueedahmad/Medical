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

-- Separate live order ledger. Never copy preview orders into it.
CREATE TABLE IF NOT EXISTS public.clinic_gateway_live_orders (
 order_id uuid PRIMARY KEY,
 appointment_id text NOT NULL UNIQUE CHECK(length(appointment_id) BETWEEN 1 AND 100),
 provider text NOT NULL CHECK(provider IN ('jazzcash','easypaisa')),
 merchant_id text NOT NULL,
 credential_version uuid NOT NULL,
 amount_minor integer NOT NULL CHECK(amount_minor=200000),
 currency text NOT NULL CHECK(currency='PKR'),
 created_at timestamptz NOT NULL,
 paid_at timestamptz,
 transaction_fingerprint text UNIQUE CHECK(transaction_fingerprint ~ '^[0-9a-f]{64}$'),
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','paid')),
 requires_review boolean NOT NULL DEFAULT false,
 FOREIGN KEY(provider,credential_version) REFERENCES public.clinic_gateway_live_credentials(provider,credential_version),
 CHECK((state='pending' AND paid_at IS NULL AND transaction_fingerprint IS NULL AND NOT requires_review) OR (state='paid' AND paid_at>=created_at AND transaction_fingerprint IS NOT NULL))
);
