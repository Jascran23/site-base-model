#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
for name in DB_HOST DB_PORT DB_USER DB_PASSWORD DB_NAME; do
  if [[ -z "${!name:-}" ]]; then echo "Variável obrigatória ausente: $name" >&2; exit 2; fi
done
if ! [[ "$DB_NAME" =~ ^[A-Za-z0-9_]{1,64}$ ]]; then echo "DB_NAME inválido para o teste." >&2; exit 2; fi
command -v mysql >/dev/null || { echo "mysql client não foi encontrado no PATH." >&2; exit 2; }
command -v mysqldump >/dev/null || { echo "mysqldump não foi encontrado no PATH." >&2; exit 2; }
work="$(mktemp -d "${TMPDIR:-/tmp}/cms-restore-test.XXXXXX")"
restore_db="cms_restore_test_$(date +%s)_$$"
defaults="$work/mysql.cnf"
created=0
cleanup() {
  if (( created )); then mysql --defaults-extra-file="$defaults" -e "DROP DATABASE IF EXISTS `$restore_db`" >/dev/null; fi
  rm -rf "$work"
}
trap cleanup EXIT
umask 077
printf '[client]\nhost=%s\nport=%s\nuser=%s\npassword=%s\n' "$DB_HOST" "$DB_PORT" "$DB_USER" "$DB_PASSWORD" > "$defaults"
chmod 600 "$defaults"
mysql --defaults-extra-file="$defaults" -e "CREATE DATABASE `$restore_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
created=1
mkdir -p "$work/uploads" "$work/backups"
printf 'backup-restore-probe\n' > "$work/expected-probe.txt"
cp "$work/expected-probe.txt" "$work/uploads/probe.txt"
BACKUP_DIR="$work/backups" UPLOADS_DIR="$work/uploads" bash "$ROOT_DIR/scripts/backup.sh"
archive="$(find "$work/backups" -maxdepth 1 -type f -name 'site-*.tar.gz' -print -quit)"
[[ -n "$archive" ]]
tar -xzf "$archive" -C "$work"
mysql --defaults-extra-file="$defaults" "$restore_db" < "$work/database.sql"
source_tables="$(mysql --defaults-extra-file="$defaults" --batch --skip-column-names -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$DB_NAME'")"
restored_tables="$(mysql --defaults-extra-file="$defaults" --batch --skip-column-names -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$restore_db'")"
(( source_tables > 0 && source_tables == restored_tables )) || { echo "A contagem de tabelas restauradas diverge da origem." >&2; exit 1; }
cmp "$work/expected-probe.txt" "$work/uploads/probe.txt"
echo "Backup e restauração em banco vazio passaram ($restored_tables tabelas; uploads incluídos)."
