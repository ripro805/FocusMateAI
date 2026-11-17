# FocusMate AI — Module 4: স্টাডি অ্যানালিটিক্স ও ডেটা ভিজ্যুয়ালাইজেশন (Bangla Documentation)

> **FocusMate AI — Your AI study mate that keeps you awake and focused.**  
> মডিউল ৪-এ রেকর্ডকৃত সেশনগুলোকে একটি আধুনিক, গভীর এবং তথ্যবহুল ভিজ্যুয়াল অ্যানালিটিক্স ড্যাশবোর্ডে রূপান্তর করা হয়েছে। শতভাগ অন-ডিভাইস প্রাইভেসি অক্ষুণ্ণ রেখে শিক্ষার্থীকে তার মনোযোগের উত্থান-পতন, সেরা পড়ার সময়, ক্লান্তি ও অলসতা স্পষ্টভাবে তুলে ধরা হয়েছে।

---

## ১. আর্কিটেকচার ওভারভিউ (Architecture Overview)

FocusMate AI-এর চতুর্থ মডিউলের মূল ভিত্তি হলো **দ্বিমুখী সমতা (Parity)** — অর্থাৎ একজন নিবন্ধিত ব্যবহারকারী সার্ভার-অ্যাগ্রিগেশন থেকে যে অ্যানালিটিক্স ও ইনসাইট পাবেন, একজন গেস্ট ব্যবহারকারীও লোকাল IndexedDB থেকে ক্লায়েন্ট-সাইড কম্পিউটেশনের মাধ্যমে হুবহু একই ফলাফল পাবেন।

### আর্কিটেকচার ফ্লোচার্ট:

```mermaid
flowchart TD
    subgraph Client["Frontend (React 18 + Vite + Tailwind)"]
        Cam["Webcam Video Stream"]
        MP["MediaPipe FaceLandmarker (Wasm)"]
        Eng["Attention Engine (10 FPS)"]
        Rec["Session Recorder (10s Buckets)"]
        
        Cam --> MP --> Eng --> Rec
        
        subgraph DataRouting["Unified Analytics Hook (useAnalytics)"]
            AuthCheck{"Is Authenticated?"}
            GuestComp["Pure Local Analytics (pureAnalytics)"]
            APIFetch["Analytics API Client (REST API)"]
        end
        
        Rec --> IDB[("IndexedDB Local Store")]
        IDB --> GuestComp
        
        AuthCheck -- "Guest Mode" --> GuestComp
        AuthCheck -- "Logged In" --> APIFetch
        
        subgraph VisualCockpit["Lazy-Loaded Dashboard Components"]
            KPIs["KPI Cards + Goal Ring"]
            Trend["Daily Trend (Recharts)"]
            Donut["Attention State Donut"]
            Heatmaps["7x24 & 26-Week Heatmaps"]
            InsightsView["Deterministic Insight Cards"]
            TimelineStrip["Interactive 10s Timeline Strip"]
        end
        
        GuestComp --> VisualCockpit
        APIFetch --> VisualCockpit
    end

    subgraph Backend["Django REST Framework Backend"]
        REST["11 Analytics Endpoints (/api/v1/analytics/)"]
        Service["AnalyticsService & User-Scoped Queries"]
        RulesEngine["Deterministic Insights Engine"]
        DB[("SQLite / PostgreSQL Database")]
        
        APIFetch <-->|JSON Only| REST
        REST --> Service
        Service --> RulesEngine
        Service <--> DB
    end
```

### প্রধান নীতি ও প্রাইভেসি গ্যারান্টি:
- **Zero Video / Frames Sent:** কোনো ভিডিও, ফ্রেম বা ফেস মেশ ল্যান্ডমার্ক কখনোই সার্ভারে পাঠানো হয় না।
- **Deterministic Rules Only:** ইনসাইট তৈরির জন্য কোনো বাহ্যিক LLM বা পেইড API কল করা হয় না। শতভাগ গাণিতিক ও নিয়ম-ভিত্তিক অ্যালগরিদম ব্যবহৃত হয়।
- **Code Splitting:** লাইভ সেশনের পারফরম্যান্স হালকা রাখতে `DashboardPage`, `SessionDetailPage`, এবং `WeeklyReportPage` ডায়নামিক `React.lazy()` এবং `Suspense` এর মাধ্যমে বিভক্ত করা হয়েছে। লাইভ স্ক্রিনের বান্ডেলে `recharts` লোড হয় না।

