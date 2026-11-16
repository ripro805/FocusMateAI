# FocusMate AI — মডিউল ৩ ডকুমেন্টেশন (Module 3 Documentation)

> **ট্যাগলাইন:** "Your AI study mate that keeps you awake and focused."  
> **মডিউল ৩ লক্ষ্য:** ইউজার অথেন্টিকেশন, অফলাইন-ফার্স্ট সেশন রেকর্ডিং পাইপলাইন, ক্লাউড সিঙ্ক এবং সিকিউর রেস্ট এপিআই (REST API)।

---

## ১. মডিউল ৩-এর লক্ষ্য ও সারাংশ (Executive Summary)

মডিউল ১ এবং ২-এ FocusMate AI ব্রাউজারে সম্পূর্ণ ক্লায়েন্ট-সাইড MediaPipe ফেস ল্যান্ডমার্ক ট্র্যাকিং, পারসোনালাইজড ক্যালিব্রেশন, PERCLOS ফ্যাটিগ ডিটেকশন, স্মার্ট অ্যালার্ট এবং রিডিং মোড যুক্ত করেছিল।

**মডিউল ৩-এর প্রধান উদ্দেশ্য:**
1. **ইউজার অথেন্টিকেশন ও প্রোফাইল সিস্টেম:** কাস্টম ইউজার মডেল (`accounts.User`) সহ নিরাপদ JWT (SimpleJWT) অথেন্টিকেশন।
2. **স্টাডি সেশন ও সাবজেক্ট ট্র্যাকিং:** প্রতিটি স্টাডি সেশনের সুনির্দিষ্ট মেট্রিক্স (ফোকাস টাইম, রিডিং টাইম, ডিস্ট্রাক্টেড টাইম, ঘুমঘুম ভাব, ব্লিঙ্ক, ইয়ওন, মাইক্রোস্লিপ, অ্যালার্ট লেভেল, ১০-সেকেন্ডের বাকেট টাইমলাইন) ক্লাউডে বা লোকাল স্টোরেজে সংরক্ষণ।
3. **অফলাইন-ফার্স্ট আর্কিটেকচার ও গেস্ট মোড:** ইন্টারনেট ছাড়া বা অ্যাকাউন্ট ছাড়াই শিক্ষার্থীরা তাৎক্ষণিক পড়াশোনা শুরু করতে পারে। IndexedDB-তে লোকাল ডেটা সংরক্ষিত থাকে এবং লগইন বা ইন্টারনেট পাওয়ার সাথে সাথে স্বয়ংক্রিয়ভাবে ব্যাকঅফ রিট্রাই সহ ক্লাউডে সিঙ্ক হয়।
4. **ক্র্যাশ রিকভারি ও ড্রাফট অটোসেভ:** পড়াশোনা চলাকালীন প্রতি ৩০ সেকেন্ড পর পর IndexedDB-তে ড্রাফট অটোসেভ হয়। ব্রাউজার বা ট্যাব অপ্রত্যাশিতভাবে বন্ধ হয়ে গেলেও পুনরায় ওপেন করলে ড্রাফট রিকভারির সুযোগ থাকে।
5. **জিরো-বায়োমেট্রিক প্রাইভেসি গ্যারান্টি (Privacy Guarantee):** ক্যামেরা ফিড, ছবি বা ফেসিয়াল ল্যান্ডমার্কের কোনো স্থানাঙ্ক সার্ভারে পাঠানো হয় না। সার্ভার কেবল সমষ্টিগত পরিসংখ্যান (Aggregated Numbers) এবং ডিসক্রিট ইভেন্ট লগ গ্রহণ করে।

---

## ২. আর্কিটেকচার ওভারভিউ (Architecture Overview)

