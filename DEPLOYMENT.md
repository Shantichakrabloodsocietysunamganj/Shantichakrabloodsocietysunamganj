# নিরাপদ ডেপ্লয় গাইড — শান্তিচক্র ব্লাড সোসাইটি

**সর্বশেষ যাচাই:** ২০২৬-১২-০৭

**প্রোডাকশন:** https://shantichakrabloodsociety.rahatahmed.site

**Vercel root directory:** `frontend`

> বর্তমান সাইট ও Vercel প্রজেক্ট আগে থেকেই সেটআপ করা আছে। বিদ্যমান প্রোডাকশন প্রজেক্টে নতুন করে Import/Deploy করার আগে সেটিংস যাচাই করুন; দ্বিতীয় প্রজেক্ট তৈরি করবেন না।

## ১. Environment Variables

প্রয়োজনীয় মানগুলো Vercel → Project → Settings → Environment Variables-এ রাখুন। Markdown, GitHub issue, source code বা chat-এ **কোনো বাস্তব secret value লিখবেন না**। এই গাইডে শুধু variable-এর নাম দেওয়া হলো:

| Variable | ব্যবহার |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase endpoint |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ব্রাউজার-ব্যবহারযোগ্য public/anon key; RLS অবশ্যই চালু থাকতে হবে |
| `CONTACT_RATE_LIMIT_SALT` | সার্ভার-সাইড contact rate-limit salt |
| `CLOUDINARY_CLOUD_NAME` | ছবি হোস্টিং (ঐচ্ছিক) |
| `CLOUDINARY_API_KEY` | ছবি হোস্টিং (ঐচ্ছিক) |
| `CLOUDINARY_API_SECRET` | সার্ভার-সাইড secret; কখনো `NEXT_PUBLIC_` prefix দেবেন না |
| `GEMINI_API_KEY`, `OPENAI_API_KEY`, `GEMINI_MODEL` | AI সহকারী—ব্যবহার করলে |
| `GOOGLE_SITE_VERIFICATION` | Search Console—ব্যবহার করলে |

`frontend/.env.local.example` কেবল placeholder দেখায়; local development-এ `.env.local` ব্যবহার করুন এবং সেটি Git-এ commit করবেন না। `service_role` key কোনো public/client environment variable-এ কখনো রাখবেন না।

### জরুরি credential সতর্কতা

এই রিপোজিটরির আগের একটি সংস্করণে `CLOUDINARY_API_SECRET` নামে একটি বাস্তব মান ছিল। রিপোজিটরি public হওয়ায় সেটিকে **compromised** ধরে Cloudinary Dashboard থেকে secret-টি rotate করুন, তারপর Vercel-এর Production/Preview/Development environment-এ নতুন মান দিন এবং redeploy করুন। বর্তমান ফাইল থেকে মুছে ফেললে Git history থেকে পুরোনো মান মুছে যায় না; এখানে history rewrite করা হয়নি। কোনো secret value chat-এ পাঠাবেন না।

## ২. Supabase migration

প্রোডাকশন Supabase প্রজেক্টে Phase 4 migration `phase4_public_ledger_permissions` (version `20261207100316`) ২০২৬-১২-০৭ তারিখে প্রয়োগ করা হয়েছে। পরবর্তী read-only privacy/role checks পাস করেছে। তাই বিদ্যমান production database-এ `schema.sql` বা সব migration আবার একসঙ্গে চালাবেন না।

নতুন বা আলাদা Supabase database তৈরি করলে `supabase/MIGRATIONS.md`-এর ক্রম অনুসরণ করুন। Migration প্রয়োগের আগে target database যাচাই, backup/rollback পরিকল্পনা এবং staging test করুন; SQL শুধু অনুমোদিতভাবে Supabase SQL Editor/CLI থেকে চালান—application startup থেকে নয়।

`supabase/enable-realtime.sql` deprecated; production-এ চালাবেন না। Blood-seekers feed privacy-safe view polling ব্যবহার করে, raw `blood_requests`/`donors` Realtime publication নয়।

## ৩. Vercel deploy

1. Project Settings-এ Framework `Next.js`, Root Directory `frontend` এবং সঠিক environment targets নিশ্চিত করুন।
2. নির্ধারিত branch/commit-এ কোড push করুন; secret বা `.env.local` commit করবেন না।
3. Vercel build log-এ dependency install, lint/type-check ও `next build` সফল হয়েছে কিনা দেখুন।
4. Production-এর জন্য deployment state `READY` এবং `PROMOTED` নিশ্চিত করুন। Preview deployment production alias বদলায় না।

## 4. Deploy-পরবর্তী QA

- Homepage, donor directory, blood-seekers, `/request-blood`, `/track` এবং login/dashboard খুলে দেখুন।
- Anonymous response-এ ফোন, medical details, private finance বা member dues নেই নিশ্চিত করুন।
- Staff/partner/member role test কেবল test account ও নিরাপদ staging/test data দিয়ে করুন।
- Build/lint warnings থাকলে সেগুলো নথিভুক্ত করুন; `READY` হওয়া মানেই role-by-role end-to-end security test হয়েছে—এমন নয়।

## 5. নিরাপদ role bootstrap

প্রথম founder বা অন্য কোনো privileged role সেট করতে সরাসরি `UPDATE public.profiles SET role = ...` চালাবেন না। Phase 4 role assignment-কে protected RPC/capability rules-এ সীমাবদ্ধ করেছে। প্রয়োজন হলে অনুমোদিত bootstrap পদ্ধতি, database owner এবং audit entry যাচাই করে তবেই কাজ করুন; কোনো privileged user-এর access self-assign করবেন না।
