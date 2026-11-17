# FocusMate AI - প্রোডাকশন ডিপ্লয়মেন্ট গাইড (Production Deployment Guide)

এই গাইডে ফোকাসমেট এআই (FocusMate AI) সিস্টেমটি প্রোডাকশন পরিবেশে (Render এবং Vercel) নিরাপদে ও সফলভাবে ডিপ্লয় করার সম্পূর্ণ ধাপগুলো বাংলায় ব্যাখ্যা করা হয়েছে।

---

## ১. আর্কিটেকচার সারসংক্ষেপ

- **ফ্রন্টএন্ড (Frontend):** Vercel (React + Vite SPA + Service Worker PWA + স্ট্রিক্ট CSP সিকিউরিটি হেডার)
- **ব্যাকএন্ড (Backend):** Render Web Service (Django + DRF + WhiteNoise + Gunicorn)
- **ডাটাবেস (Database):** Render Managed PostgreSQL 16
- **ক্যাশ ও রেট লিমিট (Cache & Throttling):** Render Managed Redis 7
- **মেইল সার্ভিস (Transactional Emails):** SendGrid / Mailgun / AWS SES (বা লোকাল টেস্টিংয়ের জন্য Mailpit)

---

## ২. ব্যাকএন্ড ডিপ্লয়মেন্ট (Render.com)

ফোকাসমেট এআই ব্যাকএন্ডের জন্য রুট ডিরেক্টরিতে একটি সম্পূর্ণ `render.yaml` ব্লুপ্রিন্ট কনফিগার করা আছে।

### ধাপ ১: Render-এ ব্লুপ্রিন্ট কানেক্ট করা
1. Render ড্যাশবোর্ডে গিয়ে **Blueprints** সিলেক্ট করুন।
2. গিটহাব রিপোজিটরি (`FocusMateAI`) নির্বাচন করুন।
3. Render স্বয়ংক্রিয়ভাবে `render.yaml` থেকে নিচের সার্ভিসগুলো প্রোভিশন করবে:
   - `focusmate-backend` (Web Service)
   - `focusmate-postgres` (PostgreSQL Database)
   - `focusmate-redis` (Redis Instance)
   - `focusmate-cron` (Scheduled Maintenance Jobs)

### ধাপ ২: ব্যাকএন্ড এনভায়রনমেন্ট ভেরিয়েবল (Environment Variables)

Render ড্যাশবোর্ডে `focusmate-production-secrets` এনভায়রনমেন্ট গ্রুপে নিচের ভেরিয়েবলগুলো সেট করুন:

```ini
DJANGO_ENV=prod
SECRET_KEY=আপনার-গোপন-৩২-অক্ষরের-উৎপাদন-কী-যাতে-বিশেষ-চিহ্ন-থাকবে
ALLOWED_HOSTS=api.yourdomain.com,focusmate-backend.onrender.com
FRONTEND_URL=https://focusmate.ai
CORS_ALLOWED_ORIGINS=https://focusmate.ai,https://www.focusmate.ai

# Database (Render অটো-প্রোভিশন করে DATABASE_URL সেট করবে)
DATABASE_URL=postgresql://user:pass@host:5432/dbname

# Redis (Render অটো-প্রোভিশন করে REDIS_URL সেট করবে)
REDIS_URL=rediss://default:pass@host:6379

# Email SMTP Settings (পাসওয়ার্ড রিসেট ও ভেরিফিকেশন ইমেইল পাঠানোর জন্য)
EMAIL_HOST=smtp.sendgrid.net
EMAIL_PORT=587
EMAIL_HOST_USER=apikey
EMAIL_HOST_PASSWORD=your-sendgrid-api-key
EMAIL_USE_TLS=True
DEFAULT_FROM_EMAIL=FocusMate AI <noreply@focusmate.ai>

# JWT Token Expiry
JWT_ACCESS_MINUTES=15
JWT_REFRESH_DAYS=14
```

