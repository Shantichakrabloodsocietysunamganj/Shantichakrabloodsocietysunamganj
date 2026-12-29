# শান্তিচক্র রক্তদান সমিতি — Shantichakra Blood Society

সুনামগঞ্জের স্বেচ্ছাসেবী রক্তদান নেটওয়ার্কের অফিসিয়াল ওয়েবসাইট। Next.js (App Router), Supabase, Tailwind CSS ও Cloudinary দিয়ে তৈরি।

---

## ✨ ফিচার

- **হোমপেজ** — মিশন, লাইভ পরিসংখ্যান, কাজের পদ্ধতি, জরুরি অনুরোধ
- **রক্তদাতা খুঁজুন** — রক্তের গ্রুপ, উপজেলা, নাম দিয়ে লাইভ সার্চ
- **রক্তদাতা নিবন্ধন** — গোপনীয়তার পছন্দসহ রেজিস্ট্রেশন ফর্ম; পাবলিক ফর্মে ছবি সংগ্রহ করা হয় না
- **রক্তের অনুরোধ** — জরুরি রক্তের প্রয়োজন পোস্ট করার ফর্ম; কোনো admin approval ছাড়াই সাথে সাথে লাইভ
- **অনুরোধকারী ফলো-আপ** — যে ব্রাউজার থেকে অনুরোধ করা হয় শুধু সেখানেই নির্ধারিত সময়ে “রক্ত পেয়েছেন?” নোটিশ আসে। “পেয়েছি” দিলে অনুরোধ সম্পন্ন হয়, “এখনো পাইনি” দিলে লাইভ থাকে এবং ২৪ ঘণ্টা পরে আবার জানায়। বিদ্যমান Supabase project-এ একবার `supabase/requester-followup.sql` চালাতে হবে।
- **জরুরি অনুরোধ তালিকা** — গ্রুপ অনুযায়ী ফিল্টারযোগ্য
- **🔴 রক্তপ্রার্থী নিরাপদ live feed** (`/blood-seekers`) — রক্তের অনুরোধগুলো কার্ডে দেখা যায়; privacy-safe `public_blood_requests` projection থেকে তালিকা প্রতি ৪৫ সেকেন্ডে refresh হয় এবং tab-এ ফিরলে আবার লোড হয়। নতুন অনুরোধে UI highlight ও alert দেখায়।
  > 🔐 Privacy: raw `blood_requests`/`donors` table Realtime ইচ্ছাকৃতভাবে বন্ধ। `supabase/enable-realtime.sql` deprecated—production-এ চালাবেন না; এটি raw private columns প্রকাশ করতে পারে।
