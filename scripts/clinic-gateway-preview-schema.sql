-- Preview database only, not production.
CREATE TABLE IF NOT EXISTS public.clinic_gateway_preview_config (provider text PRIMARY KEY CHECK(provider IN ('jazzcash','easypaisa')), encrypted_credentials text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(), CHECK(length(encrypted_credentials) BETWEEN 20 AND 12000));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.clinic_gateway_preview_config TO clinic_preview_app;


-- Isolated preview only. No live payment activation.
CREATE TABLE IF NOT EXISTS public.clinic_gateway_preview_orders (
 order_id uuid PRIMARY KEY,
 appointment_id text NOT NULL CHECK(length(appointment_id) BETWEEN 1 AND 100),
 provider text NOT NULL CHECK(provider IN ('jazzcash','easypaisa')),
 merchant_id text NOT NULL CHECK(length(merchant_id) BETWEEN 1 AND 100),
 credential_version text NOT NULL CHECK(length(credential_version) BETWEEN 1 AND 100),
 amount_minor integer NOT NULL CHECK(amount_minor=200000),
 currency text NOT NULL CHECK(currency='PKR'),
 created_at timestamptz NOT NULL,
 paid_at timestamptz,
 transaction_fingerprint text UNIQUE CHECK(transaction_fingerprint ~ '^[0-9a-f]{64}$'),
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','paid')),
 CHECK((state='pending' AND paid_at IS NULL AND transaction_fingerprint IS NULL) OR
       (state='paid' AND paid_at >= created_at AND transaction_fingerprint IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS clinic_gateway_preview_one_paid_booking
 ON public.clinic_gateway_preview_orders(appointment_id) WHERE state='paid';
GRANT SELECT, INSERT, UPDATE ON public.clinic_gateway_preview_orders TO clinic_preview_app;

-- Synthetic activation rehearsal only; this table never enables real checkout.
CREATE TABLE IF NOT EXISTS public.clinic_gateway_preview_revisions (
 provider text PRIMARY KEY CHECK(provider IN ('jazzcash','easypaisa')),
 merchant_id text NOT NULL CHECK(merchant_id ~ '^[A-Za-z0-9_-]{1,100}$'),
 credential_version uuid NOT NULL,
 encrypted_credentials text NOT NULL CHECK(length(encrypted_credentials) BETWEEN 20 AND 12000),
 disabled boolean NOT NULL DEFAULT false,
 state text NOT NULL DEFAULT 'pending_verification' CHECK(state IN ('pending_verification','active','verification_failed')),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.clinic_gateway_preview_revisions TO clinic_preview_app;
