# Owner laptop recovery and independent encrypted backups

This is the free owner-controlled recovery workflow for Dr Sharif ENT Clinic. The laptop is the backup host, not a public web server. Keep patient backups, private keys, passwords and connection strings outside GitHub, even when the repository is private. Do not enable automatic live database replacement or payment restart.

## 1. Prepare the laptop
Use a trusted, patched Linux laptop, or Windows with WSL2 Ubuntu and systemd enabled. Install Git, Node.js 22+, age, and a PostgreSQL client with pg_dump/pg_restore at least as new as the production server. Check versions locally. Enable disk encryption, device screen lock, MFA on GitHub, Vercel, Neon and the domain registrar. Keep account recovery codes offline. Windows WSL must be running for its Linux timer to execute; a sleeping/offline laptop cannot run backups.

Clone the existing private repository with your own GitHub credentials:
```sh
git clone --branch staff-email-invitations https://github.com/abdulmueedahmad/Medical.git
cd Medical
```

## 2. Private backup configuration (one-time local setup)
- Use the Neon console and an authorized database owner to provision a dedicated read-only backup connection with required schema/table/sequence access. Validate that pg_dump can read all required data; a partial dump is not a backup. Use the direct endpoint with verified TLS.
- Generate an age key on your trusted laptop, with a restrictive umask and a secure path outside the repository. Keep its private identity offline or on encrypted removable media, plus a second secured recovery copy. Only the public recipient is used by the scheduled job.
- Separately retain the existing clinical data encryption key versions in your authorized secret vault. Backups cannot decrypt application-level clinical data without these keys. Never rotate or delete keys simply to recover a backup.
- Use an encrypted backup directory outside Git and synchronized public folders. Keep an independent second encrypted copy, preferably disconnected from the laptop between copies.
- Run `bash ops/install-clinic-backup-timer.sh` once to create the private configuration template. Edit `~/.config/clinic-backup/backup.env` locally (mode 600), filling CLINIC_BACKUP_DATABASE_URL, CLINIC_BACKUP_RECIPIENT, CLINIC_BACKUP_DIR and, if required, CLINIC_BACKUP_CA_FILE. Never paste these into chat, source control or issue trackers.
- Run the installer again. Start one actual backup and inspect the result:
```sh
bash ops/install-clinic-backup-timer.sh
systemctl --user start clinic-backup.service
systemctl --user list-timers clinic-backup.timer
journalctl --user -u clinic-backup.service -n 20
```
Backups are scheduled for midnight, 06:00, 12:00 and 18:00 Pakistan time. Keep the laptop connected and running. On Linux an administrator can enable user lingering when required; WSL still must be running. A missed run is not proof of successful backup. The installer does not delete old files. Monitor free storage.

## 3. Verify recovery before trusting the backups
- Ensure the latest .dump.age file is nonempty and the backup job succeeded. File presence alone is not enough.
- On the trusted laptop, create a NEW isolated PostgreSQL database using a separate recovery connection. Keep it private, and ensure it cannot be mistaken for production.
- With the separate age identity available, decrypt the chosen dump directly into pg_restore using a separately configured verified-TLS recovery connection. Use pg_restore --exit-on-error --no-owner --no-privileges; never target the live database. See scripts/clinic-postgres-backup.mjs for the restore pipeline.
- Check schema, appointments, staff roles, queue counters, audit records, payment references and authorized clinical decryption. No actual patient data should be copied into GitHub, CI, chat or logs.
- Record the restore date, backup timestamp, duration and pass/fail only. Test regularly and before migrations. Delete test data only through the approved retention process.
- Preserve both the suspect branch and legitimate later transactions. Reconcile with the payment provider before resuming payment collection.

## 4. If a security incident occurs
Follow ops/CLINIC_DISASTER_RECOVERY.md. On a clean laptop secure your GitHub/Vercel/Neon/merchant access, preserve evidence, pause new online payments (Doctor dashboard emergency stop or provider-side suspension), and identify a known-clean release. Restore only into an isolated database/branch first. Never automatically overwrite production. A Vercel code rollback does not restore the database and may reintroduce vulnerable code or outdated configuration. Review and test the clean version using current safe environment settings before promoting it.

Hourly security monitoring supplements provider firewall alerts; it is not real-time detection and cannot prove that a system is clean. If a confirmed incident triggers the persistent payment stop, keep the marker until recovery has been independently verified and the authorized owner approves reopening. Check provider-approved production integration and transaction reconciliation first. Keep ordinary unpaid bookings available if the application itself is safe.

## 5. Handover and acceptance
Owner retains GitHub, Vercel, Neon, domain and merchant account control. The backup host setup is only complete after a real scheduled backup, a second independent copy and an isolated restoration test. Do not assume that repository code or a successful synthetic CI test means these steps have happened. Free plans can impose limits; do not upgrade without explicit owner approval.
