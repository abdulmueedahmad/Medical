# Clinic storage resilience: current release and activation gates

## Monitoring release

- Admin and Doctor see normal/warning (70%)/high (85%)/critical (95%)/full
  (100%) states for Neon, D1 and Google Drive. Unknown capacity is not zero
  usage. While the database screen is visible, it refreshes every two minutes.
- Only the Doctor can see Google account identity and exact quota; the admin
  receives only a categorical capacity signal. The existing Google authorization
  uses its clinic folder and account quota, never personal file contents.
- Authenticated storage-read and technical maintenance endpoints tolerate
  PostgreSQL SQLSTATE 53100 when their rate bucket insert fails. Emergency
  throttling is process-local and bounded. If the database cannot be read,
  authentication is unavailable or a cleanup transaction cannot commit,
  this is not a bypass. Other errors are not treated as disk-full.
- Existing doctor-only Neon technical cleanup still requires a fresh preview,
  explicit confirmation and successful transactional audit. No clinical rows
  or payment data are removed. D1/Drive cleanup remains blocked for real records
  until the custodian can prove recovery from independent archive copies.

## Provider recovery check (doctor-only)

Open Database Management → Verify secondary storage recovery. Confirm the
synthetic-only checkbox and run the check. This calls the real D1 REST API and
the verified clinic-only Drive folder, using a domain-separated key derived
from the active clinic encryption root (the same root selected for staff authentication and Drive authorization). It is independent of the D1 replica secret; the root must be retained for future recovery, and any future rotation must preserve decryptability. This is a new synthetic-only protocol key domain; the previous test did not save real overflow requests. It provisions an isolated D1 queue table,
writes an authenticated encrypted dummy, reads and decrypts it, then removes
the exact synthetic row. In Drive it writes an app-marked ciphertext file in
the authorized clinic folder, reads it back and trashes only the exact dummy
file created by that test. No personal files are listed or read. A failed check
may leave a dummy artifact; never bulk-delete. Results are scoped to this check
and must be reviewed by the clinic custodian before enabling patient data.

## Overflow protocol (not active)

`src/lib/clinic-storage-overflow.mjs` is a tested protocol prototype. It has no
registered public intake endpoint and cannot save a patient request in production.
The concrete adapters in `clinic-overflow-providers.mjs` can be exercised by the
explicit doctor-only synthetic recovery check, but are not enabled for patients. It encrypts a minimal routine unpaid
appointment request with a separate key, uses a stable opaque request ID,
authenticates read-back, and never returns a confirmed appointment or queue
number. Simulated D1 and Drive adapters exercise the full/unreachable behavior.
A duplicate after an ambiguous provider write must reconcile by request ID
across both providers. A conflict must be reviewed, not overwritten.

Production activation requires all of the following:

1. Doctor/custodian confirms the dedicated clinic Google account (not personal
   content storage), authorized folder, backup retention and recovery key
   custody. Secure independent access to that folder must remain available if
   Neon cannot be read. Do not expose OAuth or encryption keys to the browser.
2. Provision a separate D1 queue table with bounded ciphertext entries and
   stable primary keys. Implement/test real Drive app-specific folder adapters,
   correctly handling quota errors and ambiguous create responses. Test both
   providers with synthetic writes, readback, recovery, and cleanup.
3. Public request intake must obtain explicit consent for encrypted cloud
   queuing, validate the usual routine appointment rules, rate-limit
   independently of Neon and honor the owner-controlled intake gate. Never
   queue payment details or confirmed slot assignments on nontransactional
   storage. The receipt must distinguish queued from received/confirmed.
4. Implement a recoverable reconciliation worker using the existing clinic
   booking transaction, stable request IDs, date and clinic-hour validation,
   manual conflict review and no duplicate queue numbers. Test primary-full,
   service outages, retries, recovery, missing encryption key, all-full, and
   rollback in a non-production environment. A daily free cron is not immediate
   reconciliation; display the delay honestly.
5. Do not redirect clinical record edits, medical histories, payments or
   concurrent slot confirmations into unrelated databases. A true all-feature
   failover requires a compatible transactional standby and single-writer
   coordination, or a separately designed and tested migration.

## Doctor-controlled cleanup of three stores

Use existing `ops/CLINIC_ARCHIVE.md` for eligible closed clinical records.
Before removing real medical data from **any** storage, verify two independently
recoverable encrypted copies outside the source; preserve the retention policy,
legal holds and audit trail, then delete precisely the authorized version.
The archive evidence policy in the prototype is a guard, not a deletion API.
Unverified replicas and unverified Drive files are never eligible for deletion.
If all three stores are full, a separately controlled encrypted archive (for
example two independent offline copies) is necessary before reclaiming capacity.
A copy elsewhere in the same full pool does not create new space. No automatic
deletion, permanent patient-data deletion or personal Drive cleanup is enabled.
