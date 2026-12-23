# Cloudflare D1 foundation

The server-side adapter is in src/utils/d1.ts. Configure CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_DATABASE_ID and CLOUDFLARE_API_TOKEN in the target Vercel environment. Rotate any exposed token before testing. Never use NEXT_PUBLIC_ variables for credentials.

Before deployment, run npm ci and npm run build. In an authenticated server-side test, execute queryD1('SELECT 1 AS connection_test') and verify the result. Do not expose an unrestricted SQL endpoint.

This change does not persist appointments, reviews or patient records. Existing WhatsApp booking and review behavior remains unchanged. Before collecting medical or personal information, establish authorization, retention, consent, abuse prevention, backups and applicable privacy requirements. Use synthetic data for tests. Do not connect preview deployments to production patient data.
