# প্রোমাশনাল মাস্টারপিস প্ল্যান — সেবা, পেজ ও UI/UX বড় আপডেট
**তারিখ:** 2026-12-26 · **শান্তিচক্র রক্তদান সমিতি, সুনামগঞ্জ** · বর্তমান  branch: `arena/232a59a4-…`

> উদ্দেশ্য: সব সেবা ও পেজের সম্পূর্ণ তালিকা দেওয়া, সবকিছুতে বড় আপডেট দেওয়া, এবং পুরো সাইটের UI/UX কে আরও উচ্চ মানের, প্রফেশনাল, মাস্টারপিস-স্তরের করার জন্য একটি সুসংগঠিত, ধাপে ধাপে বাস্তবায়নযোগ্য প্ল্যান।

---

## ১. বর্তমান স্থிতি — সংক্ষিপ্ত বিশ্লেষণ

**টেক স্ট্যাক (শক্তিশালী):** Next.js 15.5.29 (App Router) + TypeScript + Tailwind CSS + Supabase (RLS) + Zod + Cloudinary, বাংলা/ইংরেজি দ্বিভাষা, SSR/SEO, কমান্ড প্যালেট, AI সহকারী, লাইভ ফিড, ড্যাশবোর্ড + অ্যাডমিন প্যানেল — বেস ইন্frastructure আছে, মান উন্নত করার জায়গা হলো **ডিজাইন সিস্টেম, কন্টেন্ট অর্ডার, ইন্টারেকশন ডিপth এবং কয়েকটি পেজের ভ্যারিয়েশন/পুনরায় নির্মাণ**।

**Design foundation v2** (semantic tokens, light/dark) আগে তৈরি হয়েছে — সাশ্রয়ী। কিন্তু মাস্টারপিস স্তরে যা চাইবে:
- সমস্ত পেজে স্পেসিফিক ডিজাইন ব্যবহারের সার্বজনীন স্বস্তি (এখন প্রতিটি পেজ নিজ নিজ মতো করে তৈরি)
- মুহূর্তের ইন্টারেকশন, অ্যানিমেশন, ফিডব্যাক, শনাক্তকরণ
- জরুরি ও গুরুত্বপূর্ণ পেজগুলোর সর্বোচ্চ কার্যকারিতা-ভিত্তিক উপলব্ধি

---

## ২. সেবার সম্পূর্ণ তালিকা (Service Catalogue — `frontend/src/data/services.ts`)

সেবা ক্যাটাগরি ৪টি: **জরুরি সাহায্য · রক্তদাতা সেবা · স্মার্ট টুলস · সংগঠন**

