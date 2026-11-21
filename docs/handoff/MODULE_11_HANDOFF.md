# Module 11 Handoff Documentation: Premium + Payments

## 1. Deliverables Summary

Module 11 delivers a complete, secure, non-predatory billing system and premium pass framework for FocusMate AI.

### Backend (`backend/billing/` & `backend/core/`):
- **Models:** `Plan`, `PlanConfig`, `EntitlementGrant`, `Payment`, `PaymentEvent`, `ReceiptCounter`, `Receipt`, `Voucher`, `VoucherRedemption`, `Coupon`, `CouponUse`, `ReferralCode`, `Referral`, `Subscription`, `Refund`.
- **Pure Engine (`engine.py`):** Pure entitlement aggregation, grant stacking window calculation, price quoting with half-up rounding, payment state machine.
- **Providers (`providers/`):** Unified `BasePaymentProvider` contract implemented for `MockGateway`, `SSLCommerzProvider`, `BkashProvider`, and `StripeProvider` (lazy loaded).
- **Service Layer (`services.py`):** Atomic payment finalization with row-level locks (`select_for_update`), voucher redemption with double-spend prevention, referral attribution, trial enrollment.
- **Security & Non-Negotiables (`permissions.py`):** `RequiresFeature` with active assertion forbidding paywalling of `NEVER_PAYWALLED_FEATURES`.
- **Bilingual Emails (`emails.py`):** HTML + plain-text receipts with zero tracking pixels.
- **Admin & Tools (`admin.py`, management commands):** Read-only financial records, CSV export for vouchers, reconciliation command, founder grant command.

### Frontend (`frontend/src/`):
- **API & Entitlements:** `api/billing.js`, `hooks/useEntitlements.js` (72-hour offline UI caching).
- **Components:** `PremiumGate`, `PremiumBadge`, `PlanCard`, `VoucherRedeemCard`, `ReferralCard`, `PriceSummary`, `PaymentStatus`.
- **Pages:** `/pricing` (`PricingPage.jsx`), `/upgrade` (`UpgradePage.jsx`), `/app/billing` (`BillingPage.jsx`), `/app/billing/return` (`BillingReturnPage.jsx`), `/app/receipts/:id` (`ReceiptDetailPage.jsx`), `/dev/mock-gateway` (`MockGatewayPage.jsx`).
- **Legal:** `/refund-policy` (`RefundPolicyPage.jsx`), `/pricing-terms` (`PricingTermsPage.jsx`).
- **Parity & i18n:** 243 keys matching in `en.json` and `bn.json`.

---

## 2. Extension Points for Module 12 (B2B Org / Classroom)

Module 12 integrates with Module 11 via the following clear interfaces:
1. **`FEATURE_KEYS` & `org_seat`:**
   `FEATURE_KEYS` in `backend/billing/constants.py` contains `'org_seat'`.
   When an organization licenses seats for students or classrooms, it issues an `EntitlementGrant` with `source='org_seat'` referencing the organization's license.
2. **Entitlement Computation Hook:**
   `backend/billing/services.py:get_user_entitlements` evaluates user grants. An active grant from `org_seat` immediately unlocks the student's entitlements seamlessly without requiring individual card checkout.
3. **Cohort Aggregation Parity:**
   Module 12 classroom study halls query student study sessions without altering analytics formulas or XP metrics established in Modules 4, 5, and 11.

---

## 3. Test & Verification Status

- **Vitest Frontend Suite:** 153/153 tests passed (including `entitlements.test.js`).
- **Bundle Budgets:** All assets within budgets (App chunk: 313 KB <= 350 KB, CSS: 96 KB <= 120 KB).
- **i18n Check:** 243 keys in 100% parity across `en` and `bn`.
- **Django Test Suite:** All installed apps passing green.