---

## ২. গাণিতিক সংজ্ঞা ও মেট্রিক ফর্মুলা (Mathematical Definitions & Formulas)

অ্যানালিটিক্স ড্যাশবোর্ডে ভুল সিদ্ধান্ত রোধ করতে কঠোর গাণিতিক নিয়মাবলী অনুসরণ করা হয়:

### ক) স্টাডি টাইম ও ফোকাসড টাইম
$$\text{study\_seconds} = \text{duration\_seconds}$$
$$\text{focused\_time} = \text{focused\_seconds} + \text{reading\_seconds}$$

### খ) ওয়েটেড ফোকাস স্কোর (Weighted Focus Score)
যেকোনো নির্দিষ্ট সময়কালের সার্বিক ফোকাস স্কোর কখনোই প্রতিটি সেশনের স্কোরের সাধারণ গড় ($\text{mean}$) হবে না। স্বল্প সময়ের সেশন (যেমন ৩ মিনিটের ১০০% সেশন) যাতে দীর্ঘ সেশনকে বিকৃত না করে, সেজন্য ওয়েটেড অনুপাত ব্যবহার করা হয়:

$$\text{Weighted Focus Score} = \left( \frac{\sum \text{focused\_time}}{\sum \text{study\_seconds}} \right) \times 100$$

> [!CAUTION]
> **কেন সাধারণ গড় করা যাবে না?**  
> ধরুন শিক্ষার্থী সকালে ১০ মিনিটে ১০ মিনিট ফোকাসড ছিলেন (স্কোর ১০০%), এবং রাতে ৬০ মিনিটে মাত্র ২০ মিনিট ফোকাসড ছিলেন (স্কোর ৩৩.৩%)।  
> - সাধারণ গড়: $(100 + 33.3) / 2 = 66.7\%$ (যা সম্পূর্ণ বিভ্রান্তিকর!)  
> - প্রকৃত ওয়েটেড স্কোর: $(10 + 20) / (10 + 60) \times 100 = 30 / 70 \times 100 = 42.9\%$  
> FocusMate AI ক্লায়েন্ট ও সার্ভার উভয় স্থানেই এই কঠোর ওয়েটেড সূত্র নিশ্চিত করে।

### গ) পারক্লস (PERCLOS)
$$\text{PERCLOS} = \left( \frac{\text{চোখ বন্ধ থাকার ফ্রেম সংখ্যা}}{\text{স্লাইডিং উইন্ডোর মোট ফ্রেম সংখ্যা}} \right) \times 100$$
৬০ সেকেন্ডের উইন্ডোতে পারক্লস ১৫% ছাড়িয়ে গেলে তন্দ্রার প্রারম্ভিক সংকেত এবং ৩০% ছাড়ালে অ্যালার্ট সক্রিয় হয়।

### ঘ) ন্যূনতম ডেটার শর্ত (Minimum Data Rules)
- যেকোনো রেঞ্জে অন্তত ৩টি সেশন বা ৩০ মিনিট (১৮০০ সেকেন্ড) না থাকলে চার্টের পরিবর্তে উৎসাহব্যঞ্জক এম্পটি স্টেট (`EmptyState`) দেখানো হয়।
- ২৪ ঘণ্টার সেরা সময় বের করতে যেসব ঘণ্টায় মোট পড়ার সময় ১০ মিনিটের কম, সেগুলোকে ধূসর ('no data') হিসেবে গণ্য করা হয় এবং সেরা ঘণ্টা নির্ধারণে বাদ দেওয়া হয়।
- অটোমেটিক ইনসাইটের জন্য অন্তত ৫টি সেশন এবং ৩টি পৃথক দিনের ডেটা বাধ্যতামূলক।