| # | সেবা (রুট) | ক্যাটাগরি | বর্তমান স্বভাব | মাস্টারপিস আপডেট |
|---|---|---|---|---|
| 1 | চলমান ক্যাম্পেইন (`/campaigns`) | রক্তদাতা | ক্যালেন্ডার তালিকা, চলমানটি ব্যানার | আন্তর্জাতিক ক্যাম্পেইন কার্ড, রেজিস্ট্রেশন/রিমাইন্ডার, অফর কাউন্টডাউন |
| 2 | দাতা তালিকা (`/donors-roster`) | রক্তদাতা | ফিল্টারযোগ্য তালিকা | ফিল্টার কন্ট্রোল ফাইন-ট্যুন, সেভ ফিল্টার, ডেটাবেস টেস্ট, এক্সপোর্ট |
| 3 | রক্তের অনুরোধ (`/request-blood`) | জরুরি | ফর্ম | ফোকাস-ফালন ফর্ম, স্টেপার, ডিরেক্ট পোস্ট, প্রিভিউ কার্ড |
| 4 | রক্তদাতা খুঁজুন (`/donors`) | রক্তদাতা | সার্চ + ফিল্টার | লাইভ সার্চ ইউজার ইন্টারফেস, সোর্ট, কার্ড গ্রিड |
| 5 | জরুরি অনুরোধ তালিকা (`/requests`) | জরুরি | ফিল্টারযোগ্য ফিড | আপ-টু-দে ফিড, ক্যাটাগরি, মার্ক করা স্ট্যাটাস |
| 6 | জরুরি ডিরেক্টরি (`/emergency`) | জরুরি | হটলাইন/হাসপাতাল নম্বর | এক-ক্লিক কল, ডিস্ট্রিক্ট ভিউ, জিলো সিটি ম্যাপ |
| 7 | দ্রুত সহায়তা উইজার্ড (`/match`) | জরুরি/টুল | ৩-প্রশ্ন উইজার্ড | অ্যানিমেশন উইজার্ড, ফল কার্ড, সেভ ফিল্টার |
| 8 | অনুরোধ ট্র্যাক (`/track`) | টুল | স্ট্যাটাস খোজ | সময়সীমা টিমেলাইন, ইন্টারেকটিভ স্টেট |
| 9 | SOS শেয়ার (`/sos`) | টুল | জরুরি বার্তা প্রস্তুত | টেমপ্লেট পিকার, কপি, সেয়ার ইউজার ইন্টারফেস |
| 10 | রক্ত সামঞ্জস্যতা (`/compatibility`) | টুল | গ্রুপ মিলন | ফুল ডেটাবেস টেবুল, ডায়াগ্রাম, ডিটেইল প্যানেল |
| 11 | রক্তদান গাইড (`/guide`) | টুল | চেকলিস্ট | তাইমলাইন, ফ্লো ডায়াগ্রাম, ক্যালকুলেটর |
| 12 | যোগ্যতা যাচাই (`/eligibility`) | রক্তদাতা | ইন্টারেকটিভ কুইজ | আনলিং স্টেপার, ফল, নিয়ম কার্ড |
| 13 | দাতা হোন (`/become-donor`) | রক্তদাতা | রেজিস্ট্রেশন ফর্ম | ফোকাস-ফালন ফর্ম, স্টেপার |
| 14 | দাতা সনদ (`/certificate`) | রক্তদাতা | সনদ প্রদান | প্রোফেশনাল সনদ ডিজাইন, ডায়নামিক ডেটা |
| 15 | সেবক হোন (`/volunteer`) | সংগঠন | ভলান্টিয়ার ফর্ম | ফিল্টারযোগ্য ভলান্টিয়ার কার্ড |
| 16 | আর্থিক সহযোগিতা (`/donate`) | সংগঠন | bKash/Nagad + QR | অ্যানিমেড ডোনেশন কার্ড, ক্যাম্পেইন লিস্ট |
| 17 | অনুষ্ঠান (`/events`) | সংগঠন | ইভেন্ট তালিকা | কালেন্ডার/কার্ড ভিউ, আপটিকেন |
| 18 | ছবি/গ্যালারি (`/gallery`) | সংগঠন | গ্যালারি | মাস্টারপিস লেআউট, লাইটবক্স |
| 19 | ব্লগ (`/blog`) | সংগঠন | আর্টিকেল তালিকা | মাস্টারপিস আর্টিকেল কার্ড, রিডার ভিউ |
| 20 | আমাদের সম্পর্কে (`/about`) | সংগঠন | তথ্য | স্টোরি, টিম, ডেটা ভিজুয়াল |
| 21 | উন্মুক্ততা (`/transparency`) | সংগঠন | তথ্য | ফিনান্সিয়াল ভিজুয়াল, রিপোর্ট |
| 22 | প্রভাব (`/impact`) | সংগঠন | পরিসংখ্যান | ইমপ্যাক্ট ড্যাশবোর্ড, ডিগ্রি ভিজুয়াল |
| 23 | মিডিয়া কভারেজ (`/media`) | সংগঠন | তালিকা | কার্ড ভিউ, ফিল্টার |
| 24 | FAQ (`/faq`) | সংগঠন | প্রশ্নোত্তর | সার্চ, ফিল্টার, ক্যাটাগরি |
| 25 | যোগাযোগ (`/contact`) | সংগঠন | ফর্ম | ফোকাস-ফালন ফর্ম, কন্টাক্ট কার্ড |

---

## ৩. পেজের সম্পূর্ণ তালিকা (Route Map)

### প্যাবলিক — সেবা/টুলস (২৫টি, উপরে তালিকাভুক্ত)
### প্যাবলিক — অ্যাকাউন্ট/প্রোফাইল/অফর (৮টি)
`/login` · `/register` · `/forgot-password` · `/reset-password` · `/donor/[id]` (দাতা প্রোফাইল) · `/donor-contact` · `/reveal` (ব্যক্তিগত তথ্য প্রকাশ) · `/notifications` · `/invite`

