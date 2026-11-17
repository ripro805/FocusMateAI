# FocusMate AI - Operations & Incident Response Runbook

This runbook outlines standard operating procedures (SOP), on-call incident response playbooks, disaster recovery procedures, and security mitigation guides for FocusMate AI.

---

## 1. System Health & Probes

| Endpoint | Probe Type | Purpose | Expected Status |
| :--- | :--- | :--- | :--- |
| `/api/health/` | Liveness | Verifies Django app process is serving HTTP requests | `200 OK` (`{"status": "ok", "module": 8}`) |
| `/api/ready/` | Readiness | Checks PostgreSQL database read connectivity and Redis cache | `200 OK` (`{"ready": true, "checks": {"database": "ok", "cache": "ok"}}`) |
| `/api/version/` | Deployment Info | Exposes git commit SHA, build time, and environment | `200 OK` |
| `/api/v1/config/` | Remote Config | Serves remote kill-switches, maintenance mode, and announcements | `200 OK` (Cached 5 minutes) |

---

## 2. Incident Response Playbooks

### Playbook A: Severity 1 - Service Outage / Elevated 5xx Rate

**Symptoms:**
- Uptime robot / Render alert reporting `/api/health/` returning 5xx or timing out.
- High error count reported on `/api/v1/client-errors/`.

**Triage Steps:**
1. **Identify Request Failures:**
   Query server logs using structured JSON logging:
   ```bash
   # Filter logs by HTTP status >= 500
   grep '"status": 5' /var/log/focusmate/app.log | jq '{time: .time, request_id: .request_id, path: .path, ip_hash: .ip_hash}'
   ```
2. **Check Database & Cache Connection:**
   Query the readiness probe:
   ```bash
   curl -s http://127.0.0.1:8000/api/ready/ | jq
   ```
   - If `database` is down: Check PostgreSQL container or Render Managed DB status.
   - If `cache` is down: Restart Redis instance.
3. **Emergency Maintenance Mode:**
   If backend is undergoing emergency maintenance or data migration, enable maintenance mode via Django shell:
   ```bash
   python manage.py shell
   >>> from core.models import AppConfig
   >>> config = AppConfig.get_solo()
   >>> config.maintenance_mode = True
   >>> config.announcement = {"title": "Maintenance", "body": "We are upgrading servers. Study sessions save locally in guest mode."}
   >>> config.save()
   ```
   *Frontend will gracefully inform users while continuing local session recording in IndexedDB.*

---

### Playbook B: Severity 2 - High Latency / Connection Pool Saturation

**Symptoms:**
- Latency p95 > 800ms.
- PostgreSQL logs indicate: `FATAL: remaining connection slots are reserved for non-replication superuser connections`.

**Triage Steps:**
1. Check active database connections:
   ```sql
   SELECT count(*), state FROM pg_stat_activity GROUP BY state;
   ```
2. Tune Gunicorn worker count and Django DB connection max age:
   - In `backend/config/settings/prod.py`, `CONN_MAX_AGE` is set to `600`.
   - Ensure Gunicorn workers do not exceed `(2 x CPU_CORES) + 1`.
3. Clear stuck Redis locks or throttles:
   ```bash
   redis-cli -u $REDIS_URL FLUSHDB
   ```

---

### Playbook C: Severity 1 - Credential Leak / Token Compromise

**Action Protocol:**
1. **Immediate Secret Rotation:**
   Rotate `SECRET_KEY` in Render environment variables. This invalidates all outstanding JWT signature validations instantly.
2. **Revoke Active Device Sessions:**
   Run management command or shell:
   ```bash
   python manage.py shell
   >>> from accounts.models import DeviceSession
   >>> from rest_framework_simplejwt.token_blacklist.models import OutstandingToken, BlacklistedToken
   >>> DeviceSession.objects.all().update(is_active=False)
   >>> for ot in OutstandingToken.objects.all():
   ...     BlacklistedToken.objects.get_or_create(token=ot)
   ```
3. **Notify Affected Students:**
   Trigger password reset emails to users whose credentials may have been breached.

---

## 3. Database Backup & Disaster Recovery

### Automated Daily Backups
FocusMate AI database is backed up via `scripts/backup_db.sh`:
```bash
# Manual execution or cron
bash scripts/backup_db.sh /backups/focusmate_$(date +%Y%m%d_%H%M%S).sql.gz
```

### Restore Procedure
To restore from a backup archive:
```bash
bash scripts/restore_db.sh /backups/focusmate_20261117_020000.sql.gz
```

### Monthly Restore Drill
Verify restore integrity without touching the production database:
```bash
python manage.py verify_restore
```
*Creates an isolated scratch database, restores the schema, verifies row counts, and cleans up.*

---

## 4. Key Rotation Schedules

| Key / Secret | Rotation Frequency | Rotation Procedure |
| :--- | :--- | :--- |
| `SECRET_KEY` | Annually / On Compromise | Update env var in Render; restart web workers. |
| Database Password | Semi-annually | Update in Render Postgres dashboard; update `DATABASE_URL`. |
| SMTP API Key | Semi-annually | Generate new key in SendGrid; update `EMAIL_HOST_PASSWORD`. |
| SSL / TLS Certificates | Every 90 Days | Fully automated via Let's Encrypt / Vercel SSL. |