```mermaid
flowchart TD
    subgraph Browser ["Frontend (React + Vite + IndexedDB)"]
        Webcam["Webcam Video Feed"] --> MP["MediaPipe FaceLandmarker (WASM)"]
        MP --> Engine["Attention Engine (Metrics: EAR, MAR, PERCLOS, Gaze)"]
        Engine --> Recorder["SessionRecorder (Pure JS Tracker)"]
        
        Recorder --> Drafts["IndexedDB: drafts (Every 30s Crash Protection)"]
        Recorder --> Builder["PayloadBuilder (Strict Time Balance & Timeline Validation)"]
        
        Builder --> Choice{"User Authenticated?"}
        Choice -- "No (Guest)" --> GuestStore["IndexedDB: guestSessions"]
        Choice -- "Yes (Online/Offline)" --> QueueStore["IndexedDB: queue"]
        
        GuestStore -. "Post-Login Migration" .-> QueueStore
        QueueStore --> SyncWorker["SyncWorker (Exponential Backoff: 2s, 8s, 30s, 120s)"]
    end

    subgraph Backend ["Backend (Django + DRF + SQLite)"]
        SyncWorker -- "POST /api/v1/sessions/bulk/ (207 Multi-Status)" --> DRF["DRF API & Validations"]
        DRF --> AccountsApp["accounts (Custom User, Profile, SimpleJWT)"]
        DRF --> StudiesApp["studies (Subject, StudySession, SessionEvent)"]
        DRF --> DB[(SQLite Database)]
    end
```

### প্রাইভেসি গ্যারান্টি কীভাবে কাজ করে:
- **অন-ডিভাইস ভিশন প্রসেসিং:** সম্পূর্ণ ফেস ডিটেকশন ও ল্যান্ডমার্ক ট্র্যাকিং ব্রাউজারের WebAssembly মডিউলে নির্বাহিত হয়।
- **ডাটা মিনিমাইজেশন:** নেটওয়ার্ক ট্যাবে পর্যবেক্ষণ করলে দেখা যাবে শুধুমাত্র গাণিতিক সময় (duration, focused_seconds, ইত্যাদি), ইভেন্টের নাম (যেমন `yawn`, `alert_l2`) এবং অক্ষরভিত্তিক টাইমলাইন (`FRDZA`) এপিআইতে পাঠানো হয়।

---

## ৩. কাস্টম ইউজার মডেল ও ডাটাবেস স্কিমা (Custom User & Database Schema)

### ক) `accounts` অ্যাপ:

#### ১. `User(AbstractUser)`
- Django-র ডিফল্ট `username` ফিল্ড অপসারণ করে `email` ফিল্ডকে ইউনিক এবং `USERNAME_FIELD` হিসেবে সেট করা হয়েছে।
- `REQUIRED_FIELDS = []`
- `AUTH_USER_MODEL = 'accounts.User'`

#### ২. `Profile(models.Model)`
- `user` (OneToOneField) — ইউজার রেজিস্ট্রেশনের সাথে সাথে Django Signal-এর মাধ্যমে স্বয়ংক্রিয়ভাবে তৈরি হয়।
- `display_name` (CharField, max 60, blank=True)
- `language` (CharField, choices `['bn', 'en']`, default `'bn'`)
- `timezone` (CharField, default `'Asia/Dhaka'`)
- `daily_goal_minutes` (PositiveIntegerField, default 120)
- `settings` (JSONField, default=dict) — ভ্যালিডেশনের মাধ্যমে অননুমোদিত কী (keys) প্রতিরোধ করা হয় এবং সর্বোচ্চ সাইজ ৮ KB নির্ধারণ করা।

#### ৩. `CalibrationProfile(models.Model)`
- `user` (OneToOneField)
- `data` (JSONField, default=dict) — ইউজারের চোখের স্বাভাবিক EAR, বন্ধ চোখের EAR, পিচ/ইয়ো বেসলাইন ধারণ করে (সর্বোচ্চ ৪ KB)।
- `version` (PositiveIntegerField, default 1)
- `updated_at` (DateTimeField, auto_now=True)

---

### খ) `studies` অ্যাপ:

#### ১. `Subject(models.Model)`
- `user` (ForeignKey)
- `name` (CharField, max 40)
- `color` (CharField, max 7, hex code যেমন `#3B82F6`)
- `archived` (BooleanField, default False)
- `unique_together = ('user', 'name')` — একজন ইউজার একই নামের দুটি বিষয় খুলতে পারবে না। প্রতি ইউজারের জন্য সর্বোচ্চ ৩০টি বিষয় অনুমোদিত।