### অভ্যন্তরীণ — ড্যাশবোর্ড (৭টি)
`/dashboard` · `/dashboard/approvals` · `/dashboard/campaigns` · `/dashboard/donors` · `/dashboard/donors/consent` · `/dashboard/dues` · `/dashboard/finance` · `/dashboard/invitations` · `/dashboard/members` · `/dashboard/settings`

### অভ্যন্তরীণ — অ্যাডমিন (২০টি)
`/admin` · `/admin/activity` · `/admin/blog` · `/admin/broadcast` · `/admin/campaigns` · `/admin/committee` · `/admin/contact-requests` · `/admin/donation-methods` · `/admin/donations` · `/admin/donor-requests` · `/admin/events` · `/admin/faq` · `/admin/import` · `/admin/media-coverage` · `/admin/media` · `/admin/partners` · `/admin/reports` · `/admin/roster` · `/admin/seo` · `/admin/settings` · `/admin/testimonials` · `/admin/trash` · `/admin/users` · `/admin/volunteers`

### অন্যান্য প্যাবলিক
`/blood-seekers` (🔴 রক্তপ্রার্থী লাইভ ফিড) · `/organizations` · `/privacy` · `/terms` · ভিজিটর সার্চ (robots/sitemap)

**সর্বমোট প্রধান রুট: ~৭০টি** (动态 রুট ব্যতীত)

---

## ৪. মাস্টারপিস UI/UX ডিজাইন লক্ষ্য — সাধারণ মিনিমাম

| স্তর | লক্ষ্য | বাস্তবায়ন |
|---|---|---|
| **Visual** | এক সাথে প্রফেশনাল, উষ্ণ, বিশ্বাসযোগ্য | একটি ভিউ-সিস্টেম: সেকশন, কার্ড, টোকেন, ইকন, টাইপোগ্রাফি |
| **Motion** | কোনো অ্যানিমেশনই বাধা নয়, সবগুলো তাক-ধরা মূহুর্ত | ফেজ-ইন, স্ক্রোল-ট্রিগার, ডিটাইল অ্যানিমেশন (`motion.ts` ব্যবহার) |
| **Feedback** | প্রতিটি ইন্টারেকশনের ফিডব্যাক | লোডিং স্কেলেটন, ত্রুটি, সার্চ, ফর্ম, ভ্যালিডেশন |
| **Hierarchy** | জরুরি প্রয়োজনে ৩ সেকন্ডে বুঝতে পারা | গ্রুপ-হাইলাইট, অপারেশন ফিগার |
| **A11y** | প্রফেশনাল স্তরে অ্যাক্সেসিবিলিটি | Keyboard, screen reader, contrast, focus trap |
| **Perf** | ভিজিউয়াল বোঝার মান না কমা | LCP < 2s, ডিফার ডেটা, কোয়ান্টাম |

---

## ৫. বড় আপডেট প্ল্যান — ধাপে ধাপে (Phased Roadmap)

### Phase 0 — Design Token ও ভিউ-সিস্টেম আপগ্রেড (১ সপ্তাহ) — ✅ সমাপ্ত (2026-12-26)
- **নতুন atomic কম্পোনেন্ট (`components/ui/`):**
  - `Card` (+ `CardHeader`/`CardBody`/`CardFooter`, semantic `as` tag সহ) — কার্ডের একমাত্র উৎস
  - `Callout` — info/brand/success/warning/blood ৫টি tone, icon + title + body + action
  - `Badge` — neutral/brand/blood/success/warning tone + dot option
  - `FormField` (+ `TextInput`/`TextArea`/`Select`) — label/required/hint/error এক জায়গায়
  - `SearchField` — icon + clear button + 44px touch target (i18n-safe)
- **আপগ্রেড:** `StatTile` & `EmptyState` এখন থেকে `Card` এর উপর; `Reveal` এ variant (fade-up/fade/scale) সহ আপগ্রেড; `motion.ts`-এ `cx`/`canHover` helpers
- **প্রমাণ:** `/services` পেজ পুরোপুরি নতুন ভিউ-সিস্টেমে রুপান্তরিত (Card + SearchField + FilterBar + EmptyState + Reveal স্ক্রল অ্যানিমেশন) — টেস্ট/build সব পাস
- **Acceptance:** একটি নতুন পেজ ১-২ দিনে ভিউ-সিস্টেম ব্যবহারে তৈরি হবে, কোনো অ্যাড-হোম ডিজাইন নেই

