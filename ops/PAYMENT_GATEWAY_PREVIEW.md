# Payment gateway preview — phase 1
This branch adds doctor-only merchant onboarding links and a Safepay sandbox checkout connection test. It does not alter live payments, existing appointment verification, queue ordering, or production database schema. No sandbox credentials are persisted. No real payments are accepted by the new code.

Run: node --test scripts/clinic-safepay-sandbox-test.mjs

Provider references:
- JazzCash: https://www.jazzcash.com.pk/accept-payments/payment-gateway and https://sandbox.jazzcash.com.pk/SandboxDocumentation/
- Easypaisa: https://merchantportal.easypaisa.com.pk/ and https://merchantportal.easypaisa.com.pk/developer/
- Safepay: https://getsafepay.com.pk/signup and https://apidocs.getsafepay.com/

Remaining release gates:
1. Doctor opens merchant accounts and completes KYC/settlement verification with each provider. Do not collect identity documents or wallet PINs on clinic site.
2. Obtain provider-issued sandbox merchant credentials and verify test checkout and transaction inquiry. Confirm current approved payment methods and API contract, especially for Easypaisa.
3. Implement provider-specific encrypted credential storage, doctor-only reauthentication and safe key rotation, fixed allowlisted endpoints, checkout sessions tied to immutable appointment IDs and PKR 2,000, and verified callbacks/reconciliation. Never trust browser redirects. Match provider transaction ID, merchant, currency, amount, and final settlement/payment state; prevent duplicate processing; handle cancellation/expiry/retries and refunds separately.
4. Keep paid state distinct from appointment scheduling; preserve existing queue constraints. Use separate test DB and sandbox account. Exercise unauthorized access, replay, forged callback, partial payments, timeouts, duplicate submission and key rotation.
5. Production activation requires verified provider approval and successful production connection checks; never automatically approve rejected KYC. Preserve manual fallback and rollback. Run CI, preview end-to-end, and verify backups before promotion.

## Scope and activation
Only JazzCash and Easypaisa are exposed in doctor setup. Existing clinic intake gates remain unchanged; merchant readiness must gate the future automatic payment checkout separately. Persist verified production configuration server-side, bind verification to the current credential revision, and invalidate readiness on rejected or rotated credentials. Do not require a new deployment for normal credential onboarding or rotation after the complete production adapter has been deployed. Sandbox setup never enables live checkout. Current preview has no provider-verified activation implementation and must not be represented as complete.

## Current release boundary
The preview has a sandbox JazzCash checkout and read-only inquiry, encrypted sandbox configuration, synthetic activation and PostgreSQL revision tests. The activation orchestration is not connected to real live provider adapters or production checkout. Tests use simulated provider evidence, not confirmation from either live provider.

Public references checked: JazzCash v4.2 https://sandbox.jazzcash.com.pk/SandboxDocumentation/v4.2/ApiReferences.html and Easypaisa https://merchantportal.easypaisa.com.pk/developer/. The public material does not establish an approved live merchant-capability verification contract for this deployment. Obtain the provider-issued current integration specification (production endpoints, authentication/signatures, enabled payment products, response semantics and callback requirements) before wiring live verification. Do not request merchant secrets in chat or use an invented endpoint. The doctor must enter credentials in the authenticated dashboard after the production adapters are deployed; credentials alone are not proof of provider approval.

Acceptance: one authorized deployment of completed adapters; subsequent doctor credential setup or rotation must require no deployment. Verify each provider independently, suspend new checkout on failed verification without interrupting booking or clinical access, and continue reconciling existing pending payments safely. Never equate passing mocked tests with a real payment.

## Notification delivery preparation
The preview settlement can queue one doctor and one admin payment notification atomically. The outbox dispatcher claims each message once, records acceptance separately from delivery, and marks ambiguous or abandoned sends unconfirmed rather than resending blindly. The WhatsApp Cloud API transport is disabled outside production and requires the existing enabled flag, approved template, token, and distinct staff phone settings. CI uses synthetic recipients and a mocked transport only. No production scheduler, delivery webhook, or live automatic checkout is wired yet. Do not enable real sends from preview.

## Scheduled notification endpoint
The server endpoint `/api/cron/payment-notifications` checks a strong CRON_SECRET bearer token, requires production plus explicit CLINIC_PAYMENT_NOTIFICATION_CRON_ENABLED=1, and processes at most four queued messages per invocation. It is not registered as a Vercel cron yet: confirm plan limits and notification cadence, configure secrets and approved WhatsApp templates, and only enable after real payment integration is verified. Production must not receive synthetic preview notification rows. The endpoint is intended as a bounded catch-up mechanism; immediate settlement-triggered dispatch and delivery receipts are separate release gates.