#### ২. `StudySession(models.Model)`
- `id` (UUIDField, primary_key=True)
- `client_id` (UUIDField, unique together with `user`) — ফ্রন্টএন্ড থেকে জেনারেট করা UUID যা **Idempotency** নিশ্চিত করে।
- `user` (ForeignKey)
- `subject` (ForeignKey, null=True, blank=True, on_delete=SET_NULL)
- `started_at`, `ended_at` (DateTimeField)
- `duration_seconds` (PositiveIntegerField, ৩০ থেকে ৪৩২০০ সেকেন্ড / ১২ ঘণ্টা)
- `focused_seconds`, `reading_seconds`, `distracted_seconds`, `drowsy_seconds`, `away_seconds` (PositiveIntegerField)
- `focus_score` (FloatField, 0.0 to 100.0) — **ক্লায়েন্টের পাঠানো স্কোর অগ্রাহ্য করে সার্ভারে রিকম্পিউট করা হয়**।
- `longest_focus_streak_seconds` (PositiveIntegerField)
- `blink_count`, `yawn_count`, `microsleep_count` (PositiveIntegerField)
- `avg_perclos`, `max_perclos` (FloatField)
- `alerts_level1`, `alerts_level2`, `alerts_level3` (PositiveIntegerField)
- `sensitivity` (`'low'`, `'medium'`, `'high'`)
- `gentle_mode` (BooleanField)
- `calibrated` (BooleanField)
- `device_type` (`'desktop'`, `'mobile'`, `'tablet'`)
- `app_version` (CharField, default `'1.3.0'`)
- `timeline` (TextField) — প্রতি ১০ সেকেন্ডের জন্য ১টি ক্যারেক্টার (`F`, `R`, `D`, `Z`, `A`)।
- `notes` (CharField, max 500, blank=True)

#### ৩. `SessionEvent(models.Model)`
- `session` (ForeignKey, related_name='events')
- `type` (CharField, choices: `yawn`, `microsleep`, `nod_off`, `alert_l1`, `alert_l2`, `alert_l3`, `mode_reading_on`, `mode_reading_off`, `break_suggested`, `tab_hidden`, `tab_visible`)
- `offset_seconds` (PositiveIntegerField, সেশনের শুরু থেকে কত সেকেন্ড পরে ঘটেছে)
- `payload` (JSONField, null=True, blank=True, সর্বোচ্চ ১ KB)
- প্রতি সেশনে সর্বোচ্চ ৫০০টি ইভেন্ট অনুমোদিত।

---

## ৪. সার্ভার-সাইড ভ্যালিডেশন লজিক (Server-Side Validation)

সার্ভার ক্লায়েন্ট থেকে আসা ডেটাকে অন্ধভাবে বিশ্বাস করে না। নিম্নলিখিত সুরক্ষা লজিক প্রয়োগ করা হয়েছে:

1. **সময়সীমা পরীক্ষা:**
   - `ended_at > started_at` হতে হবে।
   - সেশনের সময়কাল ৩০ সেকেন্ড থেকে ১২ ঘণ্টার মধ্যে হতে হবে।
   - শুরু বা শেষের সময়কাল ভবিষ্যতের সময় (৫ মিনিটের বেশি) হতে পারবে না।
2. **সময় ব্যালেন্সিং নীতি (Time Balance Rule):**
   ```python
   total_states = focused + reading + distracted + drowsy + away
   if abs(total_states - duration) > max(10, int(duration * 0.05)):
       raise ValidationError("State seconds sum does not balance with duration.")
   ```
3. **সার্ভার-অথরিটি ফোকাস স্কোর:**
   ক্লায়েন্ট যাই পাঠাক না কেন, সার্ভার নিজেই হিসাব করে:
   $$\text{focus\_score} = \text{round}\left(\frac{\text{focused\_seconds} + \text{reading\_seconds}}{\text{duration\_seconds}} \times 100, 1\right)$$
4. **টাইমলাইন বাকেট যাচাই:**
   - টাইমলাইনের দৈর্ঘ্য $\text{ceil}(\text{duration} / 10) \pm 2$ বাকেটের মধ্যে থাকতে হবে।
   - টাইমলাইনে শুধুমাত্র `{'F', 'R', 'D', 'Z', 'A'}` ক্যারেক্টার অনুমোদিত:
     - `F`: Focused
     - `R`: Reading / Writing
     - `D`: Distracted
     - `Z`: Drowsy
     - `A`: Away (মুখ সনাক্ত হয়নি)
5. **আইডেমপোটেন্সি (Idempotent Create):**
   - ক্লায়েন্ট যদি নেটওয়ার্ক ড্রপের কারণে একই `(user, client_id)` বিশিষ্ট সেশন পুনরায় পাঠায়, সার্ভার ত্রুটি বা ডুপ্লিকেট না তৈরি করে বিদ্যমান সেশনটি `HTTP 200 OK` সহ ফেরত দেয়।

