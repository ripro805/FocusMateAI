# FocusMate AI - Scheduled Tasks & Cron Specification

This document outlines the scheduled management commands, their operational frequency, execution commands, and failure recovery protocols for FocusMate AI production deployments.

---

## 1. Schedule Specification

| Task Name | Cron Expression | Interval | Command | Retention / SLA |
| :--- | :--- | :--- | :--- | :--- |
| **Purge Client Errors** | `0 2 * * *` | Daily at 02:00 UTC | `python manage.py purge_client_errors --days=30` | Deletes deduplicated frontend errors older than 30 days. |
| **Purge Unverified Accounts** | `30 2 * * *` | Daily at 02:30 UTC | `python manage.py purge_unverified_accounts --days=7` | Purges unverified registrations older than 7 days with 0 sessions to keep DB clean from spam. |
| **Purge Detection Feedback** | `0 3 * * 0` | Weekly on Sunday 03:00 UTC | `python manage.py purge_detection_feedback --days=180` | Purges student alert accuracy telemetry older than 180 days. |
| **Parent Weekly Digests** | `0 7 * * 1` | Weekly on Monday 07:00 UTC | `python manage.py send_weekly_parent_digests` | Aggregates previous week's study minutes and sends email summary to verified parents. |
| **Backup Integrity Drill** | `0 4 1 * *` | Monthly on 1st at 04:00 UTC | `python manage.py verify_restore` | Verifies automated database backup dump validity and schema restoration without altering production data. |
| **Beta Report Generation** | `0 6 * * *` | Daily at 06:00 UTC | `python manage.py beta_report --days=7` | Generates summary KPIs (active users, session hours, false alert rate) for ops monitoring. |

---

## 2. Platform Configuration

### Render.com Cron Jobs
In `render.yaml`, cron jobs are defined as standalone workers attached to the production environment:

```yaml
services:
  - type: cron
    name: focusmate-daily-maintenance
    env: python
    schedule: "0 2 * * *"
    buildCommand: "pip install -r backend/requirements.txt"
    startCommand: "cd backend && python manage.py purge_client_errors --days=30 && python manage.py purge_unverified_accounts --days=7"
    envVars:
      - key: DJANGO_ENV
        value: prod
      - fromGroup: focusmate-production-secrets
```

### Traditional Linux Crontab (`/etc/cron.d/focusmate`)
```bash
SHELL=/bin/bash
PATH=/usr/local/bin:/usr/bin:/bin
MAILTO=ops@focusmate.ai
DJANGO_SETTINGS_MODULE=config.settings.prod

# Daily error and unverified accounts cleanup
0 2 * * * focusmate cd /app/backend && /app/venv/bin/python manage.py purge_client_errors --days=30 >> /var/log/focusmate/cron.log 2>&1
30 2 * * * focusmate cd /app/backend && /app/venv/bin/python manage.py purge_unverified_accounts --days=7 >> /var/log/focusmate/cron.log 2>&1

# Weekly detection feedback pruning & parent digests
0 3 * * 0 focusmate cd /app/backend && /app/venv/bin/python manage.py purge_detection_feedback --days=180 >> /var/log/focusmate/cron.log 2>&1
0 7 * * 1 focusmate cd /app/backend && /app/venv/bin/python manage.py send_weekly_parent_digests >> /var/log/focusmate/cron.log 2>&1

# Monthly disaster recovery verification drill
0 4 1 * * focusmate cd /app/backend && /app/venv/bin/python manage.py verify_restore >> /var/log/focusmate/cron.log 2>&1
```

---

## 3. Operational Guarantees & Safeguards

1. **Idempotency:** Every management command is idempotent and can be safely re-run without causing data corruption or duplicate email dispatches.
2. **Batch Processing:** Bulk deletions use database slicing/chunking (`.delete()` in transaction blocks) to prevent table locking under high concurrent student load.
3. **No PII Logging:** Commands emit structured logs without student emails or identifiable tokens.
4. **Alerting on Failure:** In Render/systemd, exit codes > 0 trigger automated notifications to the on-call channel.
