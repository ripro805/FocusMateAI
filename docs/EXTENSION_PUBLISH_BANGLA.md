# FocusMate Companion - ক্রোম ও এজ ওয়েব স্টোরে প্রকাশনা নির্দেশিকা (Publishing Guide)

---

## ১. ভূমিকা

FocusMate Companion এক্সটেনশনটি তৈরি করা হয়েছে Manifest V3 স্পেসিফিকেশনে। এই নির্দেশিকাটি অনুসরণ করে এক্সটেনশনটি Google Chrome Web Store এবং Microsoft Edge Add-ons স্টোরে সফলভাবে জমা দেওয়া যাবে।

---

## ২. প্যাকেজিং ও বিল্ড প্রস্তুতি (Packaging for Release)

### ধাপ ১: আইকন যাচাই
`extension/icons/` ফোল্ডারে নিম্নলিখিত ৩টি আকারের পিএনজি (PNG) ফাইল উপস্থিত রয়েছে:
- `icon16.png` (16x16 px)
- `icon48.png` (48x48 px)
- `icon128.png` (128x128 px)

### ধাপ ২: জিপ (ZIP) প্যাকেজ তৈরি
রিলিজ জিপ ফাইলের ভেতরে শুধুমাত্র এক্সটেনশনের রুট ডিরেক্টরির ফাইলগুলো থাকবে (`test/` বা নোড মডিউল বাদে)।
পাওয়ারশেল কমান্ড:
```powershell
Compress-Archive -Path extension\manifest.json, extension\icons, extension\_locales, extension\src -DestinationPath extension-v1.0.0.zip -Force
```

---

## ৩. Chrome Web Store ডেভেলপার ড্যাশবোর্ড ফর্ম পূরণ

### পারমিশন জাস্টিফিকেশন (Permissions Justification):
গুগল ওয়েব স্টোর রিভিউয়ারদের জন্য নিচের মতো সুনির্দিষ্ট কারণ উল্লেখ করতে হবে:

1. **`storage`:**
   - *Justification:* Used exclusively to store user category preferences, ignore list, and numerical session counters locally on the user's device. No data is transmitted externally.
2. **`alarms`:**
   - *Justification:* Used to trigger a 1-second interval ticker for study session accounting and gap-clamping.
3. **`idle`:**
   - *Justification:* Used to detect when the user is away or the device is locked, pausing off-task counters and preventing false alerts.
4. **`tabs`:**
   - *Justification:* Used solely to inspect the active tab's hostname in order to categorize study vs. off-task domains locally during active study sessions. Full URLs, history, and page contents are never accessed or stored.
5. **`notifications` (Optional):**
   - *Justification:* Used to provide gentle, non-punitive notifications when the student browses an off-task website for more than 30 seconds during an active study session.

---

## ৪. প্রাইভেসি পলিসি ডিসক্লোজার (Privacy Practices Tab)

গুগল ওয়েব স্টোরে নিম্নলিখিত অপশনগুলো নির্বাচন করতে হবে:
- **Single Purpose:** "Help students track study vs off-task website categories during FocusMate AI study sessions."
- **Data Collection:**
  - *Web History:* Select **NO**. (We do NOT collect web history. Only active tab domain eTLD+1 is inspected locally).
  - *Personal Information:* Select **NO**.
  - *User Activity:* Select **NO**.
- **Certification:**
  - Check the box: *"I confirm that my extension complies with the Limited Use policy."*
  - Check the box: *"Data is not sold to third parties, used for unrelated purposes, or used for lending/credit evaluation."*

---

## ৫. স্থানীয়ভাবে আনপ্যাকড এক্সটেনশন পরীক্ষা (Developer Mode Testing)

যেকোনো ক্রোম বা এজ ব্রাউজারে ডেভেলপার মোডে এক্সটেনশনটি ইনস্টল করে সরাসরি পরীক্ষা করা যায়:
1. ক্রোম ব্রাউজারে `chrome://extensions` ওপেন করুন (এজ ব্রাউজারে `edge://extensions`)।
2. ওপরের ডানদিকের **Developer mode** টগলটি অন করুন।
3. **Load unpacked** বাটনে ক্লিক করুন।
4. FocusMate AI প্রজেক্টের `extension` ফোল্ডারটি সিলেক্ট করুন।
5. এক্সটেনশনটি সফলভাবে লোড হবে এবং FocusMate AI ওয়েব অ্যাপ্লিকেশনের সাথে স্বয়ংক্রিয়ভাবে হ্যান্ডশেক সম্পন্ন করবে।