---

## ৩. টাইমলাইন বাকেট ও মিডনাইট স্প্লিট (Timeline Buckets & Midnight Splitting)

প্রতিটি সেশনের বিস্তারিত মেমোরি `timeline` স্ট্রিং-এ সংকুচিত আকারে সংরক্ষিত থাকে। প্রতিটি ক্যারেক্টার হলো একটি ১০-সেকেন্ডের সময়সীমা (Bucket)।

### বাকেট ক্যারেক্টার কোড:
- `F`: Focused (গভীর মনোযোগ)
- `R`: Reading (বই পড়া বা খাতায় লেখার মোড)
- `D`: Distracted (অন্যমনস্ক বা মুখ ঘোরানো)
- `Z`: Drowsy (তন্দ্রাচ্ছন্নতা বা চোখ বন্ধ)
- `A`: Away (ক্যামেরার সামনে কেউ নেই)

### মধ্যরাতের সেশন বিভাজন (Local Midnight Splitting Worked Example):
যদি কোনো শিক্ষার্থী রাত ১১:৫০ থেকে রাত ১২:৩০ পর্যন্ত একটানা ৪০ মিনিট (২৪০টি বাকেট) পড়াশোনা করেন:
1. শুরু: `2026-05-12T23:50:00+06:00` (Asia/Dhaka)
2. প্রথম ১০ মিনিটে (৬০টি বাকেট) স্থানীয় তারিখ `2026-05-12` এবং ঘণ্টা `23`।
3. অবশিষ্ট ৩০ মিনিটে (১৮০টি বাকেট) স্থানীয় তারিখ `2026-05-13` এবং ঘণ্টা `00`।
4. আমাদের বাকেট ডিস্ট্রিবিউটর অ্যালগরিদম প্রতিটি বাকেটকে `started_at + i * 10s` সূত্রের সাহায্যে শিক্ষার্থীর স্থানীয় টাইমজোনে কনভার্ট করে।
5. ফলে ১২ মে তারিখ পাবে ১০ মিনিট এবং ১৩ মে তারিখ পাবে ৩০ মিনিট। সেশনের শুরুর টাইমস্ট্যাম্প ধরে পুরো সেশনকে এক দিনে ফেলে দেওয়া হয় না।

---

## ৪. এন্ডপয়েন্ট রেফারেন্স (REST API Endpoints Reference)

সবগুলো এন্ডপয়েন্ট `/api/v1/analytics/` পাথে অবস্থিত এবং JWT অথেন্টিকেশনের অধীনে সংরক্ষিত।