---

## ৫. অথেন্টিকেশন ও সিকিউরিটি আর্কিটেকচার (Authentication & Security)

### টোকেন ব্যবস্থাপনা:
- **অ্যাক্সেস টোকেন (Access Token):**
  - মেয়াদ: ১৫ মিনিট।
  - ফ্রন্টএন্ডের জাভাস্ক্রিপ্ট মেমরিতে (`client.js`-এর ভেরিয়েবল `currentAccessToken`) থাকে। এটি কখনোই `localStorage` বা `sessionStorage`-এ রাখা হয় না, ফলে XSS অ্যাটাকে টোকেন চুরির ঝুঁকি থাকে না।
- **রিফ্রেশ টোকেন (Refresh Token):**
  - মেয়াদ: ১৪ দিন।
  - `HttpOnly` কুকিতে সংরক্ষিত (`refresh_token`)।
  - কুকি পাথ: `/api/v1/auth/` (ফলে সাধারণ এপিআই কল যেমন `/api/v1/sessions/`-এ কুকি অপ্রয়োজনে পাঠানো হয় না)।
  - `SameSite=Lax` এবং প্রোডাকশনে `Secure=True`।
- **টোকেন রোটেশন ও ব্ল্যাকলিস্টিং:**
  - প্রতিবার `/api/v1/auth/refresh/` কল হলে পুরাতন রিফ্রেশ টোকেনটি ব্ল্যাকলিস্টে যুক্ত হয় এবং নতুন রিফ্রেশ টোকেন সেট হয়।
  - লগআউটের সময় রিফ্রেশ টোকেন ব্ল্যাকলিস্ট করা হয় এবং কুকি মুছে ফেলা হয়।

### রেট লিমিটিং ও থ্রোটলিং:
- আনঅথেন্টিকেটেড (Anon): ৩০ রিকোয়েস্ট / মিনিট
- ইউজার (User): ১২০ রিকোয়েস্ট / মিনিট
- অথেন্টিকেশন স্কোপ (Auth Scope): ১০ রিকোয়েস্ট / মিনিট (ব্রুট-ফোর্স আক্রমণ প্রতিরোধে)

### স্ট্যান্ডার্ডাইজড এরর ফরম্যাট:
ব্যতিক্রম বা ত্রুটির ক্ষেত্রে ব্যাকএন্ড সুনির্দিষ্ট স্ট্রাকচারে রেসপন্স দেয়:
```json
{
  "error": {
    "code": "invalid_credentials",
    "message": "Invalid email or password.",
    "fields": {}
  }
}
```

### ক্রস-ইউজার ডেটা আইসোলেশন:
- ইউজার A কখনো ইউজার B-এর সেশন দেখতে, আপডেট করতে বা মুছতে পারবে না। অন্য ইউজারের অবজেক্ট আইডি দিয়ে রিকোয়েস্ট করলে নিরাপত্তা সতর্কতার অংশ হিসেবে `403 Forbidden`-এর বদলে `404 Not Found` রিটার্ন করা হয়।

---

## ৬. অফলাইন ও গেস্ট মোড পাইপলাইন (Offline & Guest Mode Pipeline)

FocusMate AI-এর ফ্রন্টএন্ড কোনো থার্ড-পার্টি লাইব্রেরি ছাড়াই পিওর জাভাস্ক্রিপ্ট ও ব্রাউজারের নেটিভ ফিচার ব্যবহার করে সম্পূর্ণ অফলাইন আর্কিটেকচার বাস্তবায়ন করেছে:

### ১. হ্যান্ডরিটেন প্রমিজ-বেসড IndexedDB র্যাপার (`lib/idb.js`):
- ডাটাবেস নাম: `focusmate_db` (ভার্সন 1)
- তিনটি অবজেক্ট স্টোর:
  - `queue`: ক্লাউড সিঙ্কের অপেক্ষায় থাকা সেশন (কি: `client_id`)
  - `drafts`: রিয়েল-টাইম ক্র্যাশ রিকভারি ড্রাফট (কি: `key`)
  - `guestSessions`: গেস্ট মোডে সম্পন্ন স্টাডি সেশন (কি: `client_id`)

