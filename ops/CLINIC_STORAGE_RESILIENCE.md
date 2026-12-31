# Clinic storage resilience

## Current behavior and doctor authorization

Neon remains the authoritative transactional database. The ordinary booking
and payment endpoints are unchanged. The dashboard reports measured usage
for Neon, D1 and Drive: warning (70%), high (85%), critical (95%), full (100%).
Only the doctor sees the verified Drive identity and exact usage. Technical
cleanup is doctor-only; it removes only expired technical Neon records.

The doctor must explicitly authorize **routine appointment emergency storage**
in Database Management after reviewing the dedicated clinic-controlled account,
limited data, retention and key custody. Authorization runs a new isolated D1
and Drive encrypted recovery check and provisions the additive isolated D1
queue, admission, receipt and review tables. No real data moves on activation.
The policy is bound to the current encrypted verified Drive connection, D1
database identity and key domain. Replacing an account or key disables new
overflow until authorization is renewed. Do not replace Drive while requests
remain queued; old queued copies must be recovered using the original account.

When enabled, a patient can explicitly opt in to the separate routine booking
flow. This uses Neon normally, including ordinary clinical details on a
successful primary transaction. A primary measurement at/above 95% or an
explicit PostgreSQL disk-full/read-only write rejection routes only normalized
routine contact details and preference to the encrypted secondary queue. D1
is tried if configured capacity is measured below 95%, reserving space for
admission. Drive is the next option, limited to the app-marker in the verified
clinic folder. A successful authenticated ciphertext readback returns an
unconfirmed pending receipt and opaque reference, not a confirmed booking,
slot reservation or queue number. Normal nonconsenting patients use the
unchanged primary-only booking flow. Payments, surgery, urgent requests,
medical history and patient directory edits never enter the secondary queue.

Admission uses the existing Neon booking rate limit, or a bounded independent
D1 ledger on explicit capacity/read-only rejection. If both admission stores
are unavailable, no new Drive request is accepted, even if Drive has space;
this avoids uncontrolled public writes. The primary must remain readable for
authorization and verified Drive connection. This is not complete database
outage failover. Missing measurements are not assumed to be free capacity.

## Recovery and cleanup

Daily reconciliation runs alongside the existing cron, and the doctor can
manually import bounded batches. When Neon capacity remains critical, imports
wait. Each encrypted request has a deterministic primary appointment ID and
authenticated fingerprint, so duplicates across providers or retries do not
allocate multiple queue numbers. Existing same-phone/day booking conflicts are
flagged for explicit doctor review without deleting the request. Incompatible
or expired preferred times require a new schedule. Doctor-only review can
inspect the limited contact data and retry import; payment or clinical history
is not included. No automatic appointment confirmation occurs.

After verifying the exact primary receipt, the source is marked imported,
not deleted. No automated clinical-data deletion is enabled. Real clinical
record archival still follows ops/CLINIC_ARCHIVE.md: two independent verified
recoverable copies outside the source, retention and legal-hold review,
custodian approval and exact-version deletion. If all three stores fill up,
separate external encrypted archive capacity is needed before real record
deletion. Do not delete personal Drive files or other folders. D1's technical
admission counters expire; the recovery check removes only its own exact dummy
row and sends its own exact Drive dummy file to trash.

The encryption root is the same active clinic key used by staff authentication
and Drive authorization, with domain-separated overflow key derivation. Retain
the appropriate root securely for recovery; rotation requires a tested key
migration. Never print or commit credentials.

## Verification status

Actual synthetic D1 and Drive write/read/cleanup verified by the doctor on
31 December 2026 before the routine intake integration. Local tests cover
primary capacity, provider fallback, authorization, duplicate reconciliation,
expired dates, conflicting requests, provider queries and SQLite admission.
Production patient overflow remains disabled until explicit doctor authorization
with another fresh check. No actual patient requests are created during testing.

Full transactional all-feature failover requires a compatible standby with
single-writer coordination and tested recovery. Google Drive is file storage
and D1 is SQLite; they do not replace PostgreSQL transactions.

## Doctor secondary-storage technical maintenance

The Doctor dashboard provides separate preview and explicit confirmation for D1 and the verified clinic-only Drive folder. A 15-minute preview is cryptographically bound to the exact bounded selection and account/database binding. D1 is limited to expired admission counters and authenticated synthetic recovery artifacts older than 24 hours. Drive is limited to app-marked, owned, exact authenticated recovery dummy files older than 24 hours, including eligible files in Trash. A confirmed Drive dummy deletion is permanent; no whole-folder or whole-Trash deletion is available. Pending/imported requests, patient records, backups, payments, personal files, unverified objects and all other documents are excluded. The API requires doctor authorization, origin checks, a durable pre-deletion audit entry and a fresh preview. If capacity prevents audit, or the selection/provider changes, cleanup must stop and be re-previewed. Provider allocated storage need not decrease immediately. This is technical housekeeping, not clinical archival or full failover; the existing clinical archive workflow remains separate.
