#!/usr/bin/env bash
# FocusMate AI - Production Database Restore Drill Script
# Restores PostgreSQL or SQLite database from backup archive, verifies integrity.

set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <path-to-backup.gz>" >&2
  exit 1
fi

BACKUP_FILE="$1"
if [[ ! -f "$BACKUP_FILE" ]]; then
  echo "ERROR: Backup archive '$BACKUP_FILE' not found." >&2
  exit 1
fi

echo "[$(date -u)] Starting restore drill from ${BACKUP_FILE}..."

if [[ "$BACKUP_FILE" =~ \.sql\.gz$ ]]; then
  if [[ -z "${DATABASE_URL:-}" ]]; then
    echo "ERROR: DATABASE_URL environment variable must be set to restore PostgreSQL dump." >&2
    exit 1
  fi
  echo "[$(date -u)] Restoring PostgreSQL schema and records..."
  gunzip -c "$BACKUP_FILE" | psql "$DATABASE_URL" -q
elif [[ "$BACKUP_FILE" =~ \.sqlite3\.gz$ ]]; then
  SQLITE_TARGET="${SQLITE_PATH:-backend/db.sqlite3}"
  echo "[$(date -u)] Restoring SQLite database to ${SQLITE_TARGET}..."
  gunzip -c "$BACKUP_FILE" > "$SQLITE_TARGET"
else
  echo "ERROR: Unrecognized backup file format: $BACKUP_FILE" >&2
  exit 1
fi

echo "[$(date -u)] Running any pending database migrations..."
python backend/manage.py migrate --noinput

echo "[$(date -u)] Executing verify_restore command..."
python backend/manage.py verify_restore

echo "[$(date -u)] Database restore drill completed successfully!"