### ২. পিওর সেশন রেকর্ডার (`lib/sessionRecorder.js`):
- প্রতি অ্যানিমেশন ফ্রেমের সময়পার্থক্য ($\Delta t$) পরিমাপ করে সক্রিয় অবস্থায় যোগ করে।
- ফোকাস স্ট্রিক ও দীর্ঘতম স্ট্রিক ট্র্যাকিং।
- প্রতি ১০ সেকেন্ডের বাকেটে সর্বাধিক সময় কাটানো স্টেটটি চিহ্নিত করে টাইমলাইন স্ট্রিংয়ে অ্যাপেন্ড করে।
- ডিসক্রিট ইভেন্ট (ব্লিঙ্ক, হাই, মাইক্রোস্লিপ, অ্যালার্ট, ট্যাব মিনিমাইজ) লগ করে।
- ৩০ সেকেন্ডের কম সময়ের সেশনগুলো ফিল্টার করে বাদ দেয়।

### ৩. ব্যাকঅফ সিঙ্ক কিউ ওয়ার্কার (`lib/syncQueue.js`):
- এক্সপোনেনশিয়াল ব্যাকঅফ টাইমার: ২ সেকেন্ড $\to$ ৮ সেকেন্ড $\to$ ৩০ সেকেন্ড $\to$ ১২০ সেকেন্ড (২ মিনিট)।
- ব্রাউজার অনলাইন হলে (`window.addEventListener('online')`) কিংবা ব্যাকগ্রাউন্ড ট্যাব থেকে ফিরে আসলে (`visibilitychange`) সাথে সাথে সিঙ্ক শুরু হয়।
- বাল্ক সিঙ্ক এন্ডপয়েন্টে (`POST /api/v1/sessions/bulk/`) পাঠানো হয়। ব্যাকএন্ডের `HTTP 207 Multi-Status` রেসপন্স থেকে সফল সেশনগুলো কিউ থেকে মুছে ফেলা হয়।

### ৪. গেস্ট সেশন মাইগ্রেশন:
- কোনো শিক্ষার্থী অ্যাকাউন্ট না খুলেও পড়াশোনা সম্পন্ন করতে পারে। পরবর্তীতে যখন সে লগইন বা রেজিস্টার করে, সিস্টেম তাকে প্রম্পট দেয়:
  > *"আপনার ডিভাইসে সংরক্ষিত লোকাল সেশনগুলো আপনার নতুন ক্লাউড অ্যাকাউন্টে ইম্পোর্ট করবেন?"*
- 'হ্যাঁ' নির্বাচন করলে এক ক্লিকে লোকাল সেশনগুলো সিঙ্ক কিউতে স্থানান্তরিত হয়ে ক্লাউডে জমা হয়।

---

## ৭. এন্ডপয়েন্ট রেফারেন্স (REST API Endpoints Reference)

