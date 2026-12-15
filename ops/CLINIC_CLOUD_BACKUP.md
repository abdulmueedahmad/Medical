# Mobile-managed cloud backup: activation checklist

Status: synthetic cloud backup and restore tests passed. Production export is not enabled. The existing host-only backup tooling and restrictions remain unchanged.

## Before activation
- Clinic owner/custodian must approve the provider and data processing arrangements for medical records. Use a clinic-controlled Google account with MFA, recovery codes and no public/shared backup links. Do not upload records to a personal account without explicit privacy/security review.
- Use an approved trusted cloud backup execution environment. Hosted GitHub Actions is currently approved only for synthetic testing in the existing runbook; do not run a production dump there until the clinic owner and security reviewer approve the revised execution environment, its access controls, applicable privacy requirements, and retention policy.
- Generate an age keypair on a trusted device controlled by the clinic custodian. Save two secure independent copies of the private identity, outside Google Drive and GitHub. Only the public recipient is needed by the backup process. Never enter the private key, database password, OAuth refresh token or patient data in chat. Preserve the clinical encryption keys separately.
- Create a dedicated least-privilege read-only direct PostgreSQL backup credential, verify the exact production database and role, and configure verified TLS. Do not reuse the application write credential.
- Complete Google authorization with the limited drive.file scope and a clinic-specific writable folder. Testing-mode refresh tokens may expire after seven days. Verify stable authorization before scheduling.
- Run the first encrypted backup manually. Validate the ciphertext read-back checksum and restore into an isolated restricted recovery database, not production. Verify actual restore with the custodian.
- Only then enable scheduling and alerts. Keep a second independent encrypted copy, monitor quota and failures, and do not delete old backups automatically. Confirm any cost before activating paid services.

## Mobile management
The owner can review the private GitHub Actions status, Neon backup/recovery status, and Drive folder from a phone. The phone need not stay on for approved cloud execution. Production credentials must be configured through the provider's secret manager, not source files or messages. A hosted CI synthetic rehearsal is not evidence of a production backup.

## Current migration gate
Neon snapshot quota prevents a fresh native snapshot. The older snapshot is preserved. Do not apply the production Google Drive schema or enable the live setup until a current recovery copy and restore readiness have been verified. Preview migration is additive and has passed schema checks.
