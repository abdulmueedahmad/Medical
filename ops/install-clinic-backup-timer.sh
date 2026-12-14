#!/usr/bin/env bash
# Install six-hourly encrypted backups on a trusted clinic-controlled Linux host.
# Run as the dedicated non-root backup user; never on Vercel or a hosted CI runner.
set -euo pipefail
umask 077
[[ "$(id -u)" != 0 ]] || { echo "Run as the dedicated non-root backup user." >&2; exit 1; }
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
envfile="${HOME}/.config/clinic-backup/backup.env"
unitdir="${HOME}/.config/systemd/user"
node="$(command -v node)"
for tool in pg_dump age systemctl; do command -v "$tool" >/dev/null || { echo "Missing $tool" >&2; exit 1; }; done
# Reject unusual paths rather than emitting ambiguous systemd directives.
for path in "$root" "$envfile" "$unitdir" "$node"; do
  [[ "$path" =~ ^/[a-zA-Z0-9_./-]+$ ]] || { echo "Use absolute paths without whitespace or special characters." >&2; exit 1; }
done
[[ -f "$root/scripts/clinic-postgres-backup.mjs" && -f "$root/scripts/clinic-backup-health.mjs" ]] || exit 1
mkdir -p "$(dirname "$envfile")" "$unitdir"
chmod 700 "$(dirname "$envfile")"
if [[ ! -f "$envfile" ]]; then
  cat > "$envfile" <<'ENV'
# Edit on this host only. Do not commit, transmit, or paste credentials into chat.
# Use dedicated read-only backup credentials and a direct PostgreSQL endpoint.
CLINIC_BACKUP_DATABASE_URL=
CLINIC_BACKUP_RECIPIENT=
# Set to an absolute directory on clinic-controlled encrypted storage.
CLINIC_BACKUP_DIR=
# Optional: CLINIC_BACKUP_CA_FILE=/path/to/trusted-ca.pem
ENV
  chmod 600 "$envfile"
  echo "Created private configuration template. Fill it locally, then run this installer again."
  exit 0
fi
[[ ! -L "$envfile" && -O "$envfile" && "$(stat -c %a "$envfile")" = 600 ]] || { echo "Configuration must be an owned, non-symlink file with mode 600." >&2; exit 1; }
# Parse only names/presence, never source the file as shell code or print values.
for key in CLINIC_BACKUP_DATABASE_URL CLINIC_BACKUP_RECIPIENT CLINIC_BACKUP_DIR; do
  grep -Eq "^${key}=[^[:space:]]" "$envfile" || { echo "Missing $key" >&2; exit 1; }
done
cat > "$unitdir/clinic-backup.service" <<UNIT
[Unit]
Description=Clinic encrypted PostgreSQL backup
Wants=network-online.target
After=network-online.target
[Service]
Type=oneshot
WorkingDirectory=$root
EnvironmentFile=$envfile
ExecStart=$node $root/scripts/clinic-postgres-backup.mjs
ExecStartPost=$node $root/scripts/clinic-backup-health.mjs
UMask=0077
NoNewPrivileges=yes
PrivateTmp=yes
TimeoutStartSec=2h
UNIT
cat > "$unitdir/clinic-backup.timer" <<'UNIT'
[Unit]
Description=Six-hourly clinic encrypted backup (Pakistan time)
[Timer]
OnCalendar=*-*-* 00,06,12,18:00:00 Asia/Karachi
Persistent=true
RandomizedDelaySec=0
Unit=clinic-backup.service
[Install]
WantedBy=timers.target
UNIT
systemctl --user daemon-reload
systemctl --user enable --now clinic-backup.timer
echo "Six-hourly timer installed. Check: systemctl --user list-timers clinic-backup.timer"
echo "Run one authorized backup: systemctl --user start clinic-backup.service"
echo "Check results: journalctl --user -u clinic-backup.service -n 30"
echo "An administrator must enable lingering for the dedicated account if backups must run while logged out."
echo "Arrange monitored alerts, an independent encrypted copy and regular isolated restore drills."
echo "No automatic deletion is performed. Preserve at least five years and monitor capacity."
