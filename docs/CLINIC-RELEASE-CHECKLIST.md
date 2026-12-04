# Clinic release checklist — deployment intentionally on hold

## Database and migration
- Confirm the existing clinic's source database inventory, collections, counts, schema, and encryption key custody using authorized clinic-only access. Do not infer an empty legacy database from empty PostgreSQL tables.
- Export a verified encrypted source backup before migration. Reconcile appointments, patients, clinical history and reviews against source counts, links, queue order, and uniqueness constraints in an isolated target. Do not copy password/session/rate-limit records blindly.
- Run scripts/clinic-release-schema.sql with the correct database owner after backup. Grant only required table privileges to the application role. Keep preview and production secrets separate.
- Do not change the production connection or DNS before owner review and migration sign-off. Retain rollback access and the previous deployment.
## Encryption and staff setup
- For an empty newly provisioned database only, run npm run clinic:bootstrap:production on the clinic-owned trusted computer.
- Store the generated key and setup hashes as sensitive Production environment variables. Keep the key in a separate protected recovery location. Never rotate or replace a key without a tested data re-encryption plan.
- Staff choose their own passwords and recovery email. Configure authenticated TLS SMTP with CLINIC_SMTP_HOST, CLINIC_SMTP_USER, CLINIC_SMTP_PASSWORD, CLINIC_EMAIL_FROM, CLINIC_SMTP_PORT (465 or 587). Test real delivery with authorized clinic accounts.
## WhatsApp
- Configure official provider credentials: CLINIC_WHATSAPP_TOKEN, CLINIC_WHATSAPP_PHONE_ID, CLINIC_WHATSAPP_API_VERSION, CLINIC_WHATSAPP_TEMPLATE, optional CLINIC_WHATSAPP_LANGUAGE.
- Verify approved template and consent for both staff recipients. Enable CLINIC_WHATSAPP_ENABLED only after test approval. Provider acceptance is not delivery confirmation. Do not include medical details in messages.
## Offline
- Keep CLINIC_OFFLINE_RECORDS_ENABLED unset until isolated PostgreSQL and browser tests pass. Test enrollment, wrong passwords, expiry, renewal, revoked devices, concurrent retries, interrupted synchronization, browser restart, lock on inactivity/background, no plaintext caches, and synthetic-only records.
- A revoked offline device may retain encrypted local data; remote revocation cannot erase it without connectivity. Use clinic-managed devices with disk encryption and strong separate passphrases. Do not clear unsynced queues.
## Backup and retention
- Use a clinic-owned trusted host, a dedicated read-only backup role, verified TLS, pg_dump compatible with server, and age encryption. Keep the private identity and application encryption key separate.
- Schedule daily encrypted backup and health check, keep independent encrypted copies, and rehearse restoration into an isolated database at least quarterly.
- Preserve backups for at least five years subject to applicable privacy obligations and owner-approved policy; do not automatically purge medical data. Check storage capacity and enforce access control.
## Release gate
- Successful CI is necessary, not sufficient. Verify preview smoke tests, database isolation, authenticated role checks, real delivery, restoration, migration reconciliation, and owner sign-off.
- Payment integration excluded by owner request. No production deployment, merge, or domain switch until explicit approval.