- **রক্তদানের যোগ্যতা যাচাই** (`/eligibility`) — বয়স, ওজন, শেষ রক্তদান ও স্বাস্থ্য প্রশ্নের মাধ্যমে ইন্টার‍্যাক্টিভ যোগ্যতা কুইজ (পরবর্তী যোগ্য তারিখসহ)
- **সেবা হাব** (`/services`) — সব পাবলিক সেবা এক জায়গায়, সার্চ ও ক্যাটাগরি ফিল্টারসহ
- **রক্ত সামঞ্জস্যতা** (`/compatibility`) — গ্রুপ বেছে নিলে কাকে দিতে/কার কাছ থেকে নিতে পারেন, পূর্ণ সারণি ও মিলিয়ে দাতা খোঁজা
- **রক্তদান গাইড** (`/guide`) — আগে/দিনে/পরে চেকলিস্ট, খাবার নির্দেশনা ও পরবর্তী যোগ্য তারিখ ক্যালকুলেটর
- **অনুরোধ ট্র্যাক** (`/track`) — রোগীর নাম, হাসপাতাল বা আইডি দিয়ে স্ট্যাটাস (ফোন নম্বর সার্চযোগ্য নয়)
- **SOS শেয়ার** (`/sos`) — WhatsApp / SMS / Facebook-এর জন্য প্রস্তুত জরুরি বার্তা
- **দ্রুত সহায়তা উইজার্ড** (`/match`) — ৩টি প্রশ্নে সঠিক সেবায় পৌঁছানো
- **কমান্ড প্যালেট** (`Ctrl+K`) — যেকোনো সেবা বা রক্তের গ্রুপ মুহূর্তে খুঁজে যাওয়া
- **জরুরি ডিরেক্টরি** (`/emergency`) — জাতীয় হটলাইন, সুনামগঞ্জ-সিলেটের হাসপাতাল ও ব্লাড ব্যাংকের নম্বর, এক-ক্লিক কল
- **আর্থিক সহযোগিতা** (`/donate`) — bKash/Nagad মেথড + QR কোড (অ্যাডমিন প্যানেল থেকে ম্যানেজ হয়)
- **ড্যাশবোর্ড কাউন্টডাউন ও ব্যাজ** — দাতার পরবর্তী রক্তদানের তারিখের কাউন্টডাউন (পুরুষ ৩ মাস / নারী ৪ মাস) এবং রক্তদানের সংখ্যা অনুযায়ী ব্যাজ (🥉🥈🥇💎)
- **শান্তি AI সহকারী (`AIAssistant`)** — চ্যাটবট, স্থানীয় ব্রাউজার ভয়েস পাওয়া গেলে TTS ও ব্রাউজার-সমর্থিত ভয়েস ইনপুট সুবিধা; ভয়েস ইনপুট ব্রাউজার সরবরাহকারীর মাধ্যমে প্রক্রিয়াকৃত হতে পারে
- **আমাদের সম্পর্কে** ও **যোগাযোগ** পেজ
- **Telegram সতর্কতা** — নতুন রক্তের অনুরোধ এলে দলের টেলিগ্রাম গ্রুপে বার্তা যায় (গ্রুপ, উপজেলা, তারিখ ও লিংক; নাম/ফোন/রোগের তথ্য যায় না)। ড্যাশবোর্ডে অ্যাডমিনের জন্য "Telegram সতর্কতা" কার্ড: শেষ পাঠানো, ব্যর্থতা ও এক-ট্যাপ পরীক্ষা বার্তা
- **কুকি-হীন ভিজিট গণনা** — `page_views` টেবিলে শুধু (দিন, পথ) অনুযায়ী কাউন্টার; কোনো IP, কুকি বা শনাক্তকারী নেই। অ্যাডমিন ড্যাশবোর্ডে "সাইটের ভিড়" কার্ড: আজ/৭ দিনের সংখ্যা, শীর্ষ পাতা ও অনুরোধ-ফর্মের রূপান্তর
- **ডিজাইন সিস্টেম** — `components/ui/`-এর একক atomics (Card, Button, ProgressSteps, Timeline, Countdown, Avatar, ShareButtons, HeroImage, TrustStrip, ReadingProgress) থেকেই সব পেজ তৈরি; লাইট/ডার্ক দুটোই একই টোকেনে
- **ব্লগ পাঠ-অভিজ্ঞতা** — পড়ার অগ্রগতি-রেখা, "পড়তে N মিনিট", লেখার শেষে শেয়ার
- সম্পূর্ণ **বাংলা** ভাষায়, মোবাইল-রেসপন্সিভ (কীবোর্ড-নেভিগেশন ও স্ক্রিন-রিডার লেবেলসহ)

> 🚀 লঞ্চ-প্রস্তুতি ও যাচাইয়ের তালিকা: [`docs/LAUNCH-CHECKLIST-2026-12-28.md`](docs/LAUNCH-CHECKLIST-2026-12-28.md)

## 🛠️ টেক স্ট্যাক

| কাজ | টুল |
|---|---|
| ফ্রন্টএন্ড | Next.js 15.5.29 (App Router) + TypeScript |
| স্টাইলিং | Tailwind CSS |
| ব্যাকএন্ড/ডেটাবেস | Supabase (PostgreSQL + Row Level Security) |
| ভ্যালিডেশন | Zod |
| ছবি হোস্টিং | Cloudinary (সার্ভার-সাইড) |

---

## 🚀 শুরু করা