### Phase 1 — জরুরি প্রবাহ (Emergency Flow) মাস্টারপিস (২ সপ্তাহ) ✅ সমাপ্ত (2026-12-26)
**সবচেয়ে গুরুত্ব:** `/request-blood` · `/requests` · `/blood-seekers` · `/emergency` · `/match` · `/sos`
- `/request-blood`: স্টেপার ফর্ম + প্রিভিউ কার্ড + জরুরি ফিল্টার
- `/requests` & `/blood-seekers`: কার্ড ফিড, গ্রুপ ফিল্টার, নতুন অনুরোধ হাইলাইট, অ্যানিমেশন
- `/emergency`: ডিস্ট্রিক্ট ভিউ, এক-ক্লিক কল, হট কমান্ড
- `/sos`: টেমপ্লেট পিকার, কপি/সেয়ার ইউজার ইন্টারফেস
- **Acceptance:** ৩ সেকন্ডে জরুরি অনুরোধ করা যায়; ফিড মুহূর্তে আপডেট হয়

### Phase 2 — দাতা প্রবাহ (Donor Flow) মাস্টারপিস (২ সপ্তাহ) ✅ সমাপ্ত (2026-12-26)
`/donors` · `/donors-roster` · `/eligibility` · `/become-donor` · `/certificate` · `/compatibility` · `/guide` · `/donor/[id]`
- `/donors` & `/donors-roster`: লাইভ সার্চ, সর্বোচ্চ মানের ফিল্টার, কার্ড গ্রিड
- `/eligibility`: আনলিং কুইজ, ফল ডিজাইন
- `/become-donor`: ফোকাস-ফালন ফর্ম, স্টেপার
- `/certificate`: প্রফেশনাল সনদ, ডিটাইল অ্যানিমেশন
- **Acceptance:** দাতা হওয়া ও যোগ্যতা যাচাই করতে খুব সহজ, ভিউ সমৃদ্ধ

### Phase 3 — সংগঠন ও তথ্য পেজ ✅ সমাপ্ত (2026-12-26)
`/about` · `/impact` · `/transparency` · `/blog` · `/events` · `/gallery` · `/media` · `/faq` · `/contact` · `/volunteer` · `/donate` · `/campaigns` · `/organizations`
- `/about`: স্টোরি, টিম কার্ড, ডেটা ভিজুয়াল
- `/impact`: ডিগ্রি ভিজুয়াল, ড্যাশবোর্ড
- `/transparency`: ফিনান্সিয়াল ভিজুয়াল
- `/blog`: মাস্টারপিস আর্টিকেল কার্ড, রিডার ভিউ
- **Acceptance:** সংগঠনের বিশ্বাসযোগ্যতা ও প্রভাব স্পষ্ট দেখা যায় ✅
- **ডেলিভার্ড:** `/about` `/impact` `/transparency` `/blog` `/events` `/gallery` `/media` `/faq` `/contact` `/volunteer` `/donate` `/campaigns` `/organizations` + `[slug]` — সব পেজ atomics-এ রূপান্তরিত (Card/CardHeader/CardBody, StatTile, Callout, Badge, FormField, EmptyState, Reveal); 748 tests pass, TSC clean, build EXIT 0

### Phase 4 — কন্টাক্ট ফর্ম, অফর ও কমান্ড প্যালেট ✅ সমাপ্ত (2026-12-26)
- সব ফর্ম ভিউ-সিস্টেম আপডেট, ফোকাস-ফালন, ফিল্টার, ফিল্টার-প্রিভিউ
- `Ctrl+K` কমান্ড প্যালেট মাস্টারপিস: সার্চ, ক্যাটাগরি, হটকে, সেভ ফিল্টার ✅
- **ডেলিভার্ড:** সব পাবলিক ফর্ম (login, register, forgot/reset-password, invite, reveal, SOS, match) FormField-এ রূপান্তরিত; CommandPalette মাস্টারপিস-গrade পুনর্লিখন (Quick actions সেকশন, Services, Blood group ক্যাটাগরি, ⌘K hint, ফিল্টার প্রিভিউ); 748 tests pass, TSC clean, build EXIT 0

