# FocusMate AI - মডিউল ১১: প্রিমিয়াম ও পেমেন্ট সিস্টেম (Module 11 Technical Documentation)

---

## ১. ভূমিকা ও লক্ষ্য (Introduction & Goals)

**FocusMate AI** একটি শিক্ষার্থী-কেন্দ্রিক, সহানুভূতিশীল এবং গোপনীয়তা-সুরক্ষিত (privacy-first) প্ল্যাটফর্ম। মডিউল ১১-এ যোগ করা হয়েছে একটি ন্যায্য, স্বচ্ছ ও নন-প্রিডেটরি (non-predatory) পেমেন্ট ও প্রিমিয়াম পাস সিস্টেম।

শিক্ষার্থীদের পড়াশোনা ও ফোকাস শেখার মৌলিক অধিকার যাতে কোনোভাবেই ক্ষুণ্ণ না হয়, সেজন্য এই মডিউলটি কঠোর নীতিমালার ওপর ভিত্তি করে নির্মিত।

### কঠোর অপরিবর্তনীয় নীতিমালা (Invariants & Non-Negotiables):
1. **কোর ফিচার কখনো পে-ওয়াল করা যাবে না (Never-Paywalled Core):**
   - লাইভ দৃষ্টি শনাক্তকরণ (MediaPipe Face & Mesh Detection)
   - পারসোনালাইজড ক্যালিব্রেশন (Calibration Wizard)
   - স্মার্ট সতর্কতা (Smart Alerts) ও জেন্টল মোড (Gentle Mode)
   - গেস্ট মোড (Guest Mode) ও অফলাইন স্টাডি ট্র্যাকিং (Offline Sync via IndexedDB)
   - পোমোডোরো টাইমার ও মৌলিক গ্যামিফিকেশন (XP, লেভেল ও স্ট্রিক)
   - ৯০ দিনের হিস্ট্রি ও অ্যানালিটিক্স ড্যাশবোর্ড
   - গোপনীয়তা ও সুরক্ষা সেটিংস (Data Export, Account Deletion, Emergency Crisis Safety Template)
   ইঞ্জিনে কোড লেভেলে `RequiresFeature` পারমিশনে রানটাইম অ্যাসার্শন (`assert feature_key not in NEVER_PAYWALLED_FEATURES`) দ্বারা এটি সুরক্ষিত।
2. **কোনো ডার্ক প্যাটার্ন নয় (Zero Dark Patterns):**
   - লাইভ পড়ার সেশন চলাকালীন কোনো আপসেল ব্যানার বা মডাল দেখানো সম্পূর্ণ নিষিদ্ধ।
   - নতুন ব্যবহারকারীর প্রথম ৩টি সফল পড়ার সেশন শেষ না হওয়া পর্যন্ত কোনো প্রিমিয়াম অফার দেখানো যাবে না।
   - যেকোনো আপসেল বার্তার মধ্যে কমপক্ষে ৭ দিনের কুলডাউন সময় মানা বাধ্যতামূলক।
3. **ডাটা মিনিমাইজেশন ও কার্ড সুরক্ষার নিশ্চয়তা:**
   - ফোকাসমেট কখনো শিক্ষার্থীর ক্রেডিট কার্ড নম্বর, সিভিভি (CVV), বা বিকাশ/নগদ পিন কোড সার্ভারে প্রসেস বা সংরক্ষণ করে না।
   - সম্পূর্ণ পেমেন্ট লেনদেন পরিচালিত হয় পেমেন্ট গেটওয়ের অফিসিয়াল হোস্টেড পেজে (Hosted Checkout URL)।
   - বিকাশ বা এসএসএলকমার্জের কাঁচা পেলোড থেকে সংবেদনশীল ফোন নম্বর বা তথ্য মাস্ক করে লগ করা হয়।
4. **সহানুভূতিশীল সাবস্ক্রিপশন ও পাস ব্যবস্থা:**
   - শিক্ষার্থীদের জন্য কোনো স্বয়ংক্রিয় রিকারিং ট্র্যাপ নেই। ডিফল্টভাবে এটি টাইম-বাউন্ড "পাস" (Monthly Pass, Quarterly Pass, Annual Pass)।
   - মেয়াদ শেষ হলে অ্যাকাউন্ট সাধারণ ফ্রি টিয়ারে ফিরে যাবে; কোনো জরিমানা বা ডাটা মুছে ফেলা হবে না।
   - ৩ দিনের শর্তহীন রিফান্ড উইন্ডো।

---

## ২. সিস্টেম আর্কিটেকচার (System Architecture)

```
[ Frontend: React + useEntitlements ]
             │
             │ GET /api/v1/billing/entitlements/ (72h IndexedDB Cached)
             ▼
[ Backend Entitlement Engine (engine.py) ]
  ├── Active EntitlementGrants (Direct purchase, voucher, referral, org seat)
  ├── Plan Features Matrix
  └── Invariant Enforcer (Never Paywall Core)
             ▲
             │ finalize_payment() / redeem_voucher()
[ Billing Engine & Payment State Machine ]
  ├── Payment Status: pending -> paid -> refunded / failed / expired
  ├── Strict Transition Matrix (No duplicate credit / Double-spend prevention)
  ├── Sequential Receipt Numbering: FMAT-YYYY-NNNNNN
  └── Providers: Mock, SSLCommerz, bKash, Stripe
```

