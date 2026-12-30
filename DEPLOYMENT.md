# ডিপ্লয়মেন্ট — শান্তিচক্র ব্লাড সোসাইটি

**সর্বশেষ যাচাই:** ২০২৬-১২-১০ (HEAD `e7ba66f`)

**প্রোডাকশন:** https://shantichakrabloodsociety.rahatahmed.site

**Vercel root directory:** `frontend`

**Function region:** `syd1` (সিডনি), `frontend/vercel.json`-এ ঠিক করা। Supabase প্রজেক্ট `ap-southeast-2` (সিডনি); ডেটাবেস অন্য অঞ্চলে গেলে এটিও বদলান।

---

## ১. কোড যাচাই (ডিপ্লয়ের আগে বাধ্যতামূলক)

```bash
cd frontend
npm ci
node --version                                   # Node 20+
./node_modules/.bin/tsc --noEmit                 # টাইপ চেক
./node_modules/.bin/vitest run                   # ২২১টি টেস্ট (২৭ ফাইল)
node ../scripts/check-release-suite.mjs          # SQL সুইটের গঠন
rm -rf .next && ./node_modules/.bin/next build
```

> অথবা একসাথে: `npm run vercel-build` — এটাই Vercel চালায় (টাইপ চেক → টেস্ট → সুইট-গঠন → বিল্ড), তাই যেকোনো একটি ফেল করলে deploy-ই হবে না।
> `next build` চালানোর আগে dev server বন্ধ রাখুন (`rm -rf .next` করলে চলমান dev server-এর cache নষ্ট হয়)।
> workflow ফাইল এখনো সক্রিয় নয় — কারণ ও চালু করার ধাপ: [`docs/ci/README.md`](docs/ci/README.md)।

### ১ক. ব্রাউজার-চালিত দুটি মাপা গেট (ঐচ্ছিক, কিন্তু রিলিজের আগে চালান)

Vercel-এর বিল্ডে ব্রাউজার নেই, তাই এই দুটি লোকালি চালাতে হয় — `next build` করার পরে, একই মেশিনে:

```bash
cd frontend
npm run test:browser   # আসল Chromium: কী-বোর্ড যাত্রা, ফর্ম-ভ্যালিডেশন, AI chunk দেরি, /services-এ axe
npm run test:a11y      # ৩২টি পাবলিক রুট × en/bn × ৩৯০px = ৬৪টি পেজে axe (WCAG A/AA/21AA)
npm run test:perf      # ২২টি রুটে LCP/CLS/TTFB — মোবাইল নেটওয়ার্ক (১.৬ Mbps, ১৫০ms RTT) + ৪× CPU
npm run test:lighthouse # ৫টি মূল রুটে Lighthouse: Performance + Accessibility + Best-Practices + SEO
```

| গেট | যা ধরে | ব্যর্থ হলে |
| --- | --- | --- |
| `test:browser` | অ্যাক্সেসিবিলিটি, কীবোর্ড-ক্রম, হাইড্রেশন-ত্রুটি, ব্যক্তিগত পাতার `noindex`/`no-store` হেডার | exit 1 |
| `test:a11y` | লেবেলহীন কন্ট্রোল, কনট্রাস্ট, স্ক্রল-অঞ্চলের কীবোর্ড-প্রবেশ, হেডিং-ক্রম | exit 1, `.browser-results/a11y-sweep.json` |
| `test:perf` | LCP > ২.৫s, CLS > ০.১, TTFB > ৮০০ms, লেজি-লোডেড LCP ছবি | exit 1, `.browser-results/perf.json` |
| `test:lighthouse` | Performance < ৯০, Accessibility/Best-Practices/SEO < ৯৫ (৫টি রুট) | exit 1, `.browser-results/lighthouse.json` |

`A11Y_WIDTHS=390,1280 A11Y_LANGS=bn npm run test:a11y` দিয়ে সুইপের পরিধি বদলানো যায়।
`LH_ROUTES=/,/donors LH_MIN_PERF=95 npm run test:lighthouse` দিয়ে Lighthouse-এর রুট/থ্রেশহোল্ড বদলানো যায়; `LH_FORM_FACTOR=mobile` দিলে মোবাইল-সিমুলেশন (লোকাল সার্ভারে অস্থির, তাই ডিফল্ট ডেস্কটপ)। স্যান্ডবক্সে `res.cloudinary.com`-এ রুট না থাকায় `/blog`-এর `next/image` ৫০০ দেয় — ওই এররগুলো `environmentNoise` হিসেবে বাদ যায় ও রিপোর্টে নাম ধরে দেখা যায় (`LH_IGNORE_ERRORS`)।
দুটোই Supabase-এর জায়গায় একটি লোকাল স্টাব বসায় — কোনো হোস্টেড ডেটা বা বাইরের নেটওয়ার্ক ছোঁয় না।

## ২. প্রয়োজনীয় environment variable (Vercel → Project → Settings → Environment Variables)

| নাম | কোথায় লাগে | নোট |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | canonical, sitemap, JSON-LD, OG | `https://shantichakrabloodsociety.rahatahmed.site` |
| `NEXT_PUBLIC_SUPABASE_URL` | সব Supabase কল | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | সব Supabase কল | একই পেজ (anon/public key) |
| `CLOUDINARY_CLOUD_NAME` | `/api/upload` | Cloudinary dashboard |
| `CLOUDINARY_API_KEY` | `/api/upload` | Cloudinary dashboard |
| `CLOUDINARY_API_SECRET` | `/api/upload` | **শুধু server-side**, কখনো `NEXT_PUBLIC_` করবেন না |
| `GEMINI_API_KEY` *বা* `OPENAI_API_KEY` | `/api/chat` (শান্তি AI) | **ঐচ্ছিক** — না থাকলে চ্যাট স্থানীয় রিপ্লাই দেয়, বন্ধ হয় না |
| `GEMINI_MODEL` | `/api/chat` | ঐচ্ছিক, ডিফল্ট মডেল override করতে |

গোপন key কখনো রিপোজিটরিতে কমিট করবেন না; `.env.local` শুধু নিজের মেশিনে।

## ৩. ডেটাবেস

`supabase/migrations/` ফোল্ডারের migration গুলো ক্রম অনুযায়ী প্রয়োগ করুন (Supabase CLI বা Dashboard → SQL editor)। বর্তমান live schema version: `phase4_public_ledger_permissions` = `20261207100316`।

## ৪. ডিপ্লয়

`main`-এ merge হলে Vercel স্বয়ংক্রিয়ভাবে build ও deploy করে। deploy শেষে:

1. Vercel-এ deployment status `READY` এবং Production-এ promoted কিনা দেখুন।
2. live ডোমেইনে (preview নয়) হোম, `/donors`, `/transparency`, `/dashboard` খুলে দেখুন।
3. সমস্যা হলে Vercel → Deployments → আগের `READY` deployment → **Promote to Production** (rollback)।

## ৫. অপারেশনাল চেকলিস্ট ও বিস্তারিত রানবুক

- ছোট রানবুক: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
- চলতি অডিট ও পরিকল্পনা: [`docs/PLAN-2026-12-12-ROLES-DONORS-FINANCE-UX.md`](docs/PLAN-2026-12-12-ROLES-DONORS-FINANCE-UX.md)
- সব ডকুমেন্টের সূচি: [`docs/README.md`](docs/README.md)
- পুরনো phase/test রিপোর্ট (ঐতিহাসিক): [`docs/archive/reports/`](docs/archive/reports/)
