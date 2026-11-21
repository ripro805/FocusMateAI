# FocusMate AI - মডিউল ১২: বি২বি প্রাতিষ্ঠানিক ও ক্লাসরুম ড্যাশবোর্ড (Module 12 Technical Documentation)

---

## ১. ভূমিকা ও লক্ষ্য (Introduction & Goals)

**FocusMate AI**-এর মডিউল ১২ হলো শিক্ষাপ্রতিষ্ঠান, স্কুল, কোচিং সেন্টার, বিশ্ববিদ্যালয় ব্যাচ এবং স্টাডি গ্রুপের জন্য তৈরি একটি বিশেষায়িত **B2B Organization & Classroom Dashboard**।

এই মডিউলের মাধ্যমে শিক্ষকরা তাদের ক্লাসরুম তৈরি করতে পারেন, শিক্ষার্থীদের যুক্ত করতে পারেন এবং যৌথ পড়ার পরিবেশ (Virtual Study Hall) তৈরি করতে পারেন। তবে যেকোনো নজরদারি বা মনিটরিং যাতে শিক্ষার্থীদের স্বাধীনতা ও গোপনীয়তাকে আঘাত না করে, সেজন্য এই মডিউলটি অত্যন্ত কঠোর **এডুকেশন ডেটা প্রাইভেসি এবং K-Anonymity** নীতিমালার ওপর প্রতিষ্ঠিত।

### প্রধান মূলনীতিসমূহ (Core Invariants & Privacy Principles):
1. **K-Anonymity সমষ্টিগত সুরক্ষা (K-Anonymity Threshold K ≥ 5):**
   - ক্লাসরুমের কোনো সপ্তাহে যদি ৫ জনের কম শিক্ষার্থী পড়াশোনা করে, তবে ডিস্ট্রিবিউশন গ্রাফ ও ট্রেন্ড স্বয়ংক্রিয়ভাবে স্থগিত (Suppressed) রাখা হয়।
   - এর ফলে অল্প সংখ্যক শিক্ষার্থীর ডেটা বিশ্লেষণ করে কোনো নির্দিষ্ট শিক্ষার্থীর পরিচয় বা পড়ার অভ্যাস অনুমান করা অসম্ভব।
2. **শিক্ষার্থীর ৩-স্তরের স্পষ্ট সম্মতি (3-Tier Student Consent):**
   - `none`: শিক্ষার্থী ক্লাসরুমে থাকবে, কিন্তু তার কোনো পড়ার সময় বা স্কোর ক্লাসের মোট হিসাবে যুক্ত হবে না।
   - `aggregate` (ডিফল্ট/প্রস্তাবিত): শিক্ষার্থীর পড়ার সময় শুধুমাত্র ক্লাসরুমের মোট সমষ্টিতে (K ≥ ৫) যুক্ত হবে। শিক্ষক কোনো ব্যক্তিগত নাম বা সেশন দেখতে পাবেন না; শুধুমাত্র ছদ্মনাম (`Student-XXXX`) দেখতে পাবেন।
   - `individual`: শিক্ষককে শিক্ষার্থীর সাপ্তাহিক পড়ার মোট সময় ও গড় ফোকাস স্কোর দেখার অনুমতি দেয়।
3. **শিক্ষক ও স্টাফদের জন্য বাধ্যতামূলক 2FA ও অডিট ট্রেইল (Mandatory Staff 2FA & ViewAudit):**
   - যেসকল শিক্ষার্থী `individual` সম্মতি দিয়েছেন, কেবল তাদের সাপ্তাহিক সারাংশ দেখতেও শিক্ষককে সক্রিয় ২-ফ্যাক্টর প্রমাণীকরণ (TOTP) সম্পন্ন করতে হবে।
   - প্রতিবার কোনো শিক্ষক বা অ্যাডমিন শিক্ষার্থীর তথ্য দেখার চেষ্টা করলে ডাটাবেসে অপরিবর্তনীয় `ViewAudit` রেকর্ড সংরক্ষিত হয় (কে দেখেছেন, কার তথ্য, ক্লাসরুম, সময় এবং আইপি হ্যাশ)।
4. **জিরো ফেসিয়াল/বায়োমেট্রিক ডেটা ট্রান্সফার:**
   - ফোকাসমেটের অপরিবর্তনীয় নীতি অনুযায়ী, ক্যামেরা থেকে কোনো ছবি, ভিডিও বা ফেস ল্যান্ডমার্ক কখনো সার্ভারে আসে না। ক্লাসরুমের সমস্ত অ্যানালিটিক্স সম্পূর্ণ সংখ্যাভিত্তিক (Study seconds & aggregate focus score)।