| এন্ডপয়েন্ট | মেথড | কুয়েরি প্যারামিটার | রেসপন্স সারসংক্ষেপ |
| :--- | :--- | :--- | :--- |
| `overview/` | `GET` | `?range=30d&subject=1` | মোট সময়কাল, ওয়েটেড স্কোর, সেশন সংখ্যা, স্ট্রিক, ডেল্টা তুলনা |
| `daily/` | `GET` | `?range=30d&subject=1` | প্রতিদিনের তারিখভিত্তিক পড়ার সময়, ফোকাস স্কোর ও লক্ষ্য পূরণ |
| `state-split/` | `GET` | `?range=30d&subject=1` | Focused, Reading, Distracted, Drowsy, Away সেকেন্ডের বণ্টন |
| `hourly/` | `GET` | `?range=30d&subject=1` | ২৪ ঘণ্টার পড়ার পরিমাণ, স্কোর, এবং শীর্ষ ৩টি সেরা/খারাপ উইন্ডো |
| `weekday-hour/` | `GET` | `?range=30d&subject=1` | ৭×২৪ (১৬৮ সেল) মেট্রিক্স গ্রিড (স্টাডি সেকেন্ড ও ফোকাস স্কোর) |
| `heatmap/` | `GET` | — | ২৬ সপ্তাহের (১৮২ দিন) ক্যালেন্ডার, ৫টি কোয়ান্টাইল লেভেল ও গোল ফ্ল্যাগ |
| `subjects/` | `GET` | `?range=30d` | বিষয়ভিত্তিক সময়, ওয়েটেড ফোকাস স্কোর ও সেশন সংখ্যার তালিকা |
| `duration-buckets/`| `GET`| `?range=30d&subject=1` | ৫টি দৈর্ঘ্যের বাকেট (<15m, 15-30m, 30-60m, 60-90m, >90m) |
| `session/<id>/timeline/`| `GET`| `id` (UUID) | ডিকোড করা সেগমেন্ট, ইভেন্ট পিন ও ৩টি অটোমেটিক মোমেন্ট |
| `insights/` | `GET` | `?range=30d&subject=1` | সর্বোচ্চ ৫টি বাছাইকৃত রুল-বেসড ইনসাইট ও সুপারিশ |
| `weekly-report/` | `GET` | `?week=2026-W20` | ৭ দিনের এক্সিকিউটিভ সারাংশ, ডেল্টা, লক্ষ্য ডট ও প্রিন্ট মেটাডেটা |

---

## ৫. ডিটারমিনিস্টিক রুল-বেসড ইনসাইটস ইঞ্জিন (Rule-Based Insights Engine)

শিক্ষার্থীর অভ্যাস বিশ্লেষণ করতে কোনো জটিল ব্ল্যাক-বক্স মডেল নয়, বরং স্বচ্ছ গাণিতিক রুল প্রয়োগ করা হয়:

```mermaid
flowchart LR
    Metrics["Aggregated Study Metrics"] --> Engine{"Deterministic Rules Evaluator"}
    
    Engine --> R1["BEST_FOCUS_WINDOW (Peak Hour)"]
    Engine --> R2["LOW_ENERGY_WINDOW (Fatigue Dip)"]
    Engine --> R3["SUBJECT_FOCUS_GAP (Gap >= 15%)"]
    Engine --> R4["SWEET_SPOT_LENGTH (Optimal Duration)"]
    Engine --> R5["LONG_SESSION_FATIGUE (Drop in >60m)"]
    Engine --> R6["IMPROVING / DECLINING (Trend Delta)"]
    Engine --> R7["MICROSLEEP_WARNING / YAWN_SPIKE"]
    
    R1 & R2 & R3 & R4 & R5 & R6 & R7 --> Sorter["Sort by Priority & Confidence"]
    Sorter --> Top5["Cap at Top 5 Most Actionable Insights"]
```

### রুল তালিকা ও ট্রিগার শর্ত:
1. `BEST_FOCUS_WINDOW` (Priority 95): দিনের কোনো ১-৩ ঘণ্টার উইন্ডোর স্কোর গড়ের চেয়ে অন্তত ৮% বেশি হলে।
2. `LOW_ENERGY_WINDOW` (Priority 90): কোনো উইন্ডোতে তন্দ্রার অনুপাত স্বাভাবিকের চেয়ে ২৫% বেশি হলে।
3. `SUBJECT_FOCUS_GAP` (Priority 85): দুটি প্রধান বিষয়ের মধ্যে ফোকাস স্কোরের পার্থক্য ১৫% বা তার বেশি হলে।
4. `SWEET_SPOT_LENGTH` (Priority 80): যে সেশন লেন্থ বাকেটে স্কোর সর্বোচ্চ থাকে।
5. `LONG_SESSION_FATIGUE` (Priority 75): ৬০ মিনিটের বেশি সেশনে স্কোর ১০% বা বেশি কমে গেলে।
6. `MICROSLEEP_WARNING` (Priority 70): সেশনগুলোতে মাইক্রোস্লিপের ঘটনা বৃদ্ধি পেলে।
7. `IMPROVING` / `DECLINING` (Priority 65): পূর্ববর্তী সময়ের চেয়ে স্কোর ৫%+ বৃদ্ধি বা হ্রাস পেলে।
8. `CONSISTENCY_HIGH` / `LOW` (Priority 60): সক্রিয় পড়ার দিনের শতকরা হার ৭০%+ বা ৩৫% এর কম হলে।

