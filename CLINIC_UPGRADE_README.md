# Dr. Sharif's ENT Clinic — original project upgrade

This is the uploaded Medical-main Next.js project, not a replacement site. The original public asset files, page structure, clinic contact information, service and price text remain. New staff workspace, backend APIs, booking/review integrations and floating chatbot are added. Original six sample reviews are archived in `original-sample-reviews.ts`, not presented as genuine patient testimonials. Existing general inquiry/WhatsApp contact links remain; booking-specific links lead to the original form. A submitted booking gets a database reference and optional WhatsApp link. WhatsApp delivery is manual, not an automated messaging service.

## Local setup (Node.js 22.13+; npm)

1. Extract ZIP, open terminal in `Medical-main`.
2. `npm ci` (internet required to install original dependencies; use the original lockfile).
3. `npm run clinic:setup` — save the two generated staff passwords. Creates `.env.local` containing hashes and an encryption key. Never share this file.
4. `npm run dev` — open http://localhost:3000. Uses local SQLite automatically (data/clinic.sqlite); keep the data directory across restarts.
5. `npm run clinic:test` runs API/storage tests with a temporary database; no real patient data is used. `npm run clinic:backup` makes an online SQLite backup. Restore in a separate environment and test; keep encryption key separately. Do not delete or regenerate encryption key while records exist.

Routes: `/patient/book-appointment`, `/patient/contact-us`, `/patient/reviews`, `/staff`, `/admin`, `/doctor`.

## Demo workflow

- Submit original booking form or choose Appointment Booking in Contact Us and consent. Copy request ID. An admin sees Pending in the dashboard (polls every 30 seconds); assign a future date/time (PKT). Queue numbers are permanent, globally increasing and ordered by successful database acceptance. Admin can approve only the earliest pending request and cannot schedule a later queue number ahead of an earlier approved one. Duplicate exact start slots are rejected. One booking per normalized phone number per Pakistan calendar day, and no second active (pending/approved) booking even on a later day; a completed/rejected/cancelled request frees the active lock but not the same-day lock. This identifies a phone number, not a verified person; shared numbers require clinic assistance, and users can evade it with a different number until identity/OTP verification is added. Admin opens WhatsApp confirmation link manually.
- Doctor signs in separately, sees appointment status, creates a patient profile after verifying identity, links appointment to profile, records visit date, diagnosis, treatment, medicines, operation type/date and follow-up. Search the patient directory for earlier visits. Only doctor can read/write clinical history or see booking symptoms. Admin cannot access doctor APIs even by direct URL. Public visitors cannot read appointment lists or history.
- Public reviews save immediately with explicit publication consent; name, rating, service, review text and date are public. Contact fields encrypted and omitted from public API; doctor can hide abusive/private reviews. Unverified reviews are not represented as verified. Do not publish sensitive medical details; no automated privacy screening can catch all such details.
- Chatbot FAQ mode works locally without AI key. Configure `OPENAI_API_KEY` and optional `OPENAI_MODEL` on the server to enable generative answers with explicit user consent. No clinical database/tools are exposed to the model. Educational only, no diagnosis/prescription. Avoid sending personal information; provider processing is subject to provider policy.

## Hosting / five-year storage

Local SQLite is persistent, not suitable for Vercel's ephemeral filesystem. For Vercel use a persistent MongoDB deployment and configure MONGODB_URI, MONGODB_DB, CLINIC_ADMIN_PASSWORD_HASH, CLINIC_DOCTOR_PASSWORD_HASH, CLINIC_ENCRYPTION_KEY and CLINIC_ORIGIN (exact HTTPS origin, update per preview). Hosted requests fail closed without MongoDB. Use a MongoDB Atlas replica set or other transaction-capable MongoDB deployment. The queue uses transactions and unique indexes; legacy appointments without queue numbers require an explicit migration before use. Use a new dedicated database and least-privilege credentials; do not overwrite original data. Original exposed MongoDB password from earlier files must be rotated. A separate preview deployment is recommended before production. Do not use real data in public previews. Five-year retention is supported by no automatic deletion of patient/visit/appointment/review rows, indexed storage, and backups; disk/Atlas plan capacity and retention policy must be set by clinic. API responses are paginated in 250-item batches; the current UI loads batches automatically, so add server-side search and virtualized rendering for very large datasets. No automatic historical data migration is performed. Existing database content must be imported only after authorization and schema review.