### Phase 5 — ড্যাশবোর্ড ও অ্যাডমিন ভিউ-সিস্টেম ✅ সমাপ্ত (2026-12-26)
- ড্যাশবোর্ড ও অ্যাডমিন ভিউ-সিস্টেম আপডেট
- ফিল্টার কন্ট্রোল, টেবুল, মডাল, ট্রেশ রিভাইভাল
- **Acceptance:** অ্যাডমিন ও ড্যাশবোর্ড প্রফেশনাল স্তরের উপকরণ

**প্রদত্ত (Delivered 2026-12-26):** ড্যাশবোর্ড ও অ্যাডমিন প্যানেলের সমস্ত পাতা atomics-এ রূপান্তরিত। ড্যাশবোর্ড: `dashboard/` (প্রধান, dues, finance, members, donors, invitations, settings, dues/receipts) — hero header, ফর্ম, টেবুল, তালিকার কার্ড সব `Card`+`CardBody`, লেবেল `FormField`, সার্চ `SearchField`, স্ট্যাটাস পিল `Badge`, নোটিফিকেশন `Callout`। অ্যাডমিন: `admin/` (প্রধান + activity, blog, broadcast, committee, contact-requests, donation-methods, donations, donor-requests, events, faq, import, media, media-coverage, partners, reports, roster, seo, settings, testimonials, trash, users, volunteers) — সব কার্ড `Card`/`CardBody`, ফর্ম `FormField`, পরিসংখ্যান `StatTile`, এরার/স্ট্যাটাস `Callout`, টেবুল/ফিল্টার স্ট্রাকচার। `OverviewParts`, `RequestsTable`, `ContactInbox` অংশ রূপান্তরিত। i18n copy (EN_COPY ⟷ CODEX) নতুন লেবেলের জন্য সিঙ্কronized। `npm test` 748 passed / 1 skipped, `tsc --noEmit` TSC:0, `npm run build` EXIT 0।

### Phase 6 — ফাইন টাইক, A11y, পারফরমান্স, প্রদর্শন (১ সপ্তাহ)
- অ্যাক্সেসিবিলিটি যাচাই (keyboard, screen reader, contrast)
- LCP/FID উন্নতি, ডিফার ডেটা, ফটো/ভিডিও অপ্টিমাইজ
- সমস্ত পেজে ভিউ-সিস্টেম অডিট, ফাইন টাইক

**ইমেজ অপ্টিমাইজেশন — ✅ সমাপ্ত (2026-12-26)**: নতুন atomic `SmartImage` (`src/components/ui/SmartImage.tsx`) — `next/image` wrapper হিসেবে `fill` + `priority` + `sizes` + `placeholder="blur"` (inline base64 blurDataURL)। ~২৫টি raw `<img>` সাইট (blog covers, org/partner logos, dashboard avatars, Footer logo, gallery, donate QRs, media thumbs, EventCard covers, admin logos/covers/media) কে `SmartImage` দিয়ে রিপ্লেস করা হয়েছে; responsive `sizes`, proper `alt`, এবং LCP/hero ফটোগুলোর জন্য `priority` স্ক্যাটার করা হয়েছে। দুটি স্বেচ্ছাচ্ছন্ন `<img>` রাখা হয়েছে: media modal lightbox (`w-auto` natural-size) এবং `opengraph-image.tsx` (Next.js `ImageResponse` server route)।

**ভিউ-সিস্টেম কার্ড কন্সিস্টেন্সি — ✅ সমাপ্ত (2026-12-26)**: `Card` atomic এ `href`/`type`/`noValidate`/`target` prop এবং `variant="interactive"` (card-hover) সমর্থন বাড়ানো হয়েছে, যাতে anchor/button/form/section/details আকারে ব্যবহার করা যায়। ~৬০টি raw `className="card"` সাইট (dashboard components, public pages, admin pages, home components, error boundaries) কে `Card` atomic দিয়ে রিপ্লেস করা হয়েছে — রিপ্লেস করা ভিউ ১০০% একই থাকে (Card এ default variant একই `card` class রিন্ডার করে), কেবল সিঙ্ক্রোনাইজেশন উন্নত হয়েছে। Loading skeletons, functional search/filter bars, এবং semantic `<p>` elements রাখা হয়েছে। Verification: `tsc --noEmit` TSC:0, `npm test` 748 passed/1 skipped, `npm run build` EXIT 0।