---

## ৬. হিটম্যাপ কোয়ানটাইল ও ক্যালেন্ডার ম্যাট্রিক্স (Heatmap Quantiles & Matrix)

২৬-সপ্তাহের (১৮২ দিন) ক্যালেন্ডারে শিক্ষার্থীর পড়াশোনার ঘনত্ব সমানভাবে বিন্যস্ত করতে **কোয়ান্টাইল স্কেল (Quantiles)** ব্যবহৃত হয়:

- **Level 0 (Dark Slate `#1e293b`):** ০ মিনিট (পড়া হয়নি)।
- **Level 1 (Cyan 700 `#0e7490`):** ১ মিনিট থেকে ২৫তম পার্সেন্টাইল ($Q_1$)।
- **Level 2 (Cyan 500 `#06b6d4`):** ২৫তম পার্সেন্টাইল থেকে ৫০তম পার্সেন্টাইল ($Q_2$ / মিডিয়ান)।
- **Level 3 (Emerald 600 `#059669`):** ৫০তম পার্সেন্টাইল থেকে ৭৫তম পার্সেন্টাইল ($Q_3$)।
- **Level 4 (Emerald 500 `#10b981`):** ৭৫তম পার্সেন্টাইল বা তার বেশি ($Q_4$ / সর্বোচ্চ স্টাডি ডে)।

প্রতিটি সেলে মাউস হোভার করলে তারিখ, পড়ার সময়কাল ও ফোকাস স্কোর প্রদর্শিত হয়। যেসব দিনে দৈনিক লক্ষ্য অর্জিত হয়েছে, সেগুলোর কেন্দ্রে উজ্জ্বল গোল চিহ্ন (Target Dot) থাকে।

---

## ৭. নতুন চার্ট ও ইনসাইট যোগ করার চেকলিস্ট (Developer Checklist)

ভবিষ্যতে নতুন অ্যানালিটিক্স চার্ট বা নিয়ম যোগ করার সময় নিচের ধাপগুলো নিশ্চিত করুন:

- [ ] **Backend Service:** `backend/analytics/services.py`-এ মেথড লিখুন এবং ইউজার স্কোপিং (`user=self.user`) নিশ্চিত করুন।
- [ ] **REST View & URL:** `backend/analytics/views.py` এবং `urls.py`-এ এন্ডপয়েন্ট রেজিস্টার করুন।
- [ ] **Frontend Pure Parity:** `frontend/src/lib/analytics/index.js`-এ ক্লায়েন্ট-সাইড মেথড যোগ করুন যাতে গেস্ট মোডেও কাজ করে।
- [ ] **Parity Fixture Test:** `shared_fixtures/analytics_parity_fixture.json`-এ প্রত্যাশিত আউটপুট যোগ করে ব্যাকএন্ড ও ফ্রন্টএন্ড উভয় টেস্ট চালান।
- [ ] **Bilingual Templates:** `frontend/src/i18n/insights.js`-এ বাংলা ও ইংরেজি উভয় ভাষার বিবরণ যুক্ত করুন।
- [ ] **Empty State Handling:** ডেটা অপ্রতুল থাকলে ইউআই যেন ক্র্যাশ না করে বরং মার্জিত এম্পটি স্টেট দেখায়।

---

## ৮. টেস্ট ও ডেমো ডেটা গাইড (Testing & Demo Verification)

### ডেমো ডেটা সিডিং:
ব্যাকএন্ডে ৬০ দিনের বাস্তবসম্মত ও প্যাটার্নযুক্ত ডেটা প্রস্তুত রয়েছে:
```bash
python backend/manage.py seed_demo
```
লগইন তথ্য:
- **ইমেইল:** `demo@focusmate.local`
- **পাসওয়ার্ড:** `DemoPass123!`