| মেথড | এন্ডপয়েন্ট | বিবরণ | অথেন্টিকেশন |
|---|---|---|---|
| `GET` | `/api/health/` | সার্ভিস হেলথ চেক | পাবলিক |
| `POST` | `/api/v1/auth/register/` | নতুন স্টুডেন্ট রেজিস্ট্রেশন | পাবলিক |
| `POST` | `/api/v1/auth/login/` | লগইন (অ্যাক্সেস টোকেন + HttpOnly কুকি) | পাবলিক |
| `POST` | `/api/v1/auth/refresh/` | টোকেন রোটেশন | পাবলিক (কুকি) |
| `POST` | `/api/v1/auth/logout/` | লগআউট ও টোকেন ব্ল্যাকলিস্ট | পাবলিক |
| `GET` | `/api/v1/me/` | ইউজারের নিজস্ব প্রোফাইল ভিউ | IsAuthenticated |
| `PATCH` | `/api/v1/me/` | প্রোফাইল আপডেট (নাম, ভাষা, লক্ষ্য) | IsAuthenticated |
| `GET` | `/api/v1/me/settings/` | ইউজারের সেটিংস দর্শন | IsAuthenticated |
| `PATCH` | `/api/v1/me/settings/` | সেটিংস আপডেট (JSON) | IsAuthenticated |
| `GET` | `/api/v1/me/calibration/` | ক্যালিব্রেশন বেসলাইন দর্শন | IsAuthenticated |
| `PUT` | `/api/v1/me/calibration/` | ক্যালিব্রেশন বেসলাইন সংরক্ষণ | IsAuthenticated |
| `POST` | `/api/v1/me/change-password/` | পাসওয়ার্ড পরিবর্তন | IsAuthenticated |
| `GET` | `/api/v1/me/export/` | সকল ডেটা JSON ফরম্যাটে এক্সপোর্ট | IsAuthenticated |
| `POST` | `/api/v1/me/delete/` | অ্যাকাউন্ট চিরতরে মুছে ফেলা | IsAuthenticated |
| `GET` | `/api/v1/subjects/` | স্টাডি বিষয়ের তালিকা | IsAuthenticated |
| `POST` | `/api/v1/subjects/` | নতুন বিষয় তৈরি (নাম, রঙ) | IsAuthenticated |
| `PATCH` | `/api/v1/subjects/<id>/` | বিষয় আপডেট বা আর্কাইভ | IsAuthenticated |
| `DELETE` | `/api/v1/subjects/<id>/` | বিষয় ডিলিট | IsAuthenticated |
| `GET` | `/api/v1/sessions/` | স্টাডি সেশন লিস্ট (ফিল্টারিং সহ) | IsAuthenticated |
| `POST` | `/api/v1/sessions/` | সেশন তৈরি (আইডেমপোটেন্ট) | IsAuthenticated |
| `POST` | `/api/v1/sessions/bulk/` | অফলাইন বাল্ক সিঙ্ক (HTTP 207) | IsAuthenticated |
| `GET` | `/api/v1/sessions/today/` | আজকের পড়ার সারসংক্ষেপ | IsAuthenticated |
| `GET` | `/api/v1/sessions/export.csv` | সেশন লগ CSV আকারে ডাউনলোড | IsAuthenticated |
| `GET` | `/api/v1/sessions/<uuid>/` | নির্দিষ্ট সেশন ও ইভেন্ট বিবরণ | IsAuthenticated |
| `PATCH` | `/api/v1/sessions/<uuid>/` | সেশনের নোট বা বিষয় আপডেট | IsAuthenticated |
| `DELETE` | `/api/v1/sessions/<uuid>/` | সেশন ডিলিট | IsAuthenticated |

---

## ৮. সিড ডেটা ও টেস্ট গাইড (Seed Demo & Test Guide)

### ডেমো ডেটা সিড করার নিয়ম:
```bash
python backend/manage.py seed_demo
```
**আউটপুট:**
- ডেমো অ্যাকাউন্ট: `demo@focusmate.local`
- পাসওয়ার্ড: `DemoPass123!`
- গত ৩০ দিনের ৩২টি বাস্তবসম্মত স্টাডি সেশন (Physics, Chemistry, Math, Biology, Programming বিষয়ের অধীনে)।

### ব্যাকএন্ড টেস্ট রান:
```bash
python backend/manage.py test accounts studies core
```
*ফলাফল:* **১৯/১৯টি টেস্ট শতভাগ সফল (Passed)।**

### ফ্রন্টএন্ড টেস্ট রান:
```bash
cd frontend
npm run test
```
*ফলাফল:* **১১টি টেস্ট ফাইল, ৬৯/৬৯টি ইউনিট টেস্ট শতভাগ সফল (Passed)।**

### প্রোডাকশন বিল্ড যাচাই:
```bash
cd frontend
npm run build
```
*ফলাফল:* **Vite প্রোডাকশন বান্ডেল সফলভাবে তৈরি হয়েছে (dist/)।**

---

## ৯. UI/UX কম্পোনেন্ট বিবরণ (UI/UX Components)

1. **`AuthModal.jsx`:**
   - সাইবারপাঙ্ক নিয়ন লুক, স্মুথ Framer Motion ট্রানজিশন।
   - লগইন এবং রেজিস্ট্রেশন ট্যাবের তাৎক্ষণিক সুইচ।
   - বাংলা এবং ইংরেজি উভয় ভাষায় সহায়ক নির্দেশিকা।
   - পোস্ট-লগইন গেস্ট সেশন ইম্পোর্ট ডায়ালগ।
