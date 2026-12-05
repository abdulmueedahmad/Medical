-- Preview database only, not production.
CREATE TABLE IF NOT EXISTS public.clinic_gateway_preview_config (provider text PRIMARY KEY CHECK(provider IN ('jazzcash','easypaisa')), encrypted_credentials text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(), CHECK(length(encrypted_credentials) BETWEEN 20 AND 12000));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.clinic_gateway_preview_config TO clinic_preview_app;