### প্ল্যান্টেড প্যাটার্নসমূহ:
1. **সকাল ৮টা – ১১টা:** সর্বোচ্চ মনোযোগের উইন্ডো (গড় স্কোর ৮৫%+)।
2. **বিকেল ৩টা – ৬টা:** তন্দ্রাচ্ছন্নতা ও কম শক্তির উইন্ডো (হাই ও পারক্লস বৃদ্ধি)।
3. **গণিত (Mathematics):** অপেক্ষাকৃত দুর্বল ফোকাস (৬১%) বনাম **পদার্থবিজ্ঞান (Physics):** শক্তিশালী ফোকাস (৮৩%)।
4. **Sweet Spot:** ২৫ – ৪৫ মিনিটের সেশনগুলোতে সর্বোচ্চ দক্ষতা।

### টেস্ট কমান্ডসমূহ:
```bash
# ব্যাকএন্ড টেস্ট (৩২টি টেস্ট)
python backend/manage.py test accounts studies analytics core

# ফ্রন্টএন্ড টেস্ট (৭৭টি টেস্ট)
cd frontend
npm run test

# প্রোডাকশন বিল্ড যাচাই (Code-Splitting ভেরিফিকেশন)
cd frontend
npm run build
```

---

## ৯. সাধারণ সমস্যা ও সমাধান (Troubleshooting & Fixes)

| সমস্যা | সম্ভাব্য কারণ | স্থায়ী সমাধান |
| :--- | :--- | :--- |
| **মধ্যরাতের সেশন ভুল দিনে দেখাচ্ছে** | UTC টাইমস্ট্যাম্পকে স্থানীয় সময় না করে সেশনের শুরু ধরে গ্রুপ করা | `distribute_session_buckets` ব্যবহার করে প্রতি ১০ সেকেন্ডের বাকেট লোকাল টাইমজোনে ফেলুন। |
| **ফোকাস স্কোর অস্বাভাবিক বেশি/কম** | সেশনভিত্তিক স্কোরের সাধারণ গড় করা হয়েছে | ওয়েটেড ফর্মুলা ($\sum \text{focused} / \sum \text{study} \times 100$) প্রয়োগ করুন। |
| **ভিডিও চালু হতে দেরি বা ল্যাগ** | ভারী অ্যানালিটিক্স লাইব্রেরি মূল বান্ডেলে লোড হওয়া | `React.lazy()` ব্যবহার করে ড্যাশবোর্ড পেজকে পৃথক চাঙ্কে রূপান্তর করুন। |
| **গেস্ট মোডে কোনো ডেটা নেই** | IndexedDB সিঙ্ক ইনিশিয়ালাইজ হয়নি | `useSync` হুকের `getGuestSessions` কল করে নিশ্চিত করুন। |

---

## ১০. মডিউল ৫ রোডম্যাপ (Module 5 Preview)

মডিউল ৪ সফলভাবে সমাপ্ত হওয়ার পর পরবর্তী মডিউলে যা যুক্ত হতে যাচ্ছে:
- 🍅 **Smart Pomodoro Integration:** ক্যামেরার ক্লান্তি শনাক্তকরণের ওপর ভিত্তি করে ডায়নামিক ব্রেক সাজেস্টকারী পোমোডোরো টাইমার।
- 🏆 **Gamification & Habit Streaks:** স্টাডি লেভেল, এক্সপি (XP), ব্যাজ এবং একটানা পড়ার অভ্যাস বজায় রাখার স্ট্রিক সিস্টেম।
- 🤖 **On-Device LLM Study Coach:** শিক্ষার্থীর অতীতের ডেটা বিশ্লেষণ করে প্রতিদিন পড়ার সময় ব্যক্তিগত অনুপ্রেরণামূলক টিপস প্রদানকারী ইন্টেলিজেন্ট স্টাডি বাডি।