5. **বি২বি সিট লাইসেন্স (Institution-Paid Seat Licenses):**
   - প্রতিষ্ঠান বা স্কুল এককালীন সিট লাইসেন্স কিনে শিক্ষার্থীদের বরাদ্দ দিতে পারে। শিক্ষার্থীর কোনো কার্ড বা পেমেন্ট তথ্য দেওয়ার প্রয়োজন পড়ে না। সিট বরাদ্দের সাথে সাথে মডিউল ১১-এর বিলিং গ্রান্ট স্বয়ংক্রিয়ভাবে সক্রিয় হয়।

---

## ২. সিস্টেম আর্কিটেকচার (System Architecture)

```
[ Frontend: React Cockpit ]
  ├── /org/* (Institution Portal, Members, Seat Allocation, Classroom Cockpit)
  ├── /app/classes/* (Student Enrolled Classrooms, Study Hall & Consent Settings)
  └── TwoFactorModal & CohortAnalyticsChart (K-Anonymity Protected)
             │
             │ REST Endpoints (/api/v1/org/ & /api/v1/classes/)
             ▼
[ Backend Orgs Engine & Privacy Gate (rules.py) ]
  ├── K-Anonymity Evaluator (K >= 5 suppression)
  ├── Consent Guard (none / aggregate / individual)
  ├── Staff 2FA Validator (4-hour session freshness via TOTP)
  └── ViewAudit Logger (Immutable audit trail with IP hash)
             │
             ▼
[ Database & Billing Signals ]
  ├── Organization, OrgMember, Classroom, Enrollment, StudyHall
  └── SeatAssignment ──(signal)──> EntitlementGrant (Billing Module 11)
```

---

## ৩. ডেটা মডেল ও স্কিমা (Database Models)

1. **`Organization`:** প্রতিষ্ঠানের নাম, ইউনিক স্ল্যাগ, বিলিং যোগাযোগ, লাইসেন্স সিট সংখ্যা।
2. **`OrgMember`:** প্রতিষ্ঠানে ব্যবহারকারীর রোল (`owner`, `admin`, `teacher`, `staff`), এবং ২এফএ সিক্রেট ও ভেরিফিকেশন টাইমস্ট্যাম্প।
3. **`Classroom`:** ক্লাসরুমের নাম, ইউনিক ৮-সংখ্যার জয়েন কোড (`FMAT-XXXX`), বিষয় ও গ্রেড লেভেল।
4. **`ClassTeacher`:** ক্লাসে দায়িত্বপ্রাপ্ত শিক্ষক এবং ব্যক্তিগত সারাংশ দেখার অনুমোদন ফ্ল্যাগ।
5. **`Enrollment`:** ক্লাসরুমে শিক্ষার্থীর অন্তর্ভুক্তি, সম্মতি স্তর (`none`, `aggregate`, `individual`), এবং ছদ্মনাম (`Student-XXXX`)।
6. **`StudyHall`:** ক্লাসরুমের লাইভ ভার্চুয়াল স্টাডি হল ও সক্রিয় শিক্ষার্থীর সংখ্যা।
7. **`ViewAudit`:** প্রতিটি শিক্ষার্থী প্রোফাইল পরিদর্শনের অপরিবর্তনীয় লগ।
8. **`SeatLicense` & `SeatAssignment`:** বি২বি সিট ব্যবস্থাপনা, যা শিক্ষার্থীর অ্যাকাউন্টে স্বয়ংক্রিয়ভাবে প্রিমিয়াম সুযোগ-সুবিধা উন্মুক্ত করে।
9. **`WeeklyCohortSnapshot`:** K-Anonymity সুরক্ষাসহ প্রাক-গণনাকৃত সাপ্তাহিক রিপোর্ট।

---

## ৪. সিকিউরিটি ও ভেরিফিকেশন কমান্ড (Verification Commands)

```bash
# ১. ফ্রন্টএন্ড টেস্ট ও টাইপ/বান্ডেল চেক
npm --prefix frontend test
npm --prefix frontend run i18n:check
npm --prefix frontend run build
node scripts/check_bundle_size.mjs

# ২. ব্যাকএন্ড টেস্ট ও মাইগ্রেশন চেক
python backend/manage.py test orgs
python backend/manage.py test core accounts studies analytics gamification coach billing orgs
python backend/manage.py makemigrations --check
```
