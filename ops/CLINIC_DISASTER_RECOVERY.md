# Clinic incident response and disaster recovery
Owner-approved operational runbook. Do not restore, delete data, rotate encryption keys or promote a deployment automatically. Keep patient information and credentials out of logs, chat, tickets and source control.

## Preparation
- Owner and designated recovery custodian: keep independent recovery access to domain registrar, GitHub, Vercel, Neon and payment providers; enable MFA and store recovery codes offline.
- Record reviewed production commit, deployment ID, database schema version and key version for every release. Keep an independently encrypted source/configuration backup. Store secret values in an authorized secrets vault, not GitHub.
- Review Neon point-in-time retention and scheduled snapshots against plan/cost. Target 7-30 days PITR if available; daily snapshots retained for at least 30 days if affordable. Protect the production branch after checking restrictions.
- Use ops/install-clinic-backup-timer.sh on a trusted clinic-controlled Linux host with dedicated read-only backup credentials and an age public recipient. Keep two independent encrypted copies, one offline/immutable. Keep age private identity and all required clinical encryption key versions in separate secured custody. Never replace a clinical key without planned re-encryption.
- Check backup freshness daily; test restore in isolated database quarterly and before critical migrations. A synthetic CI rehearsal is not proof of a real backup.
- Targets (not guarantees): RPO <= 24h for encrypted daily backup, <= 1h if continuous recovery and incident detection permit; RTO <= 4h for clean service recovery. Record actual drill outcomes.

## Incident response
1. Owner appoints incident lead; record times in UTC/PKT, scope and indicators. Use a known-clean device and separate communication channel.
2. Isolate affected devices; preserve logs, audit trail, suspect database branch and deployment evidence with limited access. Do not erase, reinstall or overwrite evidence. Suspend affected public intake/online payment and staff actions as necessary through authorized infrastructure controls. Keep a verified phone-based clinic workflow; never show fake payment success.
3. Revoke compromised sessions, API tokens, OAuth connections and passwords. Review all privileged accounts and DNS. Coordinate provider-side merchant access suspension/rotation if relevant. Preserve old decryption keys securely for authorized recovery, do not blindly rotate or delete them.
4. Identify cause, fix vulnerability, check dependencies and malicious changes. Review exact commit and runtime configuration. Vercel rollback is for known-clean compatible code only; previous builds can contain old environment values or vulnerable code. Rebuild clean source with current secured configuration when needed.
5. If database is affected, choose a point before compromise from Neon PITR or verified encrypted backup. Restore into an isolated branch/database with restricted access, never directly over production. Validate schema, row counts, clinical decryption, staff authorization, audit trail and payment reconciliation. Keep subsequent legitimate appointments/payments for controlled reconciliation; do not blindly replay transactions or sessions.
6. Verify on clean preview: admin/doctor sign-in and role boundaries; unpaid and paid appointment actions; payment callback/replay protection; offline queue lock and synchronization; mobile PWA update and safe cache behavior. Keep queued unsynced visits encrypted; do not clear browser storage before verified recovery.
7. Owner signs off on clean build and database. Switch traffic/configuration only after verification; re-enable services progressively. Revoke restored sessions and require fresh sign-in. Verify live domains and monitor errors, logins and payment discrepancies. No automatic restore or public checkout activation.
8. Assess patient-data exposure and payment fraud with qualified privacy/security counsel; notify affected parties, authorities and providers as required. Record findings and remediation, run follow-up drill.

## Recovery tools
- GitHub: private reviewed branch, clean source history and independent backup.
- Vercel: deployments and production promotion; rollback does not restore database.
- Neon: snapshots and point-in-time restore to isolated branch; do not finalize restore without explicit owner approval.
- Existing encrypted backup tools: scripts/clinic-postgres-backup.mjs, scripts/clinic-backup-health.mjs, ops/install-clinic-backup-timer.sh. Backup restore rehearsal workflow uses synthetic data only.
- Staff role passwords are not sent or stored in this runbook. Preserve authorized staff accounts, but revoke sessions and rotate credentials if compromise is suspected.

## Status and release gate
Before relying on this plan, verify actual snapshot schedule/retention, fresh independent encrypted backup and isolated restoration, MFA recovery access, alert delivery and run a timed drill. No guarantee of zero data loss or compromise prevention.
