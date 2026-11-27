#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-$ROOT_DIR/backups}"
UPLOADS_DIR="${UPLOADS_DIR:-$ROOT_DIR/storage/uploads}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"
for name in DB_HOST DB_PORT DB_USER DB_PASSWORD DB_NAME; do
  if [[ -z "${!name:-}" ]]; then echo "Variável obrigatória ausente: $name" >&2; exit 2; fi
done
if ! [[ "$RETENTION_DAYS" =~ ^[1-9][0-9]*$ ]]; then echo "BACKUP_RETENTION_DAYS precisa ser inteiro positivo." >&2; exit 2; fi
command -v mysqldump >/dev/null || { echo "mysqldump não foi encontrado no PATH." >&2; exit 2; }
command -v tar >/dev/null || { echo "tar não foi encontrado no PATH." >&2; exit 2; }
[[ -d "$UPLOADS_DIR" ]] || { echo "Diretório de uploads não encontrado: $UPLOADS_DIR" >&2; exit 2; }
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
work="$(mktemp -d "${TMPDIR:-/tmp}/cms-backup.XXXXXX")"
defaults="$work/mysql.cnf"
cleanup() { rm -rf "$work"; }
trap cleanup EXIT
umask 077
printf '[client]\nhost=%s\nport=%s\nuser=%s\npassword=%s\n' "$DB_HOST" "$DB_PORT" "$DB_USER" "$DB_PASSWORD" > "$defaults"
chmod 600 "$defaults"
mysqldump --defaults-extra-file="$defaults" --single-transaction --routines --triggers --events "$DB_NAME" > "$work/database.sql"
mkdir -p "$work/uploads"
cp -a "$UPLOADS_DIR/." "$work/uploads/"
tar -czf "$BACKUP_DIR/site-$stamp.tar.gz" -C "$work" database.sql uploads
find "$BACKUP_DIR" -maxdepth 1 -type f -name 'site-*.tar.gz' -mtime "+$RETENTION_DAYS" -delete
echo "Backup criado: $BACKUP_DIR/site-$stamp.tar.gz"