2. **`AccountMenu.jsx`:**
   - টপ নেভবারে স্টুডেন্টের নামের আদ্যক্ষর সহ গ্রেডিয়েন্ট অ্যাভাটার।
   - ড্রপডাউন মেনু: প্রোফাইল এডিট, স্টাডি হিস্ট্রি, পাসওয়ার্ড চেঞ্জ, ডেটা এক্সপোর্ট এবং অ্যাকাউন্ট ডিলিট মডাল।
   - গেস্ট মোডে থাকলে "লগইন" এবং "অ্যাকাউন্ট খুলুন" অ্যাকশন বাটন প্রদর্শন।
3. **`SubjectPicker.jsx`:**
   - স্টার্ট সেশন বাটনের পাশেই ড্রপডাউন চিপ।
   - ডিফল্ট ৬টি বিষয় (গণিত, পদার্থবিজ্ঞান, রসায়ন, জীববিজ্ঞান, ইংরেজি, প্রোগ্রামিং)।
   - নতুন কাস্টম বিষয় ও কালার পিকার ইনলাইন তৈরির সুবিধা।
4. **`SyncBadge.jsx`:**
   - রিয়েল-টাইম ক্লাউড স্ট্যাটাস নির্দেশক পিল:
     - 🟣 **গেস্ট মোড:** লোকাল কাউন্ট সহ প্রদর্শন।
     - 🟡 **অফলাইন:** পেন্ডিং কাউন্ট সহ অফলাইন স্টেট।
     - 🔵 **সিঙ্ক হচ্ছে:** অ্যানিমেটেড স্পিনার।
     - 🟢 **ক্লাউড সিঙ্কড:** সবুজ প্রটেক্টেড ডট।
5. **`SessionSummary.jsx`:**
   - পড়ার সেশন শেষ হওয়া মাত্রই পপআপ হওয়া পূর্ণাঙ্গ রিপোর্ট মডাল।
   - ফোকাস স্কোর রেডিয়াল গেজ এবং পারফরম্যান্স ব্যাজ।
   - মোট সময়, ফোকাস টাইম, রিডিং টাইম, ডিস্ট্রাকশন টাইম এবং অনুপস্থিত সময়ের কালার কোডেড বার।
   - ১০-সেকেন্ড বাকেট বিশিষ্ট ইন্টারঅ্যাক্টিভ টাইমলাইন স্ট্রিপ।
   - সেশনের ব্যক্তিগত নোট লিখে সংরক্ষণের ফর্ম।
6. **`HistoryList.jsx`:**
   - শিক্ষার্থীদের অতীতের সকল সেশনের হিস্ট্রি স্ক্রিন।
   - নোটস ইনলাইন সম্পাদনা এবং সেশন ডিলিটের অপশন।
   - এক ক্লিকে সম্পূর্ণ হিস্ট্রি CSV বা JSON ফরম্যাটে ডাউনলোডের ব্যবস্থা।
7. **`DraftRecoveryPrompt.jsx`:**
   - ব্রাউজার অপ্রত্যাশিতভাবে ক্র্যাশ বা বন্ধ হলে রিলোডের সময় উপরে ব্যানার আসে।
   - শিক্ষার্থী এক ক্লিকে তার অসম্পূর্ণ সেশনটি রিকভার করে সংরক্ষণ করতে পারে।

---

## ১০. ভবিষ্যতের রোডম্যাপ (Future Roadmap — Module 4 Preview)

মডিউল ৩-এ তৈরি শক্তিশালী ডাটাবেস ও পাইপলাইনের উপর ভিত্তি করে পরবর্তী মডিউল ৪-এ যুক্ত হবে:
- **ভিজ্যুয়াল অ্যানালিটিক্স ড্যাশবোর্ড:** দৈনিক, সাপ্তাহিক ও মাসিক পড়ার ট্রেন্ড গ্রাফ (Chart.js / Recharts)।
- **বিষয়ভিত্তিক তুলনামূলক মেট্রিক্স:** কোন বিষয়ে মনোযোগ বেশি আর কোন বিষয়ে ঘুম বেশি আসে তার রিয়েল-টাইম তুলনা।
- **পোমোডোরো স্টাডি টাইমার ইন্টিগ্রেশন:** ২৫/৫ কিংবা ৫০/১০ স্মার্ট পোমোডোরো মোড।
- **ব্যক্তিগত AI স্টাডি কোচ:** শিক্ষার্থীর ঘুম ও অন্যমনস্কতার প্যাটার্ন দেখে ব্যক্তিগত পড়ার রুটিন ও পরামর্শ তৈরি।
