# 🚀 ডিপ্লয়মেন্ট গাইড — শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ

সাইটটি **Next.js (frontend/)** + **Supabase** (ডেটাবেস, অথেনটিকেশন, RLS) দিয়ে তৈরি। উৎপাদনে (production) **Vercel**-এ ডিপ্লয় করার নির্দেশিকা নিচে।

---

## ১. পরিবেশ ভেরিয়েবল (Environment Variables)

`frontend/.env.local`-এ (ডেভে) বা Vercel-এর Environment-এ (প্রোডাকশনে) নিচেরগুলো সেট করুন:

| ভেরিয়েবল | আবশ্যক | কাজ |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase প্রজেক্টের URL (যেমন `https://xxxx.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase-এর anon/publishable key |
| `CONTACT_RATE_LIMIT_SALT` | ✅ | যোগাযোগ ফর্মের রেট-লিমিটের জন্য একটি গোপন স্ট্রিং (যেকোনো দীর্ঘ টেক্সট) |
| `CLOUDINARY_CLOUD_NAME` | ঐচ্ছিক | ছবি আপলোড (ডোনার প্রোফাইল ছবি ইত্যাদি) |
| `CLOUDINARY_API_KEY` | ঐচ্ছিক | — |
| `CLOUDINARY_API_SECRET` | ঐচ্ছিক | — |
| `GEMINI_API_KEY` | ঐচ্ছিক | AI সহকারী (সাইটের চ্যাট সহকারী) |
| `GEMINI_MODEL` | ঐচ্ছিক | যেমন `gemini-2.0-flash` |
| `OPENAI_API_KEY` | ঐচ্ছিক | AI সহকারীর বিকল্প প্রদানকারী |
| `GOOGLE_SITE_VERIFICATION` | ঐচ্ছিক | Google Search Console যাচাই |

> ⚠️ **নিরাপত্তা:** anon key-টি পাবলিক (এটা স্বাভাবিক — RLS দিয়ে ডেটা সুরক্ষিত)। তবে **service_role key কখনো ফ্রন্টএন্ডে বা কোনো পাবলিক ফাইলে দেবেন না।** `.env.local` আগে থেকেই `.gitignore`-এ আছে।

---

## ২. Supabase কনফিগারেশন (একবারই করতে হবে)

### ২.১ মোবাইল OTP-র জন্য SMS গেটওয়ে
1. [Supabase Dashboard](https://supabase.com/dashboard) → প্রজেক্ট → **Authentication → Providers → Phone (SMS)**
2. Twilio / MSG91 / Vonage-এর ক্রেডেনশিয়াল দিন (Account SID, Auth Token, Message Service ID ইত্যাদি)
3. **Phone auth চালু** করুন

> এটা ছাড়া ইমেইল+পাসওয়ার্ড লগইন চলবে, কিন্তু মোবাইল OTP কাজ করবে না।

### ২.২ ২FA (TOTP)
- **Authentication → Settings → Multi-Factor Authentication**-এ TOTP সুবিধাটি চালু আছে কিনা দেখুন (সাধারণত ডিফল্টেই চালু)।

### ২.৩ রিডাইরেক্ট URL
- **Authentication → URL Configuration**-এ Site URL হিসেবে আপনার ডোমেইন দিন (যেমন `https://shantichakrabloodsociety.org`)
- Redirect URLs-এ যোগ করুন: `https://<আপনার-ডোমেইন>/**` এবং ডেভের জন্য `http://localhost:3000/**`

### ২.৪ ডেটাবেস মাইগ্রেশন
সব টেবিল/পলিসি/ট্রিগার আমরা আগেই প্রয়োগ করেছি (প্রজেক্ট `shwtkhmaxemldmsvgvdp`)। নতুন প্রজেক্টে নিজে বানালে অর্ডারে চালান:

```
supabase/schema.sql                      ← মূল টেবিল
supabase/donor-privacy.sql               ← ফোন-গোপনীয়তা
supabase/requester-followup.sql
supabase/phase2-privacy.sql
supabase/phase2-consent-retention.sql
supabase/phase3-roles-finance.sql        ← ৭-টিয়ার রোল, চাঁদা/আর্থিক
(+ dues-sync ট্রিগার — docs/MASTER-PLAN.md-তে SQL আছে)
```

---

## ৩. Vercel-এ ডিপ্লয় (ধাপে ধাপে)

1. [vercel.com](https://vercel.com)-এ গিয়ে **GitHub দিয়ে সাইন-ইন** করুন
2. **Add New → Project** → রিপো `Shantichakrabloodsocietysunamganj/Shantichakrabloodsocietysunamganj` ইমপোর্ট করুন
3. **Root Directory** সেট করুন: `frontend`
4. **Framework Preset**: Next.js (স্বয়ংক্রিয়ভাবে শনাক্ত হবে)
5. **Environment Variables** অংশে উপরের টেবিলের আবশ্যক ৩টি (বা ইচ্ছামতো ঐচ্ছিকগুলো) যোগ করুন
6. **Deploy** চাপুন — ২–৩ মিনিটে সাইট লাইভ হবে
7. কাস্টম ডোমেইন দিতে: **Project → Settings → Domains** → আপনার ডোমেইন যোগ করে DNS রেকর্ড (A/CNAME) সেট করুন

### স্বয়ংক্রিয় ডিপ্লয়
`main` ব্রাঞ্চে মার্জ হলেই Vercel স্বয়ংক্রিয়ভাবে পুনরায় ডিপ্লয় করবে।

---

## ৪. ডিপ্লয়-পরবর্তী চেকলিস্ট

- [ ] সাইট খুলে হোমপেজ, ডোনার ডিরেক্টরি, রক্তের অনুরোধ ফর্ম দেখুন
- [ ] ইমেইল+পাসওয়ার্ড দিয়ে রেজিস্ট্রেশন/লগইন করুন
- [ ] মোবাইল OTP পরীক্ষা করুন (SMS গেটওয়ে সেট করার পর)
- [ ] `/dashboard/settings`-এ ২FA চালু করে দেখুন
- [ ] ফোন নম্বর লগইন ছাড়া দেখা যাচ্ছে কিনা যাচাই করুন (**দেখা যাওয়া উচিত না**)
- [ ] ডার্ক/লাইট থিম টগল কাজ করছে কিনা দেখুন

---

## ৫. প্রথমবার রোল প্রদান

সাইন-আপ করা ব্যবহারকারীরা ডিফল্টে `member`। পদাধিকারীদের রোল দিতে:

1. কোনো একজন প্রতিষ্ঠাতার অ্যাকাউন্ট তৈরি করুন
2. Supabase Dashboard → **SQL Editor**-এ চালান:
   ```sql
   update public.profiles set role = 'founder'
   where id = (select id from auth.users where email = 'founder@example.com');
   ```
3. এরপর তিনি লগইন করে `/dashboard/members` থেকে সবাইকে রোল দিতে পারবেন

**রোল কীগুলো:** `founder` (প্রতিষ্ঠাতা, সর্বোচ্চ ৪) • `president` (সভাপতি, ১) • `general_secretary` (সা.সম্পাদক, ১) • `moderator` (মডারেটর) • `partner_org` (সহযোগী সংগঠন) • `cashier` (ক্যাশিয়ার, ২) • `member` (সদস্য)

---

## ৬. সাধারণ সমস্যা ও সমাধান

| সমস্যা | সমাধান |
|---|---|
| মোবাইল OTP আসছে না | Supabase-এ SMS গেটওয়ে সেট আছে কিনা দেখুন (ধাপ ২.১) |
| লগইনের পর "এই পাতায় প্রবেশাধিকার নেই" | রোল এখনো `member` — ধাপ ৫ অনুযায়ী রোল দিন |
| ছবি আপলোড হচ্ছে না | Cloudinary ভেরিয়েবলগুলো সেট করা আছে কিনা দেখুন |
| ডোমেইনে OTP/লগইন রিডাইরেক্ট ব্যর্থ | Supabase-এ Redirect URLs-এ ডোমেইনটি যোগ করুন (ধাপ ২.৩) |

---

*শেষ হালনাগাদ: ২০২৬-১২-০৫ • শান্তিচক্র ব্লাড সোসাইটি, সুনামগঞ্জ ❤️*
