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