## Easypaisa adapter preparation
A legacy v4 staging mobile-account purchase and transaction inquiry adapter has been added using archived guide v4.1.2 (sections 4.3–4.4). Only the fixed staging origin is used, no production credentials or real requests are authorized, and mocked responses never mark an appointment paid. The official developer portal was not accessible during review. Confirm the current contract and staging credentials with the provider before enabling any dashboard invocation. Real checkout and activation remain blocked by provider-specific verification.

## Production credential setup preparation
An additive live credential schema and doctor-only configuration endpoint/form are staged. They are disabled by default and must not be enabled until the merchant adapter contracts are verified. Use a dedicated 32-byte encryption key (CLINIC_PAYMENT_ENCRYPTION_KEY, hex), persistent production PostgreSQL with the additive migration and minimum grants, and CLINIC_LIVE_GATEWAY_SETUP_ENABLED=1 only at authorized release. Keys are write-only in the dashboard, encrypted with revision-bound authentication, and historical revisions are retained for eventual reconciliation. No provider adapter is connected to this endpoint yet; saved keys remain pending verification, and disabling is independent of the other gateway. Do not collect live credentials in preview. Production migration has not been run.

## Live credential verification wiring
Saving credentials now calls the trusted server-side verification orchestrator automatically, with a revision-bound database update; a doctor may also retry verification from the dashboard. The production adapter registry is intentionally empty pending the provider-issued production contracts. Therefore it reports integration_unavailable and persists pending_verification, not active. No public checkout is enabled by this work. Synthetic verifier tests run only against the disposable CI database. The official JazzCash guide states that production endpoints are communicated after business approval; current Easypaisa live merchant-capability API documentation is not available publicly. A non-secret approved integration specification is required before implementing the actual live adapters.

## Live order persistence preparation
A separate production order ledger and additive schema now reserve one order per appointment, bind it to a verified current credential revision, record trusted settlement and queue doctor/admin notices atomically, and retain late payments for staff reconciliation without reopening cancelled appointments. The one-order restriction deliberately prevents blind payment retries. The future checkout adapter must provide a documented failure/expiry/refund and reconciliation flow before releasing it. The ledger is not connected to public checkout, and its migration is not applied to the hosted database. Tests use only synthetic records in isolated CI.

## Doctor-only payment control
Both live and sandbox gateway administration require a doctor session; production configuration changes require the current doctor password. Legacy manual payment verification has also been moved from admin to doctor, including the private transaction reference. Admin retains appointment scheduling, payment status visibility and notifications, but cannot confirm payments, view transaction references, or manage merchant settings. Public patient checkout/submission remains available subject to the existing booking/payment authorization gates. Tests cover anonymous and admin API rejection, including attempted role spoofing. This is application-level access control, not a guarantee against all breaches or privileged infrastructure access. Production remains unchanged pending release.

## Staff payment visibility
Both staff roles have a read-only in-app notification feed restricted to the current recipient, with WhatsApp acceptance explicitly distinguished from confirmed delivery. Doctor alone can read late-payment reconciliation records. The review list is independent of gateway enablement and never performs automatic refunds or changes appointment status. It is capped at 100 latest exceptions pending a fuller reconciliation workflow. No live payment provider adapter, scheduler configuration, or production migration has been activated.

## Release scope: JazzCash first
The initial live setup is restricted to JazzCash; Easypaisa live save/verification is rejected by the server and disabled in the form. Existing manual payment functionality is not removed. Easypaisa can be revisited after its current provider contract is available. JazzCash still needs approved production endpoints and final status/capability verification semantics before real checkout is released. Public sandbox documentation does not authorize live processing.

## Updated scope: both providers after deployment
The doctor may enter or rotate provider-issued credentials for either JazzCash or Easypaisa once live setup has been authorized. Both are independently fail-closed until their real production verification and checkout adapters are implemented and validated. Routine credential onboarding must not require redeployment after those adapters are installed. This change restores both credential options; it does not implement missing provider adapters or activate live checkout.

## Partial integration dashboard release safety
The doctor-only setup-status endpoint distinguishes the local, preview, and production environments. Sandbox forms are shown only on preview with available sandbox storage; live credentials are shown only when production setup is explicitly enabled. The dashboard discloses actual adapter availability rather than claiming that saving keys activates payments. Existing manual transfers are doctor-verified. This is the available partial integration, not a production-ready automatic payment checkout.