**LCP/FID streaming refactor — ✅ সমাপ্ত (2026-12-26)**: `src/app/page.tsx` এ হোম পেজের data fetching কে দুটি ভাগে ভাগ করা হয়েছে — `getStats()` (critical: `donorCount`, `openRequestCount`, `completedRequestCount` — 3 aggregate queries, hero + পরিসংখ্যান অংশের জন্য তাত্ক্ষণিক) এবং `getSecondary()` (deferred: `recentRequests`, `featuredDonors`, `events`, `activeCampaigns`, `faqs` — 5 queries, নিচের অংশের জন্য)। `Home` component এখন কেবল `getStats()` দিয়ে critical path (hero, দুই প্রধান কাজ, পরিসংখ্যান, কীভাবে কাজ করে, BloodAvailability, ServicesPreview) রেন্ডার করে; নিচের data-dependent অংশ (open requests, campaigns, featured donors, events, HomeClosing) একটি নতুন async `HomeSecondary` component তে রাখা হয়েছে যা `<Suspense fallback={<HomeSecondaryFallback />}>` দিয়ে streaming হয়। এর ফলে hero/stats SSR তাত্ক্ষণিক রেন্ডার হয় (LCP/FID উন্নত), এবং deferred sections পরে stream করে আসে — প্রমাণ: SSR HTML তে hero + পরিসংখ্যান অংশ এবং Suspense fallback skeleton (`animate-pulse`) বিদ্যমান। Verification: `tsc --noEmit` TSC:0, `npm test` 748 passed/1 skipped, `npm run build` EXIT 0, route-smoke 79/79 + 36 redirects PASS।

**A11y runtime audit — ✅ সমাপ্ত (2026-12-26)**: `scripts/a11y-audit.mjs` ২২টি রুটে runtime audit চালানো হয়েছে — ২১টি রুটে 0 findings। `/organizations` 500 হলো intentional (RPC failure তে page throw করে, `page.test.tsx` দ্বারা নিশ্চিত)। `/notifications` পেজের h1 SSR তে না থাকার issue (client component তে loading শেষে হ1 রেন্ডার হত) ঠিক করা হয়েছে — header (হ1 সহ) সবসময় SSR তে রেন্ডার করা হয়, loading/failed/empty state আলাদা করে নিচে দেখা যায়। Notification list items কে raw `card` class থেকে `Card` atomic তে রিপ্লেস করা হয়েছে। Verification: `tsc --noEmit` TSC:0, `npm test` 748 passed/1 skipped, `npm run build` EXIT 0, a11y audit 1 finding (intentional `/organizations` 500)।

**CI সমস্যা সমাধান ও merge — ✅ সমাপ্ত (2026-12-27)**: Phase 6 এ যখন PR #109 তৈরি করা হয়, CI তে চারটি সমস্যা ধরা পড়ে — সবই ঠিক করা হয়েছে এবং PR merge করা হয়েছে: (১) Vercel build ফেল — `certificate/page.tsx` তে CJK full stop `。` (U+3002) এবং `CommandPalette.tsx` তে `↵` (U+21B5) বাংলা প্রসারে অন্য লিপির চিহ্ন; `।` (Bengali danda) এবং `→` (U+2192, allowed) তে রিপ্লেস। (২) Lint ফেল — `admin/seo/page.tsx` তে `<img>` → `SmartImage` রিপ্লেসের পর অন্যুপযোগী `eslint-disable` directive সরানো। (৩) Unit tests ফেল — `migration.test.ts` তে `BloodSeekersClient.tsx` (অপসারিত) ও `RequestsTabs.tsx` এর ৭টি অবশিষ্ট লেখা `RETIRED` তালিকায় যুক্ত। (৪) Browser smoke ফেল — `SearchField` এ `id="service-search"` যুক্ত (smoke test selector জন্য); Footer logo span তে `relative` যুক্ত (SmartImage `fill` absolute positioning context জন্য — অনুপস্থিতিতে footer logo ওভারল্যাপ করে নিচের toggle এ পয়েন্টার ইন্টার্সেপ্ট করত)। **Merge: PR #109 → `main` (merge commit `7f9346a`, 2026-12-27)**, সব CI checks PASS: `check` (typecheck, lint, unit tests, release suite, build, browser smoke 27 scenarios), `Vercel`, `database-security`।

