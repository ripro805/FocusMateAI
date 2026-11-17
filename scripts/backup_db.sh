#!/usr/bin/env bash
# FocusMate AI - Production Database Backup Drill Script
# Backs up PostgreSQL database (or fallback SQLite) to timestamped gzip archive.

set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-backups}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
mkdir -p "$BACKUP_DIR"

if [[ -n "${DATABASE_URL:-}" && "$DATABASE_URL" =~ ^postgres ]]; then
  BACKUP_FILE="${BACKUP_DIR}/focusmate_pg_${TIMESTAMP}.sql.gz"
  echo "[$(date -u)] Initiating PostgreSQL database backup to ${BACKUP_FILE}..."
  pg_dump "$DATABASE_URL" --no-owner --no-acl --clean --if-exists | gzip > "$BACKUP_FILE"
  echo "[$(date -u)] PostgreSQL backup completed successfully: $(ls -lh "$BACKUP_FILE" | awk '{print $5}')"
else
  # SQLite fallback
  SQLITE_PATH="${SQLITE_PATH:-backend/db.sqlite3}"
  if [[ -f "$SQLITE_PATH" ]]; then
    BACKUP_FILE="${BACKUP_DIR}/focusmate_sqlite_${TIMESTAMP}.sqlite3.gz"
    echo "[$(date -u)] Initiating SQLite database backup from ${SQLITE_PATH} to ${BACKUP_FILE}..."
    gzip -c "$SQLITE_PATH" > "$BACKUP_FILE"
    echo "[$(date -u)] SQLite backup completed: $(ls -lh "$BACKUP_FILE" | awk '{print $5}')"
  else
    echo "ERROR: Neither DATABASE_URL nor SQLite file found." >&2
    exit 1
  fi
fi

# Retention policy: prune backups older than 14 days
find "$BACKUP_DIR" -type f -name "focusmate_*.gz" -mtime +14 -delete
echo "[$(date -u)] Retained current backups. Old archives pruned."