### ১. ডিপেন্ডেন্সি ইনস্টল
```bash
cd frontend
npm install
```

### ২. এনভায়রনমেন্ট ভেরিয়েবল
`frontend/.env.local.example` ফাইলটি কপি করে `.env.local` বানিয়ে মান পূরণ করুন:
```bash
cp frontend/.env.local.example frontend/.env.local
```
প্রয়োজনীয় ভেরিয়েবল:
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon key
- `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` — Cloudinary (সার্ভার-সাইড)

> ⚠️ `.env.local` ফাইলটি `.gitignore`-এ যুক্ত — কখনো কমিট করবেন না।

### ৩. ডেটাবেস সেটআপ
বিদ্যমান production database-এ `schema.sql` আবার চালাবেন না। বর্তমান Supabase প্রজেক্টে Phase 4 migration প্রয়োগ করা আছে। নতুন বা আলাদা database তৈরি করলে migration-এর সঠিক ক্রম ও নিরাপত্তা নির্দেশনার জন্য [`supabase/MIGRATIONS.md`](supabase/MIGRATIONS.md) অনুসরণ করুন; কোনো migration চালানোর আগে target schema যাচাই, backup এবং rollback পরিকল্পনা করুন।

### ৪. লোকালে চালান
```bash
npm run dev
```
এরপর ব্রাউজারে `http://localhost:3000` খুলুন।

---

## 📁 প্রজেক্ট স্ট্রাকচার

```
frontend/
├── src/
│   ├── app/
│   │   ├── page.tsx              # হোমপেজ
│   │   ├── donors/               # রক্তদাতা খুঁজুন
│   │   ├── become-donor/         # নিবন্ধন ফর্ম
│   │   ├── request-blood/        # অনুরোধ ফর্ম
│   │   ├── requests/             # অনুরোধ তালিকা
│   │   ├── about/  contact/      # স্ট্যাটিক পেজ
│   │   └── api/upload/           # Cloudinary আপলোড (সার্ভার)
│   ├── components/               # পুনঃব্যবহারযোগ্য UI
│   ├── lib/supabase/             # client + server Supabase
│   └── data/                     # site.ts (সব তথ্য), constants.ts
├── supabase/schema.sql           # ডেটাবেস স্কিমা
└── .env.local                    # লোকাল সিক্রেট (git-ignored)
```

## ✏️ তথ্য পরিবর্তন

সংস্থার নাম, ফোন, ঠিকানা, প্রতিষ্ঠাতা ইত্যাদি **এক জায়গায়** এডিট করুন:
👉 `frontend/src/data/site.ts`

---

## 🔐 নিরাপত্তা নোট

- Supabase **anon key** ব্রাউজারে দেখা যায় — এটি public key; authorization অবশ্যই **Row Level Security (RLS)** দিয়ে হবে। `service_role` key কখনো client bundle বা `NEXT_PUBLIC_*` variable-এ দেবেন না।
- Public page-গুলো privacy-safe view/RPC ব্যবহার করে। Raw `donors`, `blood_requests`, `profiles`, dues ও finance tables-এর access policy/RLS অনুযায়ী সীমাবদ্ধ; public UI-তে base-table `select("*")` ব্যবহার করবেন না।
- **Cloudinary API secret** শুধু server-side environment variable-এ থাকবে; source code, docs বা browser-এ নয়। Credential rotation ও migration অবস্থা দেখতে [`DEPLOYMENT.md`](DEPLOYMENT.md) এবং [`supabase/MIGRATIONS.md`](supabase/MIGRATIONS.md) পড়ুন। চলতি অডিট, পরিকল্পনা ও পুরনো রিপোর্ট [`docs/`](docs/) ফোল্ডারে আছে।

## ☁️ ডেপ্লয় (Vercel)

1. GitHub-এ push করুন।
2. [vercel.com](https://vercel.com)-এ ইম্পোর্ট করুন।
3. Environment Variables-এ `.env.local`-এর মানগুলো যোগ করুন।
4. Deploy।

---

তৈরি ❤️ — সুনামগঞ্জের জন্য।
