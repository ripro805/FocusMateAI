# FocusMate AI — Demo Data Seeding Guide

This guide explains how to populate and manage realistic multi-user demo data for local development and product demonstrations.

## Demo Accounts (Development Only)

All demo accounts share the `@demo.focusmate.local` email domain and the development password `DemoFocus!2026`.

| Name | Email | Productivity Pattern | Highlights |
| :--- | :--- | :--- | :--- |
| **Alex Morgan** | `alex.morgan@demo.focusmate.local` | Highly Productive (`83–94%` focus) | Consistent 45-day routine, long sessions, high XP/badges, secondary *Exam Sprint* profile |
| **Sarah Johnson** | `sarah.johnson@demo.focusmate.local` | Average Productivity (`68–81%` focus) | Steady weekday study habit, moderate breaks, secondary *Language Lab* profile |
| **Daniel Smith** | `daniel.smith@demo.focusmate.local` | Easily Distracted (`45–62%` focus) | Higher phone & off-task web distractions, shorter sessions, overdue tasks |
| **Emma Wilson** | `emma.wilson@demo.focusmate.local` | Night Owl (`77–89%` focus) | Peak concentration between `21:00` and `01:00`, Warm Sepia theme |
| **Ryan Cooper** | `ryan.cooper@demo.focusmate.local` | Gradually Improving (`52% → 85%`) | Clear upward focus & duration trajectory over 45 days |

## Management Commands

Run from the repository root (`d:\KnowledgeVault\Project\FocusMateAI`):

### Seed Demo Data (Idempotent)

```powershell
python backend/manage.py seed_demo_data
```

Options:
- `--days 45`: Number of historical days to generate per user (default `45`, valid `14–90`).
- `--reset`: Removes existing `@demo.focusmate.local` users before re-seeding.

Re-running `seed_demo_data` without `--reset` is idempotent: it uses deterministic UUIDs (`uuid5`) so existing demo users, tasks, sessions, and schedule blocks are updated cleanly without creating duplicates.

### Clear Demo Data

```powershell
python backend/manage.py clear_demo_data
```

This deletes **only** users whose email ends with `@demo.focusmate.local` (and their cascaded sessions, tasks, schedules, profiles, gamification stats, and coach reports). Real user accounts are never touched.

## Dev-Only UI Login Helper

When running the frontend in Vite development mode (`import.meta.env.DEV === true`), `AuthModal` displays a **Demo Accounts (Dev Only)** quick-sign-in panel on the Sign In tab. Clicking any persona fills the credentials and authenticates through the standard `/api/auth/login/` endpoint. In production builds (`npm run build`), this panel is stripped out.

## Production Safety Controls

1. Both `seed_demo_data` and `clear_demo_data` check `settings.DEBUG` and abort with `CommandError` if `DEBUG=False`.
2. Demo accounts are strictly isolated by the `@demo.focusmate.local` domain and never share records across users.
3. The frontend quick-login list is guarded by `import.meta.env.DEV` so no demo credentials appear in production bundles.