## Security / limitations

Server-side role checks, separate password hashes (scrypt), opaque hashed sessions with expiry, SameSite/HttpOnly cookies, Secure on HTTPS, origin checks, input validation, rate limits, AES-256-GCM encryption of clinical notes/patient details/review contacts, transactional FIFO queue, normalized-phone duplicate protection, exact slot protection and audit events. Appointment scheduling fields (including name/phone/email/service) are intentionally available to admin; database-level encryption and secure backup storage must protect them. One shared account per role for this demo; production should use individual accounts, MFA, stronger distributed abuse controls, audited retention and disaster recovery, least privilege, monitoring, formal privacy/security review and comprehensive authorization tests. Admin notification is dashboard-based, no external SMS/email automation. Appointment duration overlap is not enforced, only exact start-time collisions. Actual AI, MongoDB cloud, WhatsApp sending and full Next.js browser build not tested in this VM. Original dependencies are preserved; audit/update framework and dependencies before deploying real patient data. Local SQL tests use Node 22 built-in experimental SQLite. Do not expose the demo publicly with real data until security audit and deployment validation.

## Responsive and visual refresh

The existing original blue/green Tailwind colors are refined into deep medical navy (#123D59), teal (#08736D), pale blue (#EDF6FA), and white (#FFFFFF). Original logos, images, maps, contacts, services and prices are retained. The home hero now expands naturally on narrow displays; header switches to mobile navigation below 1280px; mobile menu scrolls on short viewports; small-screen forms use 16px input text; chatbot respects dynamic viewport height and safe-area insets. Existing layout is preserved except for necessary responsive adjustments.

Recommended manual device checks after npm ci/build: iPhone Safari at 320/375/390/430px, Android Chrome at 360/412px, tablet portrait/landscape at 768/1024px, and desktop at 1280/1440/1920px. Test full navigation, images, maps, forms, reviews, staff queue, chatbot, virtual keyboard, orientation and zoom. These are intended test sizes, not completed browser tests. This environment did not have complete Next.js dependencies; full build, browser rendering, real devices and live MongoDB/AI are not verified.

## Current release gate — 2026-12-05 (PKT)

This section supersedes historical test and hosting statements above where they conflict. The `clinic-upgrade` branch is a review branch; production deployment/merge and payment-gateway integration are explicitly excluded until separately authorized (payment gateway excluded from this project).

### Verified evidence (synthetic data only)

- [Isolated regression](https://github.com/abdulmueedahmad/Medical/actions/runs/47434832690): browser-offline, synthetic API/crypto regression, and disposable TLS PostgreSQL transaction jobs succeeded. This is not a real-device Safari or production-data test.
- [Backup restoration rehearsal](https://github.com/abdulmueedahmad/Medical/actions/runs/47434338273): encrypted backup, freshness check, restore and synthetic-record verification succeeded in an isolated database.
- [Dependency candidate](https://github.com/abdulmueedahmad/Medical/actions/runs/47434468463) and [artifact application](https://github.com/abdulmueedahmad/Medical/actions/runs/47434931954) succeeded. Candidate package/config files were applied at commit `7667b37fe9e4eb45a31c15ba3f48f6f47377bdfd`. Older audit failures do not establish the post-upgrade audit result. Require a fresh exact-head lockfile install, production dependency audit, build and regression run.
- [Previous preview](https://vercel.com/mahar-mueeds-projects/medical/8ACfJ3XcbAu2pegyADbZwyRGCnKm) was READY. [Latest dependency preview](https://vercel.com/mahar-mueeds-projects/medical/DQgBgi8Rtq7oFcf99B71sgG4kuCa) is BLOCKED with a Vercel account-configuration/collaboration error. Do not bypass the protection or promote an older build.

### Before production approval

- [ ] Confirm intended persistent PostgreSQL/Neon target, dedicated database credentials, TLS, and separate staging/production environments. Do not point staging at existing clinical records.
- [ ] Verify existing encryption key continuity before any migration or production configuration. Generate setup hashes/key with `npm run clinic:bootstrap:production` only for a new empty database; never rotate/replace an existing key without a tested key migration. Keep secrets out of Git, logs and chat.
- [ ] Configure clinic-owned encrypted backup storage, a daily scheduler, monitored failures, five-year retention and protected separate key recovery. Rehearse restore to an isolated database; do not overwrite production. `npm run clinic:backup:health` checks file metadata/freshness, not successful recovery.
- [ ] Inventory legacy schema and counts using read-only metadata; review field mapping and duplicate handling, then test migration against authorized isolated data before any live import. Do not delete or overwrite legacy data.
- [ ] Validate email recovery/OTP with clinic-owned sender credentials and consented test recipients; verify expiry, replay resistance and failure handling. WhatsApp links are manual unless an authorized messaging provider is configured.
- [ ] Verify current dependency head, browser/device checks and access controls; get owner review before any production deployment. No payment gateway work is required.

## Payment and release update — routine checkup

The owner requested optional **JazzCash and Easypaisa** payments at a fixed PKR 2,000 for routine in-person checkups. This supersedes the earlier payment-exclusion instruction. No automatic gateway, merchant API, QR code, or automatic refunds are implemented. Production-only account configuration is stored in Vercel; never put account settings in Git. Preview uses simulated accounts and cannot instruct a real transfer.

The patient creates a booking before transferring; the payment reference is submitted using a booking-bound token, encrypted at rest, and checked for duplicate references within the selected provider. An authenticated admin must verify the exact transfer against the receiving wallet before either staff role can approve the paid appointment. Keep the original receipt; a lost submission page, incorrect payment, or cancellation requires contacting the clinic. Existing FIFO queue rules still apply. Admin should resolve stalled unpaid requests promptly; no automatic expiry/refund is configured.

Verified on the dual-provider commit: [security audit](https://github.com/abdulmueedahmad/Medical/actions/runs/47437943578), [regression](https://github.com/abdulmueedahmad/Medical/actions/runs/47437943624), and [preview build](https://vercel.com/mahar-mueeds-projects/medical/49mjkZ9oUq58UmrJDntBU5bZTy19). New changes require fresh CI results.

### Owner-controlled release gates

- Production PostgreSQL and preview PostgreSQL are separate. The production clinic-items and staff-credentials tables were empty at the last read-only inspection. Do not assume legacy MongoDB is empty: Atlas access is blocked, so no migration has been performed.
- On a clinic-controlled device generate the production encryption key and one-time staff setup hashes with `npm run clinic:bootstrap:production` only after confirming the new database remains empty. Store key backup offline and transfer secrets directly into Vercel sensitive production variables. Do not send setup codes or encryption keys in chat or commit them.
- Configure `CLINIC_SMTP_HOST`, `CLINIC_SMTP_USER`, `CLINIC_SMTP_PASSWORD`, `CLINIC_EMAIL_FROM`, optional `CLINIC_SMTP_PORT` (465 or 587). Test first-time setup and recovery with consenting staff in a separate test environment. Live payment is disabled until a production admin credential exists.
- Verify receiving wallet ownership and account details, obtain owner consent for accepting payments, agree on cancellations/refunds and reconciliation, and perform a supervised real transfer only with separately authorized funds. Do not send money from CI or preview.
- Activate the encrypted backup timer on a clinic-owned host using `bash ops/install-clinic-backup-timer.sh`. Verify independent storage, key recovery, alert monitoring and five-year retention. A successful synthetic restore is not a live backup.
- If offline production records are required, review and apply the additive release schema and app-role grants after backup; keep offline access disabled otherwise. Do not run synthetic schema on production.
- Obtain owner approval of the final preview and production deployment. Never promote a preview built against the preview database configuration.

### Live intake release safeguard
Production starts closed to new patient bookings, reviews, clinical records and offline enrollment/sync. It opens only with valid production encryption, database/origin, secure SMTP settings, both staff accounts and verified recovery emails, and `CLINIC_LIVE_INTAKE_ENABLED=1`. The owner must set this flag only after a real encrypted backup and restore rehearsal, payment-account ownership confirmation, and final release approval. The flag is an owner attestation, not an automated backup-health check. Existing payment submission/reconciliation remains accessible so already-paid patients can be supported if intake is closed. Preview simulations remain available. This does not provision missing secrets or migrate legacy data.

### Production handover record — 5 December 2026
The empty production database now has the offline device registry and the unique payment-reference index. The application role's required offline table privileges were verified. A baseline Neon recovery snapshot exists; this is not a five-year backup or an independent encrypted backup. The release schema now records the same payment uniqueness constraint so future isolated installations retain it.

Keep the website's live-intake lock closed until the clinic owner has generated and backed up the production encryption key on a trusted device, configured an authorized SMTP sender, completed both staff accounts with verified recovery emails, and activated/tested the independent encrypted backup schedule. Do not reuse preview credentials or store secrets in Git or chat. Do not disconnect GitHub from Vercel: that is the website's deployment integration, not ChatGPT access.

After verified live activation, revoke ChatGPT's account connections separately in ChatGPT settings (GitHub, Vercel, MongoDB Atlas and Neon), review/revoke only ChatGPT-related authorizations at each provider, and keep the clinic app credentials, repository, production database, domain and backups intact. The owner retains the repository and hosting accounts. ChatGPT disconnection does not erase chat history; use the account's privacy/memory and chat/file deletion controls separately.

### Database management
Admin-only measured PostgreSQL storage and aggregate counts. Configure CLINIC_DATABASE_CAPACITY_BYTES to the verified provider quota to display 80/90/95% warnings. Database size can differ from provider metering. No clinical content, scheduled notifications or automatic deletion. Preserve five years or longer where applicable; encrypted independent backups and verified restore are prerequisites for archival removal.

### Review moderation
Admin and doctor can both remove abusive language, harassment, spam or privacy violations from the public website. Removal is a reversible status change rather than permanent deletion. A reason is required, stale state is rejected, and the role, reason and target are recorded in the same transaction. Both roles can restore a wrongly removed review. Review contact information remains private. Legitimate negative reviews must not be removed for their rating or criticism.

### Search optimization and social promotion
Public home, about and clinic-info pages have clinic-specific metadata, canonical URLs, social previews, and a sitemap. Home includes MedicalClinic structured data based on existing clinic details. Verify address, phone, hours and doctor image before promoting. Other routes inherit noindex unless explicitly approved; private routes retain no-store/noindex and authentication. Submit sitemap.xml in clinic-owned Google Search Console after deployment. Facebook and TikTok destination: https://www.drsharifentclinic.com/clinic-info . Suggested campaign goal: website traffic, geographic targeting around Multan, broad adult audience subject to local/platform requirements. Use platform-side impression/click reports; do not upload patient lists or install Meta/TikTok pixels, conversion APIs or retargeting on this healthcare website. No ad account, campaign or spend is created by this code. Confirm platform eligibility for healthcare advertising, budget, and creative approval in the clinic's own ad accounts. Sample copy: "Dr Sharif Shahid ENT Clinic, Multan. View clinic location, opening hours and contact information." No medical outcome or emergency availability claims.

### Secure archive workflow
See ops/CLINIC_ARCHIVE.md. The custodian CLI supports encrypted two-copy archival, verification, transaction-safe removal of eligible old visits and conflict-safe restoration, with audit records. Production use requires separately provisioned clinic-owned keys, database permissions, independent storage and approved backup/restore rehearsal. No real patient data has been archived or deleted.

### International promotion
Facebook, Instagram, YouTube and TikTok (where eligible) use the public clinic-info landing page. Separate campaigns for USA, UK, Saudi Arabia, India (exclude TikTok unless eligibility verified) and Pakistan. Owner approval, healthcare advertising eligibility, local licensing, separate advertising billing and budget required. No patient data sent to ad platforms. No paid campaigns activated.