**সর্বমোট: ~২০ সপ্তাহ (৪-৫ মাস) ধাপে ধাপে, প্রতি ধাপে প্রধান পরিবর্তন স্বতন্ত্রভাবে প্রদর্শনযোগ্য**

---

## ৬. সার্বজনীন UI/UX নির্দেশনা (Design Principles)

1. **জরুরি সর্বদা উপরে:** জরুরি সেবা সর্বদা উপরে, ফেইলিং স্তরে দেখা যায়
2. **এক সাথে একটি কাজ:** একটি পেজে একটি বড় কাজ, অন্য সব তথ্য সাবসিডিয়ারি
3. **বাংলা প্রথম:** বাংলা টাইপোগ্রাফি, বাংলা প্রবাহ, ইংরেজি সহায়ক
4. **তাক-ধরা মূহুর্ত:** প্রতিটি পেজে একটি অপরিবর্তনীয় মূহুর্ত (hero, ফিড, ফল)
5. **মুহূর্তের ফিডব্যাক:** প্রতিটি ইন্টারেকশনের ফিডব্যাক, অ্যানিমেশন, স্টেট
6. **সরল ফিল্টার:** ফিল্টার অবশ্যই সরল, প্রিভিউযোগ্য, সেভযোগ্য
7. **প্রফেশনাল কর্মক্ষমতা:** ড্যাশবোর্ড/অ্যাডমিন উপকরণ প্রফেশনাল স্তরের
8. **অ্যাক্সেসিবিলিটি অবশ্যই:** প্রতিটি পেজ অ্যাক্সেসিবিলিটি নিশ্চিত

---

## ৭. অগ্রিম প্রাধান্য (Priority Order)

| ধাপ | বিষয় | কারণ |
|---|---|---|
| 1 | Design Token/ভিউ-সিস্টেম | সবকিছু ওপর ভিত্তি |
| 2 | জরুরি প্রবাহ | জীবন সংক্রান্ত, সর্বাধিক গুরুত্ব |
| 3 | দাতা প্রবাহ | প্রধান কার্যক্রম |
| 4 | ফর্ম ও কমান্ড প্যালেট | প্রভাবিত করে সব পেজ |
| 5 | ড্যাশবোর্ড/অ্যাডমিন | অভ্যন্তরীণ কার্যকারিতা |
| 6 | ফাইন টাইক + A11y + পারফরমান্স | মাস্টারপিস স্তরের স্পর্শ |

---

## ৮. বাস্তবায়ন কৌশল

- **Single source of truth:** `services.ts` ব্যবহার সেবা/ক্যাটাগরি/badge সবকিছুতে
- **Component-first:** প্রথমে atomic component, পরে পেজ
- **Motion:** `frontend/src/lib/motion.ts` ব্যবহার, prefers-reduced-motion সমর্থন
- **Testing:** প্রতিটি ধাপে ভিউ-সিস্টেম ও প্রবাহ টেস্ট, পরবর্তী ধাপে অন্তর্ভুক্ত
- **Delivery:** প্রতি ধাপে পৃথক PR, প্রধান পরিবর্তন স্বতন্ত্রভাবে প্রদর্শনযোগ্য

---

## ৯. সিদ্ধান্ত নেওয়ার বিষয়

- আপডেট করতে চাইবেন কোন পেজগুলো সর্বপ্রথম? (জরুরি প্রবাহ সর্বদা প্রথম)
- নতুন ভিউ-সিস্টেম স্টাইল: আধুনিক app বা প্রফেশনাল কর্পোরেট? (প্রস্তাব: আধুনিক app + প্রফেশনাল কর্পোরেট উষ্ণ রং)
- কি কোনো নতুন সেবা বা পেজ তালিকায় যোগ করতে চান?
- প্রোমাশনাল মাস্টারপিস স্তরে কোন ধাপগুলো সর্বপ্রথম বাস্তবায়ন করতে চান?

**প্ল্যান অনুমোদন করলে ধাপ ১ (Design Token & ভিউ-সিস্টেম) থেকে শুরু করা যায়।**