---

## ৩. পেমেন্ট গেটওয়ে অ্যাডাপ্টার (Payment Providers)

সিস্টেমে ৪টি সুসংহত গেটওয়ে অ্যাডাপ্টার রয়েছে (`backend/billing/providers/`):

1. **MockGateway (`mock.py`):**
   - লোকাল ডেভেলপমেন্ট এবং অটোমেটেড টেস্টের জন্য ব্যবহৃত।
   - সম্পূর্ণ অফলাইনে ফেক পেমেন্ট সেশন তৈরি, রিডাইরেক্ট এবং ভেরিফিকেশন সম্পন্ন করে।
2. **SSLCommerz (`sslcommerz.py`):**
   - বাংলাদেশের ব্যাংক, কার্ড, এবং মোবাইল ব্যাংকিংয়ের জন্য হোস্টেড সেশন API।
   - আইপিএন (IPN) লিসেনার ও `validate_transaction` এর মাধ্যমে সার্ভার-টু-সার্ভার রিকনসিলিয়েশন।
3. **bKash Checkout (`bkash.py`):**
   - টোকেনাইজড পেমেন্ট এপিআই (Create Payment -> Execute Payment -> Query Payment)।
   - ব্যবহারকারীর বিকাশ পিন বা ওটিপি কখনোই ফোকাসমেটে প্রবেশ করে না।
4. **Stripe Checkout (`stripe.py`):**
   - আন্তর্জাতিক কার্ড ও পেমেন্টের জন্য Stripe Checkout Sessions ও Webhook Signature Verification (`stripe-signature`)।
   - লেট ইমপোর্ট (Lazy import) দ্বারা প্যাকেজ অনুপস্থিত থাকলেও সিস্টেম সচল থাকে।

---

## ৪. পিওর এন্টাইটেলমেন্ট ইঞ্জিন (Pure Engine)

`backend/billing/engine.py` কোনো সাইড-ইফেক্ট ছাড়া সম্পূর্ণ পিওর ফাংশন দ্বারা পরিচালিত:
- **`compute_entitlements(user, active_grants, plan_config)`:**
  ব্যবহারকারীর কার্যকর ফিচার সেট, মেয়াদ এবং কোটা নির্ধারণ করে।
- **`calculate_grant_window(existing_grants, feature_key, duration_days)`:**
  ব্যবহারকারী মেয়াদ শেষ হওয়ার আগেই নতুন পাস কিনলে তার মেয়াদ লস হয় না; স্বয়ংক্রিয়ভাবে বর্তমান মেয়াদের সাথে নতুন দিনগুলো যুক্ত (Stack) হয়।
- **`price_quote(plan, coupon=None, country=None)`:**
  হাফ-আপ রাউন্ডিং, ভ্যাট ক্যালকুলেশন এবং মিনিমাম চার্জ ফ্লোর (৫০ টাকা বা ৫০ সেন্ট) নিশ্চিত করে।
- **`transition_payment_status(current_status, target_status)`:**
  কঠোর ট্রানজিশন ম্যাট্রিক্স অনুযায়ী স্টেট পরিবর্তনের বৈধতা যাচাই করে।

---

## ৫. সিকিউরিটি ও রিকনসিলিয়েশন (Security & Background Tasks)

1. **আইডেমপোটেন্সি ও রেস-কন্ডিশন প্রতিরোধ:**
   - পেমেন্ট ভেরিফিকেশন এবং ভাউচার রিডেম্পশন `transaction.atomic` এবং `select_for_update()` লক দিয়ে সংরক্ষিত। একাধিক সমান্তরাল কল হলেও ডাবল-ক্রেডিট বা ডাবল-গ্রান্ট হওয়া অসম্ভব।
2. **রিসিট জেনারেশন (Sequential Sequential Receipts):**
   - প্রতিটি সফল পেমেন্টে ডেডিকেটেড `ReceiptCounter` ব্যবহার করে সিকোয়েন্সিয়াল ইনভয়েস নম্বর তৈরি হয় (`FMAT-2026-000001`)।
3. **ম্যানেজমেন্ট কমান্ডসমূহ:**
   - `python manage.py reconcile_payments --hours 24`: ঝুলে থাকা পেন্ডিং পেমেন্ট গেটওয়ে থেকে স্ট্যাটাস এনে সিঙ্ক করে।
   - `python manage.py expire_check`: মেয়াদোত্তীর্ণ গ্রান্ট এবং ভাউচারের স্ট্যাটাস আপডেট করে।
   - `python manage.py grant_founders --user <email>`: আর্লি অ্যাডপ্টার বা বেটা টেস্টারদের লাইফটাইম গ্রান্ট দেওয়ার নিরাপদ ইন্টারফেস।

---

## ৬. ভেরিফিকেশন গাইড (Verification Commands)

```bash
# ১. ফ্রন্টএন্ড টেস্ট ও টাইপ/বান্ডেল চেক
npm --prefix frontend test
npm --prefix frontend run i18n:check
npm --prefix frontend run build
node scripts/check_bundle_size.mjs

# ২. ব্যাকএন্ড টেস্ট ও মাইগ্রেশন চেক
python backend/manage.py test billing
python backend/manage.py test core accounts studies analytics gamification coach billing
python backend/manage.py makemigrations --check
```
