#!/usr/bin/env bash
# Run on a clinic-owned host only, after owner approves the destination and encryption keys.
# Upload a completed age-encrypted pg_dump; read back and compare SHA-256. Never sync/delete.
set -euo pipefail
umask 077
[[ -z "${VERCEL:-}${CI:-}" ]] || { echo 'Use the clinic backup host, not hosted CI.' >&2; exit 1; }
[[ "$(id -u)" != 0 ]] || { echo 'Use the dedicated non-root backup account.' >&2; exit 1; }
[[ "${CLINIC_DRIVE_BACKUP_APPROVED:-}" == 1 ]] || { echo 'Clinic owner must approve the remote first.' >&2; exit 1; }
for tool in rclone sha256sum stat head; do command -v "$tool" >/dev/null || { echo "Missing $tool" >&2; exit 1; }; done
dir="${CLINIC_BACKUP_DIR:?Configure an absolute private backup directory}"
[[ "$dir" == /* && -d "$dir" && ! -L "$dir" && -O "$dir" && "$(stat -c %a "$dir")" == 700 ]] || { echo 'Backup directory must be owned, private, mode 700 and not a symlink.' >&2; exit 1; }
cfg="${HOME}/.config/rclone/rclone.conf"
[[ -f "$cfg" && ! -L "$cfg" && -O "$cfg" && "$(stat -c %a "$cfg")" == 600 ]] || { echo 'Configure the private rclone remote first.' >&2; exit 1; }
shopt -s nullglob
files=("$dir"/clinic-*.dump.age)
[[ ${#files[@]} -gt 0 ]] || { echo 'No completed encrypted backup found.' >&2; exit 1; }
latest=''
for f in "${files[@]}"; do
  [[ -f "$f" && ! -L "$f" && -O "$f" && "$(stat -c %a "$f")" == 600 ]] || continue
  name="${f##*/}"
  [[ "$name" =~ ^clinic-[0-9TZ-]+-[a-f0-9]{12}\.dump\.age$ ]] || continue
  [[ -z "$latest" || "$f" -nt "$latest" ]] && latest="$f"
done
[[ -n "$latest" ]] || { echo 'No eligible private backup file.' >&2; exit 1; }
[[ "$(head -n 1 "$latest")" == 'age-encryption.org/v1' ]] || { echo 'Backup does not have the expected age header.' >&2; exit 1; }
now=$(date +%s); modified=$(stat -c %Y "$latest")
(( now >= modified && now - modified <= 28800 )) || { echo 'Backup is stale; create a fresh encrypted backup.' >&2; exit 1; }
name="${latest##*/}"
remote="clinicbackup:Clinic-Encrypted-Backups/$name"
before=$(sha256sum -- "$latest"); before=${before%% *}
rclone --config "$cfg" copyto --immutable --checksum --retries 3 --log-level ERROR "$latest" "$remote"
remote_hash=$(rclone --config "$cfg" cat --log-level ERROR "$remote" | sha256sum); remote_hash=${remote_hash%% *}
after=$(sha256sum -- "$latest"); after=${after%% *}
[[ "$before" == "$after" && "$before" == "$remote_hash" ]] || { echo 'Backup checksum verification failed.' >&2; exit 1; }
echo 'Encrypted cloud copy verified by SHA-256. Restore rehearsal remains required.'