### ধাপ ৩: মাইগ্রেশন ও প্রাথমিক চেক
বিল্ড কমান্ড স্বয়ংক্রিয়ভাবে রান করবে:
```bash
pip install -r backend/requirements.txt
python backend/manage.py migrate --noinput
python backend/manage.py collectstatic --noinput
python backend/manage.py check --deploy --settings=config.settings.prod
```

---

## ৩. ফ্রন্টএন্ড ডিপ্লয়মেন্ট (Vercel)

ফ্রন্টএন্ডের জন্য `frontend/vercel.json` ফাইলে সম্পূর্ণ কনফিগারেশন, রিরাইট রুলস এবং স্ট্রিক্ট সিকিউরিটি হেডার্স দেওয়া আছে।

### ধাপ ১: Vercel-এ প্রজেক্ট ইম্পোর্ট করা
1. [Vercel Dashboard](https://vercel.com/)-এ গিয়ে **Add New Project** ক্লিক করুন।
2. রিপোজিটরি সিলেক্ট করে **Root Directory** হিসেবে `frontend` ফোল্ডার নির্বাচন করুন।
3. **Framework Preset:** Vite।
4. **Build Command:** `npm run build`
5. **Output Directory:** `dist`

### ধাপ ২: ফ্রন্টএন্ড এনভায়রনমেন্ট ভেরিয়েবল
```ini
VITE_API_URL=https://api.yourdomain.com
VITE_WS_URL=wss://api.yourdomain.com
VITE_REQUIRE_LEGAL=1
```
> **টিপ:** `VITE_REQUIRE_LEGAL=1` দিলে প্রোডাকশন বিল্ডে লিগ্যাল পেজের প্লেসহোল্ডার থাকলে বিল্ড ফেইল করবে, যা রিয়েল কোম্পানির তথ্য ভেরিফাই করতে সাহায্য করে।

---

## ৪. প্রোডাকশন ড্রিল ও ভেরিফিকেশন

ডিপ্লয়মেন্ট সম্পন্ন হওয়ার পর নিচের টেস্টগুলো চালিয়ে প্রোডাকশন প্রস্তুতি যাচাই করুন:

1. **লাইভনেস ও রেডিনেস চেক:**
   ```bash
   curl -I https://api.yourdomain.com/api/health/
   curl -s https://api.yourdomain.com/api/ready/ | jq
   curl -s https://api.yourdomain.com/api/version/ | jq
   ```
   রেসপন্সে `status: ok` এবং `ready: true` দেখতে হবে।

2. **সিকিউরিটি হেডার যাচাই:**
   ```bash
   node scripts/check_headers.mjs
   ```

3. **রেস্ট এপিআই স্মোক টেস্ট:**
   ```bash
   node scripts/loadtest/rest_smoke.mjs --url https://api.yourdomain.com --concurrency 10 --requests 100
   ```

4. **ওয়েবসকেট লাইভ রুম টেস্ট:**
   ```bash
   node scripts/loadtest/ws_load.mjs --url wss://api.yourdomain.com/ws/live/room-test/ --clients 20
   ```

---

## ৫. ডোমেন ও এসএসএল (Custom Domain & SSL)

1. আপনার ডোমেন প্রোভাইডার (Cloudflare, Namecheap ইত্যাদি) থেকে:
   - `focusmate.ai` -> Vercel CNAME (`cname.vercel-dns.com`)
   - `api.focusmate.ai` -> Render Web Service CNAME
2. SSL সার্টিফিকেট Vercel এবং Render উভয়েই Let's Encrypt-এর মাধ্যমে স্বয়ংক্রিয়ভাবে প্রোভিশন ও রিনিউ করে।
3. ডোমেন অ্যাক্টিভ হওয়ার পর `ALLOWED_HOSTS` এবং `CORS_ALLOWED_ORIGINS`-এ কাস্টম ডোমেন যুক্ত আছে কি না নিশ্চিত করুন।
