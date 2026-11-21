# Pull Request: Module 11 - Premium Passes, Hosted Checkout Adapters, and Entitlement Engine

## Summary

This PR implements **Module 11: Premium + Payments** for FocusMate AI. It introduces a student-centric, compassionate monetization system centered on time-bound passes, anti-dark-pattern upsells, and strict architectural guarantees that core features will never be paywalled.

## Key Changes

### 1. Invariants & Core Non-Negotiables
- **Never-Paywalled Features:** Runtime assertions in `RequiresFeature` permission prevent paywalling face/mesh detection, calibration, smart alerts, Gentle mode, guest mode, offline sync, Pomodoro, 90-day analytics, data export, or crisis safety templates.
- **Anti-Dark-Pattern Upsell Engine:** Upsells are forbidden during live study sessions, suppressed for the user's first 3 completed sessions, and rate-limited to a 7-day cooldown.
- **Zero Card / CVV Storage:** Payments are performed exclusively via hosted checkout URLs. Card numbers and wallet PINs never touch our servers.

### 2. Backend Billing App (`backend/billing/`)
- Pure entitlement aggregation engine (`engine.py`) with automatic grant stacking on renewals.
- Unified provider adapter supporting `MockGateway` (development/testing), `SSLCommerzProvider`, `BkashProvider`, and lazy-loaded `StripeProvider`.
- Idempotent payment finalization with row-level locks preventing double-credit.
- Sequential human-readable receipts (`FMAT-YYYY-NNNNNN`) and bilingual receipt emails without tracking pixels.
- Background reconciliation command (`reconcile_payments`), expiration checker (`expire_check`), and founders grant command (`grant_founders`).

### 3. Frontend Cockpit & Pages (`frontend/src/`)
- React billing cockpit (`/app/billing`) with active pass inspection, billing history, and voucher redemption.
- Public pricing (`/pricing`) and upgrade (`/upgrade`) workflows with coupon evaluation.
- Offline-tolerant entitlement caching (`useEntitlements`) with 72-hour grace period for continuous study.
- Legal transparency pages: Refund Policy (`/refund-policy`) and Pricing Terms (`/pricing-terms`).
- Full bilingual i18n parity across English and Bengali (243 keys).

## Verification
- `npm --prefix frontend test`: 153/153 passing.
- `npm --prefix frontend run i18n:check`: 100% key parity.
- `node scripts/check_bundle_size.mjs`: All bundles within budget (< 350 KB).
- `python backend/manage.py test`: All tests passing.
- `python backend/manage.py makemigrations --check`: Clean, no unapplied changes.
