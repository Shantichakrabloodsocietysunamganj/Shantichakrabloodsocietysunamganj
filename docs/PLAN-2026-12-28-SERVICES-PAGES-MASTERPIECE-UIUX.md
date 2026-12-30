# সেবা ও পেজের সম্পূর্ণ তালিকা + মাস্টারপিস UI/UX বড় আপডেট প্ল্যান

**তারিখ:** 2026-12-28 · **শান্তিচক্র রক্তদান সমিতি, সুনামগঞ্জ** · Branch: `arena/f346a9d6-shantichakrabloodsocietysunamg`
**স্ট্যাক:** Next.js 15.5.29 (App Router) + TypeScript + Tailwind CSS + Supabase (RLS) + Zod + Cloudinary · বাংলা/ইংরেজি দ্বিভাষা

> এই নথির উদ্দেশ্য: (১) সব সেবা ও পেজের নির্ভুল তালিকা, (২) প্রতিটিকে একে একে "সেরা" করার বড় আপডেট, (৩) UI/UX-কে প্রফেশনাল মাস্টারপিস স্তরে নেওয়ার বাস্তবায়নযোগ্য ধাপে ধাপে প্ল্যান।
> আগের নথি `docs/PLAN-2026-12-26-MASTERPIECE-SERVICES-UI-UX.md` (Phase 0–5 সমাপ্ত) ও `docs/PLAN-2026-12-22-TOP-TOOLS-UX.md` (U1–U13) এই প্ল্যানের ভিত্তি — এখানে সেগুলোর উপর **নতুন স্তরের** (visual identity, motion, imagery, content, mobile, conversion) আপডেট যোগ করা হয়েছে।

---

## ১. বর্তমান অবস্থা — অডিট (2026-12-28)

### ১.১ যা ইতিমধ্যে শক্তিশালী (ধরে রাখতে হবে)
- **Design foundation v2:** semantic CSS variables (light/dark), Tailwind টোকেন (`brand #0B4F9C`, `blood #D62828`), `globals.css` ৫২৫ লাইন, ফোকাস-রিং, ৪৪px টাচ-টার্গেট, `prefers-reduced-motion` সাপোর্ট।
- **UI atomics (`components/ui/`):** Card, Button, Badge, Callout, FormField, SearchField, FilterBar, EmptyState, StatTile, PageHeader, SectionHeading, Tabs, Sheet, ConfirmDialog, Skeleton, SmartImage — ২২টি কম্পোনেন্ট।
- **টাইপোগ্রাফি:** self-hosted Hind Siliguri + Plus Jakarta Sans, `unicode-range` দিয়ে বাংলা/লাতিন আলাদা লোড, `display: swap`।
- **নেভিগেশন:** Navbar (৩ লিংক + Services hub + ⌘K), BottomNav (মোবাইল ৫টি, কেন্দ্রীয় "রক্ত লাগবে?" বাটন), CommandPalette, MobileMenu।
- **গ্লোবাল টুল:** AIAssistant (শান্তি AI), EmergencyBanner, CampaignBanner, LiveRequestAlert, CookieBanner, Toast, ScrollProgress, BackToTop, FloatingActions।
- **SEO/প্রযুক্তি:** sitemap, robots, JSON-LD (Organization/NGO + WebSite + WebPage), OG image, canonical, Suspense streaming (hero/stats আগে, secondary পরে), loading/error/not-found।
- **i18n:** `lib/i18n.ts` + `i18n-dict/` (services, blog, places, ui), LanguageProvider/Toggle, `getLang()` সার্ভার-সাইড।

### ১.২ মাস্টারপিস স্তরে যা এখনো নেই (এই প্ল্যানের কাজ)
| # | ঘাটতি | প্রভাব |
|---|---|---|
| G1 | **Visual identity দুর্বল:** হিরোতে ছবি/ইলাস্ট্রেশন নেই, শুধু gradient + টেক্সট; গ্যালারি/ইভেন্ট/ক্যাম্পেইনে ভিজ্যুয়াল গল্প নেই | প্রথম দেখায় "প্রফেশনাল" মনে হয় না |
| G2 | **Motion অগভীর:** Reveal fade-up আছে, কিন্তু stagger, micro-interaction (hover/press), page-transition, skeleton shimmer-এর বাইরে কিছু নেই | সাইট "স্থির" লাগে |
| G3 | **Hierarchy/স্ক্যানযোগ্যতা:** সব পেজে PageHeader একই, কিন্তু জরুরি পেজে urgency-সংকেত, গুরুত্ব-ক্রম, স্ক্যান-প্যাটার্ন নেই | ৩ সেকেন্ডে বোঝা যায় না কী করবে |
| G4 | **Imagery/কন্টেন্ট:** testimonial বন্ধ (প্রমাণ নেই), gallery-তে lightbox নেই, blog-এ hero image/reading progress নেই, impact-এ ডেটা-ভিজুয়াল হালকা | বিশ্বাস ও গল্প দুর্বল |
| G5 | **Mobile UX:** BottomNav আছে, কিন্তু sticky CTA (ফর্মে), swipeable filter chips, pull-to-refresh, haptic-like feedback নেই | ফোনে ব্যবহার ধীর |
| G6 | **Conversion funnel:** home → request/donor পর্যন্ত ধাপগুলোতে progress, trust-signal, social-proof, FAQ-সন্নিকট নেই | অনুরোধ/নিবন্ধন কম |
| G7 | **Dashboard/Admin:** atomics-এ রূপান্তরিত, কিন্তু ডেটা-ঘন টেবিল, bulk-action, keyboard-shortcut, chart নেই | স্টাফের কাজ ধীর |
| G8 | **Performance/SEO গভীরতা:** LCP streaming আছে, কিন্তু image optimization (Cloudinary), font-preload, bundle-split, Core Web Vitals মনিটরিং নেই | ধীর লোড, র‍্যাংক ঝুঁকি |

---

## ২. সেবার সম্পূর্ণ তালিকা (২৫টি — `frontend/src/data/services.ts`)

ক্যাটাগরি ৪টি: **জরুরি সাহায্য (emergency) · রক্তদাতা সেবা (donor) · স্মার্ট টুলস (tools) · সংগঠন (org)**

### ২.১ জরুরি সাহায্য (৬টি)
| # | সেবা | রুট | বর্তমান | মাস্টারপিস আপডেট |
|---|---|---|---|---|
| 1 | জরুরি রক্তের অনুরোধ | `/request-blood` | ৩-ধাপ ফর্ম + draft + sticky submit | **Phase 2:** progress-bar + inline validation + success-page-এ SOS/WhatsApp deep-link + "আর কী হবে" timeline |
| 2 | রক্তদাতা খুঁজুন | `/donors` | লাইভ সার্চ + ফিল্টার + শূন্য-ফল বিকল্প | **Phase 2:** saved-filter + sort + map-view (উপজেলা) + "সামঞ্জস্য গ্রুপ" one-tap |
| 3 | জরুরি অনুরোধ তালিকা | `/requests` | এক client, URL-ফিল্টার, RequestCard | **Phase 2:** live-pulse + urgency-sort + "আমি দেব" claim-flow + auto-refresh countdown |
| 4 | জরুরি ডিরেক্টরি | `/emergency` | সার্চ + এক-ক্লিক কল | **Phase 2:** district-tabs + "শেষ যাচাই" তারিখ + ভুল-নম্বর রিপোর্ট + offline-cache |
| 5 | দ্রুত সহায়তা উইজার্ড | `/match` | ৩-প্রশ্ন উইজার্ড | **Phase 3:** animated stepper + result-card + deep-link prefill (request/donor) |
| 6 | রক্তপ্রার্থী লাইভ ফিড | `/blood-seekers` → `/requests` | redirect (৩০৮) | **Phase 2:** পুরনো রুটে banner + analytics `tool_view` যাচাই |

### ২.২ রক্তদাতা সেবা (৮টি)
| # | সেবা | রুট | বর্তমান | মাস্টারপিস আপডেট |
|---|---|---|---|---|
| 7 | চলমান ক্যাম্পেইন | `/campaigns` | ক্যালেন্ডার তালিকা + live banner | **Phase 3:** countdown + venue-map + "নাম দাও" RSVP + donor-list deep-link |
| 8 | ক্যাম্পেইনের দাতা-তালিকা | `/donors-roster` | ফিল্টারযোগ্য তালিকা, আধা-ঢাকা নম্বর | **Phase 3:** export (CSV) + saved-filter + reveal-flow polish |
| 9 | রক্তদান গাইড | `/guide` | চেকলিস্ট + তারিখ ক্যালকুলেটর | **Phase 3:** timeline + food-chart + print-friendly + NextStepLinks |
| 10 | যোগ্যতা যাচাই | `/eligibility` | ইন্টার‍্যাক্টিভ কুইজ | **Phase 3:** animated quiz + result-card + "এখন নিবন্ধন" CTA |
| 11 | রক্তদাতা নিবন্ধন | `/become-donor` | ফোকাস-ফালন ফর্ম + consent | **Phase 2:** stepper + photo-optional + success-certificate teaser |
| 12 | সম্মাননা সনদ | `/certificate` | সনদ প্রিন্ট | **Phase 4:** প্রফেশনাল সনদ ডিজাইন (border, seal, QR verify) + PDF |
| 13 | স্বেচ্ছাসেবক হোন | `/volunteer` | ফর্ম | **Phase 4:** role-cards + team-photo + application-status |
| 14 | রক্তদাতা প্রোফাইল | `/donor/[id]` | প্রোফাইল পেজ | **Phase 4:** badge-সিস্টেম + donation-history + share-card |

### ২.৩ স্মার্ট টুলস (৫টি)
| # | সেবা | রুট | বর্তমান | মাস্টারপিস আপডেট |
|---|---|---|---|---|
| 15 | অনুরোধ ট্র্যাক | `/track` | নাম/হাসপাতাল/ID সার্চ + device-list আগে | **Phase 3:** timeline-view + status-explainer + SOS deep-link |
| 16 | SOS শেয়ার মেসেজ | `/sos` | টেমপ্লেট + prefill (`?request=<id>`) | **Phase 3:** template-picker + channel-preview + copy-feedback |
| 17 | রক্ত সামঞ্জস্যতা | `/compatibility` | সরলীকৃত ছক + দাতা-খোঁজা লিংক | **Phase 3:** interactive matrix + universal-donor highlight + print-chart |
| 18 | সেবা হাব | `/services` | Card + SearchField + FilterBar | **Phase 1:** featured-hero + category-anchors + recently-used + keyboard-nav |
| 19 | শান্তি AI সহকারী | (global) | চ্যাট + TTS + ভয়েস ইনপুট | **Phase 5:** quick-replies + tool-deep-link + voice-waveform + handoff-to-human |

### ২.৪ সংগঠন (৬টি)
| # | সেবা | রুট | বর্তমান | মাস্টারপিস আপডেট |
|---|---|---|---|---|
| 20 | আর্থিক সহযোগিতা | `/donate` | bKash/Nagad + QR | **Phase 4:** amount-chips + impact-line ("৫০০৳ = ১টি শিবির-খরচ") + transparency-link |
| 21 | রক্তদান কর্মসূচি | `/events` | ইভেন্ট তালিকা | **Phase 4:** calendar-view + filter + RSVP + past-events archive |
| 22 | গ্যালারি | `/gallery` | গ্রিড | **Phase 4:** masonry + lightbox + caption + album-filter |
| 23 | ব্লগ ও সচেতনতা | `/blog` + `/blog/[slug]` | আর্টিকেল তালিকা + রিডার | **Phase 4:** hero-card + reading-progress + related + share |
| 24 | আমাদের সম্পর্কে | `/about` | মিশন + কমিটি | **Phase 4:** story-timeline + team-cards + values + stats |
| 25 | স্বচ্ছতা ও আর্থিক হিসাব | `/transparency` | হিসাব-তালিকা | **Phase 4:** chart + monthly-filter + receipt-download |
| + | অর্জন / মিডিয়া / FAQ / যোগাযোগ | `/impact` `/media` `/faq` `/contact` | পরিসংখ্যান / তালিকা / প্রশ্নোত্তর / ফর্ম | **Phase 4:** dashboard-viz / press-cards / search-FAQ / contact-cards + map |

> মোট: **২৫টি সেবা** (services.ts) + ৪টি অতিরিক্ত পাবলিক পেজ (impact, media, faq, contact) = **২৯টি পাবলিক সেবা-পেজ**।

---

## ৩. পেজের সম্পূর্ণ তালিকা (৭৯টি `page.tsx`)

### ৩.১ পাবলিক — হোম ও সেবা (৩০টি)
`/` (হোম) · `/services` · `/request-blood` · `/requests` · `/requests/[id]` · `/blood-seekers` (→`/requests`) · `/donors` · `/donors-roster` · `/donor/[id]` · `/donor-contact` · `/become-donor` · `/eligibility` · `/compatibility` · `/guide` · `/track` · `/sos` · `/match` · `/emergency` · `/campaigns` · `/certificate` · `/volunteer` · `/donate` · `/events` · `/gallery` · `/blog` · `/blog/[slug]` · `/about` · `/impact` · `/transparency` · `/media` · `/faq` · `/contact` · `/organizations` · `/organizations/[slug]` · `/privacy` · `/terms`

### ৩.২ অ্যাকাউন্ট/অথ (৮টি)
`/login` · `/register` · `/forgot-password` · `/reset-password` · `/reveal/[token]` · `/invite/[token]` · `/notifications` · `/auth/callback` (route)

### ৩.৩ ড্যাশবোর্ড — স্টাফ/সদস্য (১১টি)
`/dashboard` · `/dashboard/approvals` · `/dashboard/campaigns` · `/dashboard/donors` · `/dashboard/donors/consent` · `/dashboard/dues` · `/dashboard/dues/receipts` · `/dashboard/dues/receipts/[id]` · `/dashboard/finance` · `/dashboard/invitations` · `/dashboard/members` · `/dashboard/settings`

### ৩.৪ অ্যাডমিন (২৫টি)
`/admin` · `/admin/activity` · `/admin/blog` · `/admin/broadcast` · `/admin/campaigns` · `/admin/committee` · `/admin/contact-requests` · `/admin/donation-methods` · `/admin/donations` · `/admin/donor-requests` · `/admin/events` · `/admin/faq` · `/admin/import` · `/admin/media` · `/admin/media-coverage` · `/admin/partners` · `/admin/reports` · `/admin/roster` · `/admin/seo` · `/admin/settings` · `/admin/testimonials` · `/admin/trash` · `/admin/users` · `/admin/volunteers`

### ৩.৫ API রুট (৬টি)
`/api/chat` · `/api/data/campaigns` · `/api/donors/[id]/contact` · `/api/requests/[id]/contact` · `/api/upload` · `/api/health`

**সর্বমোট: ৭৯টি পেজ + ৬টি API = ৮৫টি রুট।**

---

## ৪. মাস্টারপিস UI/UX নীতিমালা (সব পেজে একই নিয়ম)

### ৪.১ ভিজ্যুয়াল আইডেন্টিটি
- **রঙ:** brand-নীল (#0B4F9C) = বিশ্বাস/সেবা, blood-লাল (#D62828) = জরুরি/রক্ত — শুধু এই দুই অর্থে ব্যবহার, কখনো সাজসজ্জায় নয়।
- **টাইপো:** বাংলা হেডলাইন Hind Siliguri 700/800, লাতিন Plus Jakarta Sans; `text-balance`, line-height ১.৩২–১.৬৫।
- **সারফেস:** `--bg` → `--surface` → `--surface-2` তিন স্তর; shadow শুধু `card`/`card-hover`/`float` — নিজে নিজে shadow নয়।
- **ছবি:** প্রতিটি গুরুত্বপূর্ণ পেজে ১টি hero-image (Cloudinary, `SmartImage`, lazy + blur-up); গ্যালারি/ইভেন্ট/ক্যাম্পেইনে আসল ছবি, stock নয়।

### ৪.২ মোশন (Motion)
- **নীতি:** মোশন = ফিডব্যাক, সাজসজ্জা নয়। প্রতিটি অ্যানিমেশন ২০০–৪০০ms, `ease-app`/`ease-ui`, `prefers-reduced-motion`-এ বন্ধ।
- **স্তর:** (ক) micro — button press `scale-[0.99]`, card lift `-2px` (শুধু hover-capable), (খ) reveal — fade-up + stagger ৬০ms, (গ) page — skeleton → content, (ঘ) live — নতুন অনুরোধে highlight-pulse।
- **নিষেধ:** parallax, auto-play video, ১s-এর বেশি transition, মোবাইলে backdrop-blur।

### ৪.৩ হায়ারার্কি ও স্ক্যানযোগ্যতা
- **৩-সেকেন্ড নিয়ম:** প্রথম স্ক্রিনে — (১) পেজ কী করে (eyebrow + title), (২) এখন কী করবে (প্রধান CTA), (৩) বিশ্বাস-সংকেত (stat/privacy-note)।
- **জরুরি পেজে:** লাল = এখনই, নীল = পরের ধাপ, ধূসর = তথ্য — এই ক্রম কখনো ভাঙা যাবে না।
- **প্রতিটি পেজে:** PageHeader → প্রধান কাজ → ফলাফল → NextStepLinks → FAQ/সহায়তা — একই ক্রম।

### ৪.৪ ফিডব্যাক ও অবস্থা
- **সব ইন্টার‍্যাকশনে:** loading (skeleton), empty (EmptyState + পরের ধাপ), error (Callout + retry), success (Toast + next-action)।
- **ফর্মে:** inline validation (blur-এ), error-এ shake + focus, draft-auto-save, sticky submit (মোবাইল)।
- **লাইভে:** ৪৫s refresh + "নতুন অনুরোধ" highlight + countdown ("৩০s-এ আপডেট")।

### ৪.৫ মোবাইল-ফার্স্ট
- ৩৬০×৭৪০-এ ডিজাইন, তারপর বড় স্ক্রিন। BottomNav + sticky CTA + swipeable chips।
- টাচ-টার্গেট ≥৪৪px, ফর্মে `inputmode`/`autocomplete` সঠিক, horizontal-scroll নেই।

### ৪.৬ অ্যাক্সেসিবিলিটি (A11y)
- Keyboard: সব ফাংশন Tab/Enter/Escape দিয়ে, focus-trap (Sheet/CommandPalette), skip-link।
- Screen-reader: `aria-label`, `role`, live-region (Toast/Alert), বাংলা `lang`।
- Contrast: WCAG AA (৪.৫:১) — টোকেনে ইতিমধ্যে যাচাইকৃত (`contrast.test.ts`)।

### ৪.৭ পারফরম্যান্স ও SEO
- LCP < ২s, CLS < ০.১, INP < ২০০ms; image `next/image` + Cloudinary transform; font `display:swap` + preload।
- প্রতি পেজে: metadata (title/desc/canonical/OG), Breadcrumbs, JSON-LD (যেখানে প্রযোজ্য), sitemap-এ অন্তর্ভুক্ত।

---

## ৫. ধাপে ধাপে বাস্তবায়ন প্ল্যান (Phased Roadmap)

### ৫.০ বাস্তবায়ন-লগ (কী কোডে গেছে)

**Phase 0 — সম্পন্ন (2026-12-28)**

| উপাদান | ফাইল | কী করা হলো |
|---|---|---|
| `ProgressSteps` | `components/ui/ProgressSteps.tsx` (নতুন) | ধাপ-নির্দেশক; সম্পন্ন ধাপে ✓, বর্তমানে `aria-current="step"`, `label` prop দিয়ে sr-only নাম |
| `Countdown` | `components/ui/Countdown.tsx` (নতুন) | লাইভ তালিকার রিফ্রেশ-কাউন্টডাউন, `role="timer"`, reduced-motion নিরাপদ |
| `Avatar` | `components/ui/Avatar.tsx` (নতুন) | নামের প্রথম অক্ষর / Cloudinary ছবি, ৩ সাইজ |
| `Timeline` | `components/ui/Timeline.tsx` (নতুন) | অনুরোধ-ট্র্যাকের উল্লম্ব সময়রেখা (done/active/pending/blood) |
| `ShareButtons` | `components/ui/ShareButtons.tsx` (নতুন) | WhatsApp / Facebook / কপি — কপিতে "কপি হয়েছে" ফিডব্যাক |
| `HeroImage` | `components/ui/HeroImage.tsx` (নতুন) | Cloudinary ছবি বা gradient+বিন্দু-প্যাটার্ন fallback (stock ছবি নয়) |
| `TrustStrip` | `components/ui/TrustStrip.tsx` (নতুন) | ৩টি বিশ্বাস-সংকেত (নিবন্ধিত · নম্বর গোপন · বিনামূল্যে) |
| `Button` | `components/ui/Button.tsx` | `loading` prop — স্পিনার + disabled + `aria-busy` |
| `PageHeader` | `components/ui/PageHeader.tsx` | `image` / `imageAlt` — হেডারের নিচে HeroImage |
| `StatTile` | `components/ui/StatTile.tsx` | `trend` (↑↓→ + tone) সাপোর্ট |
| টেস্ট | `components/ui/view-system.test.tsx` | ১১টি নতুন টেস্ট (মোট ১৭টি এই ফাইলে) |

**Phase 1 — সম্পন্ন (2026-12-28)**

| জায়গা | কী বদলালো |
|---|---|
| `/` হিরো | নরম আলোর বলয় (মোবাইলে বন্ধ), TrustStrip যুক্ত, হায়ারার্কি অপরিবর্তিত রাখা |
| `/` সেবা-প্রিভিউ | প্রথম সেবা = ফিচার্ড ব্র্যান্ড-কার্ড ("এখান থেকে শুরু"), বাকিগুলোতে hover-lift + আইকন-ফিল |
| `/services` | সেন্টার হেডার + TrustStrip, ৩টি পথ-কার্ডে accent-border, **sticky** সার্চ+ফিল্টার (মোবাইল-নিরাপদ), কাউন্ট-সহ ফিল্টার চিপ, ক্যাটাগরি ঝাঁপ-লিংক, সেকশনে কাউন্ট + "সার্চে ফিরুন", ফলাফল-গণনা লাইন, `scroll-mt-40` |
| `Footer` | লিংক-তালিকার শুরুতে "সব সেবা" (`/services`) — ফাউটারের এক-লাইন নীতি অক্ষত |

**যাচাই:** `tsc --noEmit` পরিষ্কার · `vitest run` ৭৫৬ পাস / ১ skip · `scripts/check-release-suite.mjs` OK · `/` ও `/services` লাইভ প্রিভিউতে HTTP 200।
**Phase 1 — দ্বিতীয় অংশ (একই দিনে সম্পন্ন):**

| জায়গা | কী বদলালো |
|---|---|
| `/services` | **সম্প্রতি খোলা** (localStorage, সর্বশেষ ৪টি, কোনো ব্যক্তিগত তথ্য নয়) |
| `/services` | **কীবোর্ড-নেভিগেশন** — সার্চে ↓/↑ চাপলে ফলাফল-কার্ডে ফোকাস, `SearchField`-এ `onKeyDown` prop |
| `ServiceCard` | `data-service-link` + ক্লিক-ফোকাস রিং |
| `Navbar` | সক্রিয় লিংকে brand-tint pill (`bg-tint text-on-tint`); scroll-shadow আগেই ছিল |

**Phase 2 — আংশিক সম্পন্ন (2026-12-28)**

| জায়গা | কী বদলালো |
|---|---|
| `/request-blood` | **ProgressSteps** — রোগীর তথ্য → রক্তের তথ্য → যোগাযোগ; কোন ধাপ বাকি তা লাইভ লেখা হয় ("বাকি আছে: রক্তের তথ্য" / "সব তথ্য পূর্ণ") |
| `/request-blood` সফল-স্ক্রিন | **Timeline "এরপর কী হবে"** — তালিকায় ওঠা → স্বেচ্ছাসেবকেরা দেখা → দাতা রাজি হলে যোগাযোগ (সাড়ার নিশ্চয়তা নেই — স্পষ্ট) |
| `/become-donor` সফল-স্ক্রিন | একই Timeline প্যাটার্ন — যাচাই → প্রয়োজনে যোগাযোগ → রক্তদানের পর সনদ; প্রকাশ্য তালিকা/ফোন গোপনীয়তার বার্তা অপরিবর্তিত |
| অনুবাদ | `i18n-dict/pages.ts`-এ ২০+ নতুন বাংলা→ইংরেজি এন্ট্রি (coverage test পাস) |
| টেস্ট | ProgressSteps-এর ধাপ-অনুসরণ ও সফল-স্ক্রিনের "এরপর কী হবে" — ২টি নতুন টেস্ট |

**Phase 2 — চূড়ান্ত (একই দিনে):**

| জায়গা | কী বদলালো |
|---|---|
| `/requests/[id]` | মোবাইলে **sticky অ্যাকশন বার** (কল · শেয়ার) — BottomNav-এর ঠিক উপরে, `safe-area` মেনে; কনটেন্ট ঢাকতে পেজে `pb-28` |
| `/match` | `ProgressSteps` — "কী দরকার → বিস্তারিত → পরবর্তী ধাপ" (আগের "ধাপ ১/৩" ব্যাজের জায়গায়, এখন ভিজ্যুয়াল) |
| `/compatibility` | ম্যাট্রিক্সে বাছাই করা গ্রুপের **সারি ও কলাম হাইলাইট** + লেজেন্ড (sr-only `aria-current` সহ) |

**Phase 3 — সম্পন্ন (2026-12-28)**

| টুল | কী বদলালো |
|---|---|
| `/match` | ৩-ধাপের উইজার্ডে `ProgressSteps` (কী দরকার → বিস্তারিত → পরবর্তী ধাপ) |
| `/compatibility` | বাছাই করা গ্রুপের সারি+কলাম হাইলাইট, লেজেন্ড, `aria-current` |
| `/guide` | চেকলিস্টে **অগ্রগতি-বার** (`role="progressbar"`, শতাংশ) + প্রতি ধাপের চিপে আইটেম-সংখ্যা |
| `/campaigns` | লোডিং-এ স্কেলিটন গ্রিড (আগের "লোড হচ্ছে…" লেখার বদলে) + প্রতিটি সেকশন-হেডারে কাউন্ট ব্যাজ |

`/track`, `/sos`, `/eligibility` আগেই পূর্ণ (ট্র্যাক-ফলাফল, টেমপ্লেট-বার্তা + কপি/WhatsApp, যোগ্যতা-চেকার) — অডিটে নতুন ফাঁক পাওয়া যায়নি।

**Phase 4 — প্রথম অংশ (2026-12-28)**

| জায়গা | কী বদলালো |
|---|---|
| `/blog/[slug]` | **ReadingProgress** — নেভবারের নিচে সরু অগ্রগতি-রেখা (নতুন `components/ui/ReadingProgress.tsx`, `transform: scaleX` — layout shift নেই) |
| `/blog/[slug]` | **"পড়তে N মিনিট"** ব্যাজ (শব্দ/১৮০ হিসাবে, ভাষা অনুযায়ী টেক্সট) |
| `/blog/[slug]` | লেখার শেষে **ShareButtons** (WhatsApp/সোশ্যাল/কপি) |
| `/blog` | কার্ডে excerpt ৩ লাইনে সীমিত + "পড়ুন →" hover-অ্যারো |
| `/about` | হিরোতে `TrustStrip` — বাকি সাইটের সঙ্গে সামঞ্জস্যপূর্ণ |
| গ্যালারি | আগেই ছিল: lightbox + ফোকাস-ট্র্যাপ + কীবোর্ড নেভিগেশন (নতুন কাজ লাগেনি) |
| `/impact` | আগেই ছিল: `DonutChart` + স্ট্যাট-কার্ড |

**Phase 5 — প্রথম অংশ (2026-12-28)**

| জায়গা | কী বদলালো |
|---|---|
| `/admin` ওভারভিউ | ৬টি KPI এখন শেয়ার্ড `StatTile`-এ (আগের আলাদা `StatCard`) — টোন-ভিত্তিক, `hint`/`href` সাপোর্ট |
| `/admin` KPI সংখ্যা | **ইংরেজি মোডেও বাংলা অঙ্ক** দেখাচ্ছিল (hardcoded `bn-BD`) → এখন ভাষা-অনুসারী |
| `/dashboard/approvals` | একই লোকেল-বাগ ঠিক + তারিখ `shortDate()` দিয়ে; লোডিং-এ কার্ড-স্কেলিটন (আগে একটাই বড় pulse বক্স) |
| `/admin/activity`, `/admin/trash`, `/admin/reports`, `DonutChart`, `EmergencyBanner` | সব জায়গায় `numLocaleOf`/`localeOf` — বাংলা/ইংরেজি সংখ্যা ও তারিখ সামঞ্জস্যপূর্ণ |

**Phase 6 — প্রথম রাউন্ড (2026-12-28) — মাপা ফলাফল**

`next build` চালিয়ে সত্যিকারের First Load JS মাপা হয়েছে (placeholder env দিয়ে, বিল্ড ৮৩ পেজ সফল):

| পেজ | আগে | পরে | কী করলাম |
|---|---|---|---|
| `/` (হোম) | **315 kB** | **249 kB** (−66) | দাতা-সংখ্যা এখন সার্ভার থেকেই (`get_donor_group_overview` → `groupTotals`/`groupAvailable`); `BloodGroupFinder` ও `BloodAvailability` আর ক্লায়েন্ট-ফেচ করে না (হুক-মুক্ত) |
| `/request-blood` | **318 kB** | **253 kB** (−65) | Supabase ক্লায়েন্ট `await import()` — মাউন্টে auth চেক, সাবমিটে RPC |
| `/volunteer` | **304 kB** | **238 kB** (−66) | একই প্যাটার্ন; ডুপ্লিকেট-সাবমিট লক আগেই sync, তাই আচরণ অপরিবর্তিত (টেস্টে `waitFor` যোগ) |
| `Newsletter` | — | হোমের ভেতরে | Supabase import সাবমিটে lazy |

**SEO/হেডার**
- `sitemap.ts`: ডুপ্লিকেট `/requests` এন্ট্রি বাদ, `/donors-roster` যোগ।
- `next.config`: `/login`, `/register`, `/forgot-password`, `/notifications` এখন `X-Robots-Tag: noindex, nofollow` + `private, no-store` (আগে শুধু reset/auth/reveal/track/certificate-এ ছিল)।
- নতুন `loading.tsx`: `/media`, `/organizations`, `/transparency`, `/events` (PageSkeleton)।

**Phase 6 — দ্বিতীয় রাউন্ড (একই দিনে): আরও ৩ পেজ**

| পেজ | আগে | পরে |
|---|---|---|
| `/donors` | 291 kB | **223 kB** |
| `/requests` | 288 kB | **221 kB** |
| `/donors-roster` | 279 kB | **214 kB** |

পদ্ধতি: `useLiveRequests` ও `DonorsClient`/`RosterClient`-এ Supabase ক্লায়েন্ট `await import()`; `BloodGroupOverview` থেকে অব্যবহৃত `useDonorOverview` हुক সরানো (তিনিই Supabase টেনে আনছিলেন); ফোন-অনুরোধ ডায়ালগ `next/dynamic`।

**মোট সাশ্রয় ≈ ৪০০ kB First Load JS** (৬টি পাবলিক পেজে)।

#### দ্বিতীয় ঢেউ — বাকি ৮টি ভারী পাতা (১৪ ফাইল, `38d717f`)

যেখানে Supabase ক্লায়েন্ট ছিল স্ট্যাটিক `import`, সেখানে `useMemo`-ঘেরা `getClient` (`await import()`), আর প্রতিটি async হ্যান্ডলারে নিজের `const supabase = await getClient()`:

| রুট | আগে | পরে |
|---|---|---|
| `/certificate` | 285 kB | **220 kB** |
| `/dashboard/donors` | 282 kB | **218 kB** |
| `/dashboard/donors/consent` | 284 kB | **220 kB** |
| `/admin/blog` | 283 kB | **220 kB** |
| `/admin/users` | 280 kB | **214 kB** |
| `/admin/volunteers` | 275 kB | **212 kB** |
| `/contact` | 313 kB | **248 kB** |
| `/become-donor` | 312 kB | **247 kB** |

Shared JS অপরিবর্তিত ১০৩ kB; এখন সব পাবলিক পাতা ≈২৫০ kB-এর নিচে। বাকি ভারীগুলো (`/admin` 298, `/dashboard` 296, `/admin/settings` 289 …) সব লগইন-পিছনের পাতা।

> ⚠️ **ডিপ্লয়-শিক্ষা (`8358b7c`):** Vercel চালায় `npm run vercel-build`, যার ভেতরে `scripts/check-release-suite.mjs` আছে — সেটি `frontend/src`-এ বাংলা/অনুমোদিত-তালিকার বাইরের গ্লিফ পেলে বিল্ড ফেল করে। `TrafficCard`-এর **▲/▼** (U+25B2/25BC) তালিকায় ছিল না, ফলে #112 ও #113 — দুই প্রোডাকশন বিল্ডই `next build`-এ পৌঁছানোর আগেই মরে যায় (`BUILD_UTILS_SPAWN_1`)। ঠিক হয়েছে **↑/↓** (U+2191/2193) দিয়ে। **নিয়ম:** লোকাল যাচাইয়ে `next build`-এর পাশাপাশি `node ../scripts/check-release-suite.mjs` আর `CHECKS_BUILT_CSS=1 NODE_ENV=test npx vitest run` — ঠিক যা Vercel চালায়।

#### তৃতীয় ঢেউ — মাপা LCP/CLS + axe সুইপ (Phase 6-এর বাকি অংশ)

Lighthouse-এর বদলে রিপোজিটরির নিজের Chromium দিয়ে মাপা হলো — একই শর্ত (মোবাইল ৩৯০×৮৪৪, ১.৬ Mbps/১৫০ ms RTT, ৪× CPU), তাই সংখ্যা পুনরুৎপাদনযোগ্য:

| রুট | LCP আগে | LCP পরে | কারণ |
|---|---|---|---|
| `/blog` | 4124 ms | **820 ms** | `Reveal` এসএসআর-এই `opacity: 0` রাখত → প্রথম পর্দার ব্লক হাইড্রেশনের পরে আঁকা হতো; ব্লগ-কার্ডের কভার ছবিও lazy ছিল |
| ২২টি পাবলিক রুট (গড়) | — | **848 ms** | সব রুট বাজেটের ভেতরে; সবচেয়ে খারাপ ১২২৪ ms (`/`) |

- **`Reveal` নতুন আচরণ:** কনটেন্ট এসএসআর-এ দৃশ্যমান; কেবল স্ক্রিনের নিচের ব্লক মাউন্টের পরে লুকিয়ে স্ক্রলে প্রকাশ পায়। ফলে (ক) এলসিপি আর জেএসের জন্য অপেক্ষা করে না, (খ) **JS বন্ধ থাকলেও কনটেন্ট দেখা যায়**।
- **`/blog` কার্ড:** প্রথম তিনটি কার্ড `priority` — LCP ছবি আর lazy নয়।
- **axe সুইপ:** আগে শুধু `/services` (১৬ স্ক্রিনারিও) মাপা হতো; এখন `npm run test:a11y` ৩২টি পাবলিক রুট × en/bn × ৩৯০px = **৬৪ পেজ লোড**। প্রথম চালানেই একটি আসল ত্রুটি ধরা পড়ে — `/compatibility`-র পাশে-স্ক্রল হওয়া ছক কীবোর্ডে ঢোকা যেত না (`scrollable-region-focusable`)। `role="region"` + নাম + `tabIndex={0}` + ফোকাস-রিং দিয়ে ঠিক; অ্যাডমিন/ড্যাশবোর্ডের অন্য চারটি স্ক্রল-সারণিতেও একই। ফল: **০ ভায়োলেশন**।
- **`npm run test:perf`** নতুন গেট: LCP ≤ ২.৫s, CLS ≤ ০.১, TTFB ≤ ৮০০ ms, লেজি-লোডেড LCP ছবি নিষিদ্ধ। দুটো স্ক্রিপ্টই Supabase-এর জায়গায় লোকাল স্টাব বসায়, তাই হোস্টেড ডেটা বা বাইরের নেটওয়ার্ক ছোঁয় না।

**বাকি (Phase 6):** শুধু আসল ডিভাইসে (৩জি/৪জি ফোন) যাচাই — স্যান্ডবক্সে তা সম্ভব নয়।

#### অষ্টম ঢেউ — কমিটি পোরশন + ৩ডি কাভারফ্লো স্লাইডশো (হোমপেজ, `#committee`)

প্রতিষ্ঠাতা → উপদেষ্টা → সভাপতি → সাধারণ সম্পাদক → কার্যকরী সদস্য — এই ক্রমে **হোমপেজের নিচের অংশ** (`#committee`); `/committee` ঠিকানা ৩০৮ রিডাইরেক্ট। মাঝে ৩ডি স্টেজ (CSS `perspective` + `rotateY`, কোনো লাইব্রেরি নয়), নিচে স্তর-ধরে সবার পাঠযোগ্য গ্রিড (ছবি → নাম → পদবি → ফেসবুক/ইমেইল), `/about`-এর পুরোনো তিন গ্রিড সরিয়ে গণনা + লিংক।

- **স্তর এখন তথ্যে:** `phase18-committee-tier.sql` — `tier`/`term`/`bio`/`bio_en`/`socials`/`is_active` + ব্যাকফিল (২৩ জন → ৫/০/১/১/১৬)। মাইগ্রেশনের আগেও পেজ চলে — `tierOf()` একই নিয়মে `role` দেখে অনুমান করে, তাই দুই দিকের ফল মেলে।
- **৩ডি সবসময় পড়া যায়:** সার্ভার-রেন্ডারড HTML-এ সব কার্ড থাকে; পর্দার বাইরের কার্ড `aria-hidden`, `prefers-reduced-motion`-এ CSS নিজেই স্টেজ ভেঙে গ্রিড করে দেয় (JS-এর অপেক্ষা নেই)। অটোপ্লে ডিফল্ট বন্ধ; চালু করলে hover/ফোকাস/ট্যাব-লুকানোতে থামে (WCAG 2.2.2)।
- **অ্যাডমিনে এখন সম্পাদনা:** নাম, পদবি, স্তর, মেয়াদ, পরিচিতি (bn/en), ফেসবুক/ইমেইল, ছবি বদল/সরানো, `is_active` — আগে শুধু যোগ ও মুছে ফেলা যেত।
- **মাপা:** ৮০৮ টেস্ট পাস · axe ৬৬ লোডে ০ ভায়োলেশন · perf বাজেট ২৩ রুটে পাস (`/committee` LCP ১,২২০ ms, CLS ০.০৩৮) · Lighthouse ৬ রুটে perf ৯৬–৯৯ / a11y ১০০ / bp ১০০ / SEO ১০০।
- **বাকি:** মাইগ্রেশন লাইভে চালানো, ২৩ জনের ছবি-পরিচিতি আপলোড, উপদেষ্টার নাম। বিস্তারিত: `docs/PLAN-2026-12-28-COMMITTEE-3D-SHOWCASE.md`

#### চতুর্থ ঢেউ — লগইন-পিছনের ভারী পাতাও হালকা

আগের দুই ঢেউ শেষ করেছিল ১৫টি পাতায়। এবার বাকি সবচেয়ে ভারী ৮টি (এবং তাদের টেনে আনা শেয়ার্ড কম্পোনেন্টগুলো):

| রুট | আগে | পরে |
|---|---|---|
| `/admin` | 298 kB | **233 kB** |
| `/dashboard` | 296 kB | **231 kB** |
| `/admin/settings` | 289 kB | **224 kB** |
| `/admin/partners` | 289 kB | **224 kB** |
| `/dashboard/dues` | 288 kB | **223 kB** |
| `/admin/seo` | 287 kB | **222 kB** |
| `/admin/media` | 286 kB | **221 kB** |
| `/dashboard/members` | 285 kB | **220 kB** |

সব ক্ষেত্রেই **−৬৫ kB First Load JS**। ৭০টি রুটের গড় এখন **২৪০.৭ kB**।

**আসল কৃতিত্ব শেয়ার্ড কম্পোনেন্টগুলোর:** একটি পাতা হালকা করেও লাভ হয় না যদি তার ভেতরের কম্পোনেন্ট supabase-js টেনে আনে। তাই এই ফাইলগুলোও লেজি করা হলো — এতেই ~৪০টি অ্যাডমিন পাতা একসাথে হালকা হয়েছে:

- `lib/activity.ts` — `logActivity()` এখন ভেতরে `await import(...)` করে (প্রায় প্রতিটি অ্যাডমিন পাতা এটি ডাকে)
- `components/admin/TrafficCard.tsx`, `components/admin/OverviewParts.tsx`
- `components/dashboard/`: `DashboardShell` (সব `/dashboard/*`-এর খোলস), `MyProfileCard`, `ActiveRequests`, `AlertSettings`, `AlertDelivery`, `TodayTasks`, `DonorPanels`, `PermissionCenter`, `PermissionHistory`, `PhoneAccessPanel`, `CampaignAccess`

**নতুন হেল্পার:** `src/lib/supabase/lazy.ts` → `getBrowserClient()`। নতুন কোডে এটিই ব্যবহার করুন; পুরোনো পাতাগুলোয় `useMemo`-ঘেরা `getClient` আছে, ধীরে ধীরে সরানো হবে। `createBrowserClient` একই URL/key-এ একটিই ইনস্ট্যান্স দেয়, তাই বারবার ডাকা নিরাপদ।

**দুটি আসল বাগও ঠিক হলো এই সুবাদে:**
1. `TodayTasks`-এর এফেক্টে চাঙ্ক লোড ব্যর্থ হলে unhandled rejection হতো → এখন `.catch()` দিয়ে "সংখ্যা পাওয়া যায়নি" অবস্থায় থাকে (ভুয়া শূন্য দেখায় না)। `TrafficCard`, `AlertSettings`, `DashboardShell`-এও একই।
2. `admin/media`-র "বারবার মোছা আটকাও" টেস্ট দেখাল mutex ঠিকই কাজ করছে, কিন্তু confirm এখন চাঙ্ক লোডের পরে ডাকা হয় — টেস্ট `waitFor` দিয়ে সঠিকভাবে লেখা হলো।

**বাকি (পরের ঢেউ):** আরও ~৪৫টি অ্যাডমিন/ড্যাশবোর্ড পাতা এখনো স্ট্যাটিক `createClient` আমদানি করে (প্রতিটি ~২৮৩ kB)। একই কৌশলে নামালে গড় ~২৪০ → ~২০০ kB-এর নিচে আসবে।


#### পঞ্চম ঢেউ — শেষ ৪১টি ফাইল, প্রতিটি রুট ~২১০ kB-তে

চতুর্থ ঢেউয়ের পরে খোঁজ নিয়ে দেখা গেল বাকি সব ঝাঁঝালো জায়গা একটাই: **২৯টি পাতা ও ১২টি কম্পোনেন্ট** তখনো `import { createClient } from "@/lib/supabase/client"` স্ট্যাটিকভাবে করছিল। প্রতিটির রূপান্তর একই — কম্পোনেন্টে `getBrowserClient()`, পাতায় ফাংশনের ভেতরে `const supabase = await getBrowserClient()`, আর ডিপেন্ডেন্সি-অ্যারে থেকে `supabase` বাদ।

| রুট | আগে | পরে |
|---|---|---|
| `/reset-password` | 277 kB | **211 kB** |
| `/register` | 277 kB | **211 kB** |
| `/notifications` | 275 kB | **209 kB** |
| `/dashboard/settings` | 283 kB | **217 kB** |
| `/dashboard/approvals` | 277 kB | **211 kB** |
| `/admin/trash` | 282 kB | **216 kB** |
| `/admin/broadcast` | 278 kB | **212 kB** |
| `/track` | 282 kB | **217 kB** |
| `/dashboard/finance` | 283 kB | **218 kB** |
| `/dashboard/dues/receipts/[id]` | 286 kB | **221 kB** |
| `/admin/media-coverage` | 285 kB | **220 kB** |
| `/admin/donation-methods` | 285 kB | **220 kB** |
| `/admin/committee` | 285 kB | **220 kB** |
| `/admin/donations` | 284 kB | **219 kB** |

মোট **৩৩টি রুটে −৬৫/-৬৬ kB**, একসাথে **−২,০৮৭ kB**। একটিও রুট ভারী হয়নি। ৯২টি রুটের গড় **২১২.১ → ১৮৯.৪ kB**; শেয়ার্ড চাঙ্ক অপরিবর্তিত (১০৩ kB)।

**শেয়ার্ড কম্পোনেন্টও এখন ক্লায়েন্টহীন:** `Navbar`, `EmergencyBanner`, `NotificationBell`, `LiveRequestAlert`, `RequesterFollowUp`, `admin/AdminShell`, `admin/CampaignManagement`, `donors/DonorPhoneRequestDialog`, `donors/DonorPhoneRequestStatus`, `home/ActivityFeed`, `home/DonationSection`, `home/Leaderboard`। আগে `Navbar` প্রতিটি পাতা রেন্ডারে একটি Supabase ক্লায়েন্ট (ও auth-লিসেনার) তৈরি করত — এখন শুধু লগআউটে দরকার হয় তখনই।

**দুটি এফেক্ট নতুন করে async IIFE-তে লেখা হলো** (`reset-password`, `track/TrackClient`) — ওখানে `.then()`-চেইন সরাসরি ছিল, তাই `await` আনার জন্য খোলস বদলাতে হয়েছে; সাথে `useMemo`-নির্ভরতা বাদ পড়ায় অপ্রয়োজনীয় পুনঃরেন্ডারও কমল।

**যাচাই (সব সবুজ):** `tsc` পরিষ্কার, `eslint` পরিষ্কার, `next build` ঠিক, `check-release-suite` OK, vitest **৭৯০ পাস / ১ স্কিপ, ০ unhandled**, browser-smoke ২৭ দৃশ্য পাস, axe **৬৪ লোডে ০ ভায়োলেশন**, perf বাজেট পাস (২২ রুট, LCP গড় ৮৪৮ ms, সর্বোচ্চ ১,২২৮ ms, CLS সর্বোচ্চ ০.০৯৩৪)।

#### ষষ্ঠ ঢেউ — অভিধান থেকে মৃত অনুবাদ বাদ, zod সাবমিটে লেজি

পঞ্চম ঢেউয়ের পরে চাঙ্ক-বিশ্লেষণে ধরা পড়ল আসল ভার: `/contact` ২৪৮ kB-এর মধ্যে **৯৭ kB gzip** শুধু অনুবাদ-অভিধান (`src/lib/i18n-dict/*`, ৪১৭ kB raw, একটাই চাঙ্ক), আর **২৫ kB** zod। দুটোই এখন হালকা হলো।

**১) মৃত অনুবাদ বাদ (৩১০টি এন্ট্রি, ~৩৬ kB টেক্সট)।** `tr()` বাই-ভ্যালু অনুবাদক — চাবি হলো কল-সাইটের হুবহু লেখা। অর্থাৎ যে এন্ট্রির লেখা কোথাও নেই, সেটি কখনো মিলবেই না; শুধু বাইট খায়। বাদ দেওয়ার আগে তিন স্তরের যাচাই:

- **সোর্স-স্ক্যান** — প্রতিটি চাবি `src/**`-এ (কমেন্ট, ডেটা, টেস্টসহ) হুবহু আছে কি না; NFC + হোয়াইটস্পেস নরমালাইজ করে।
- **প্রোডাকশন ডেটাবেস** — পেজে `tr()` ডেটাবেসের লেখাতেও চলে (`blog`, `committee`, `donors`), তাই কানেক্টরের মাধ্যমে আসল ডেটার সব লেখার কলাম পড়ে মিলিয়ে দেখা হয়েছে। সেখানে কোনো "মৃত" চাবি পাওয়া যায়নি।
- **টেস্ট-লিটারেল** — কোনো টেস্ট যে লেখা দাবি করে, সেটি রাখা হয়েছে (`copy-voice.test.ts`)।

`copy.ts`-এ দুই দিকের ম্যাপ (`CODEX` বাংলা→ইংরেজি, `EN_COPY` ইংরেজি→বাংলা) একসাথে বাদ দেওয়া হয়েছে, এবং `copy.test.ts`-এর দুটি ইনভেরিয়েন্ট (প্রতিটি জোড়ার দুই দিক মিলতে হবে) স্ক্রিপ্টেই সিমুলেট করে ফিক্সপয়েন্টে পৌঁছে তবেই লেখা হয়েছে।

**প্রমাণ:** পরিবর্তনের আগে ও পরে `next start` + Chromium দিয়ে **৩৫টি রুট × দুই ভাষা (bn/en)**-এর `body.innerText` স্ন্যাপশট নেওয়া হয়েছে — **৭০ পাতায় একটি অক্ষরও বদলায়নি**।সঙ্গে vitest ৭৯০ পাস, axe ৬৪ লোডে ০ ভায়োলেশন, browser-smoke ২৭ দৃশ্য পাস।

**২) zod সাবমিটে লেজি।** পাঁচটি ফর্ম (`/request-blood`, `/contact`, `/become-donor`, `/volunteer`, নিউজলেটার) স্কিমা আমদানি করত মডিউল-স্কোপে। এখন `await import("@/lib/validation")` সাবমিট হ্যান্ডলারের ভেতরে — প্রথম বান্ডলে zod থাকে না (২৫ kB gzip সাশ্রয়)। যাচাই আগের মতোই হয়, শুধু ত্রুটি-চিহ্ন বসতে এক টিক দেরি — তাই দুটি টেস্ট (`RequestBloodClient.test.tsx`, `browser-smoke.mjs`) `waitFor` দিয়ে সঠিকভাবে লেখা হলো, দুর্বল করা হয়নি।

| রুট | আগে | পরে |
|---|---|---|
| `/contact` | 248 kB | **204 kB** |
| `/` | 250 kB | **206 kB** |
| `/volunteer` | 240 kB | **198 kB** |
| `/become-donor` | 247 kB | **205 kB** |
| `/request-blood` | 253 kB | **212 kB** |
| বাকি ৬৩টি রুট | — | **−১৫ kB** |

৯২ রুটের গড় **১৮৯.৪ → ১৭৭.৩ kB**; শেয়ার্ড চাঙ্ক ১০৩ kB অপরিবর্তিত। চারটি হালকা রুট (`/transparency`, `/organizations`, `/organizations/[slug]`, `/events`) +১ kB — ওয়েবপ্যাকের চাঙ্ক-সীমানা সরে যাওয়ায়, কার্যত অপরিবর্তিত।

**বাকি:** এখন সবচেয়ে ভারী রুটগুলো ~২১০ kB-এর নিচে; এরপরের বড় খরচ শেয়ার্ড React চাঙ্ক (৯৮ kB gzip) আর বাকি অনুবাদ-অভিধান (~৮০ kB gzip) — দ্বিতীয়টার জন্য প্রতি-রুট অভিধান ভাগ করা দরকার, যা আলাদা রাউন্ডের কাজ।

**Phase 4 বাকি:** `/donate`-এ অ্যামাউন্ট/খরচ-ভাগ ভিজ্যুয়ালাইজ, `/certificate` পলিশ, `/media` ও `/transparency`-র ডকুমেন্ট-ভিউয়ার।

**Phase 2 বাকি (owner-নির্ভর):** `/emergency` "শেষ যাচাই" তারিখ (সিদ্ধান্ত D2), `/donors`-এ map/list টগল।


#### সপ্তম ঢেউ — Lighthouse গেট (Performance + A11y + Best-Practices + SEO, একসাথে)

এতদিনের তিনটি গেট আলাদা আলাদা প্রশ্নের উত্তর দিত: `test:perf` শুধু LCP/CLS/TTFB, `test:a11y` শুধু axe, আর **SEO-র দিকটা কোনো গেটেই ধরাছোঁয়ার বাইরে ছিল** (meta description, crawlable anchor, robots, image alt)। Lighthouse চারটি ক্যাটাগরি একসাথে মাপে — তাই এটি যোগ হলো ষষ্ঠ (এবং শেষ) স্বয়ংক্রিয় গেট হিসেবে: `npm run test:lighthouse`।

| রুট | Performance | Accessibility | Best-Practices | SEO |
|---|---|---|---|---|
| `/` | 99 | 100 | 100 | 100 |
| `/request-blood` | 98 | 100 | 100 | 100 |
| `/donors` | 99 | 100 | 100 | 100 |
| `/blog` | 97 | 100 | 100 | 100 |
| `/contact` | 99 | 100 | 100 | 100 |

থ্রেশহোল্ড: perf ≥ ৯০, a11y ≥ ৯৫, best-practices ≥ ৯৫, SEO ≥ ৯৫ (`LH_MIN_PERF`, `LH_MIN_A11Y`, `LH_MIN_BP`, `LH_MIN_SEO` দিয়ে বদলানো যায়)। স্ক্রিপ্ট নিজেই `next start` তোলে, Supabase-এর জায়গায় লোকাল স্টাব বসায়, আর `@sparticuz/chromium` + CDP-তে Lighthouse চালায় — তাই হোস্টেড ডেটা বা বাইরের নেটওয়ার্ক ছোঁয় না।

**প্রথম চালানোর ফল ছিল ৬১/৭১।** কারণ অ্যাপ নয় — হারনেসের দুটি ত্রুটি, দুটোই ঠিক করা হয়েছে:

1. **`chromium.args`-এ `--single-process`।** `@sparticuz/chromium`-এর ডিফল্ট ফ্ল্যাগ সেট ল্যাম্বডা-স্টাইলের (ব্রাউজার আর রেন্ডারার একই প্রসেসে)। তাতে Lighthouse-এর ট্রেসে **৭০০–৮০০ ms "Unattributable" long task** ওঠে — অথচ FCP/LCP ০.৬ সেকেন্ড। TBT-ই একমাত্র আসল ফেলার ছিল (৩,২০০ ms)। মাল্টি-প্রসেস ফ্ল্যাগে (`--no-sandbox --disable-gpu --disable-dev-shm-usage --disable-extensions`) TBT **০ ms**, perf ৬১ → ৯৯। পাঠ: **স্কোর যখন অ্যাপের মাপা সময়ের সঙ্গে মেলে না, ট্রেসে দেখুন কোন টাস্ক কারও নামে না।**
2. **স্টাবে CORS preflight-এর উত্তর ছিল না।** Supabase ক্লায়েন্ট `apikey`/`authorization` হেডার পাঠায় → ব্রাউজার OPTIONS preflight করে → স্টাব শুধু `allow-origin` দিত, `allow-headers` দিত না → কনসোলে error → best-practices ৯৬। এখন OPTIONS আলাদা সামলানো হয় (`allow-headers` রিকোয়েস্ট-হেডার ইকো করে) → ১০০।

**একটি সচেতন ব্যতিক্রম:** স্যান্ডবক্স থেকে `res.cloudinary.com`-এ রুট নেই, তাই `/blog`-এর `next/image` অপটিমাইজার ছবি আনতে না পেরে ৫০০ দেয় আর Lighthouse সেটাকে console error ধরে। ওই নির্দিষ্ট এরর (URL-এ `/_next/image`) বাদ দিয়ে ক্যাটাগরি স্কোর আবার হিসাব হয় — রিপোর্টে `environmentNoise` ও `scoreBeforeNoiseFilter` হিসেবে দেখা যায়, অর্থাৎ ফিল্টারটা লুকানো নয়। `LH_IGNORE_ERRORS` দিয়ে প্যাটার্ন বদলানো যায়।

**নোট:** Lighthouse-এর স্কোর `test:perf`-এর বিকল্প নয় — `test:perf` আসল মোবাইল-শর্তে (১.৬ Mbps, ৪× CPU) ২২টি রুট মাপে, Lighthouse ডেস্কটপ প্রোফাইলে ৫টি মূল রুটের SEO/a11y/bp যাচাই করে। `LH_FORM_FACTOR=mobile` দিলে মোবাইল-সিমুলেশনও চালানো যায় (লোকাল সার্ভারে অস্থির, তাই ডিফল্ট নয়)।

### Phase 0 — ডিজাইন সিস্টেম v3 (১ সপ্তাহ) — ভিত্তি ✅ সম্পন্ন (2026-12-28)
- **নতুন টোকেন:** `--shadow-glow`, `--radius-xl`, `--space-*` স্কেল, `text-display` clamp (hero ২.২৫→৩rem fluid)।
- **নতুন atomics:** `HeroImage` (Cloudinary + blur), `ProgressSteps` (ফর্ম stepper), `Countdown` (লাইভ refresh), `Avatar` (initials + photo), `Timeline` (track/request), `ShareButtons` (WhatsApp/FB/copy)।
- **আপগ্রেড:** `PageHeader`-এ `image`/`stats` slot, `Card`-এ `interactive` + `as="a"` লিংক-কার্ড, `Button`-এ `loading` state, `StatTile`-এ `sparkline`।
- **Acceptance:** নতুন পেজ ১ দিনে তৈরি হয়; কোনো ad-hoc class নেই; `view-system.test.tsx` পাস।

### Phase 1 — হোম + সেবা হাব + নেভিগেশন (১–২ সপ্তাহ) — প্রথম ছাপ ✅ সম্পন্ন (2026-12-28, প্রথম সংস্করণ)
- **হোম (`/`):** Hero-তে hero-image + trust-strip (donor-count + "ফোন নম্বর প্রকাশ্য নয়"), BloodGroupFinder-এ count-badge, ServicesPreview-এ featured-৬টি + "সব দেখুন", HomeClosing-এ FAQ + CTA।
- **`/services`:** featured-hero (৩টি বড় কার্ড) + category-anchors (sticky) + recently-used (localStorage) + keyboard-nav (↑↓ Enter)।
- **Navbar/Footer/BottomNav:** scroll-shadow + active-pill + mega-menu polish; Footer-এ newsletter + social + "শেষ আপডেট" তারিখ।
- **Acceptance:** ৩ সেকেন্ডে নতুন দর্শক বোঝে "রক্ত লাগলে এখানে, দিতে চাইলে এখানে"; Lighthouse Performance ≥ ৯০।

### Phase 2 — জরুরি + দাতা প্রবাহ (২ সপ্তাহ) — সবচেয়ে গুরুত্বপূর্ণ ✅ সম্পন্ন (map/list টগল ও যাচাই-তারিখ বাদে)
- **`/request-blood`:** ProgressSteps (রোগী → রক্ত → যোগাযোগ) + inline validation + draft-indicator + success-page (SOS deep-link + "দাতা খুঁজুন" prefill + timeline "এরপর কী হবে")।
- **`/requests` + `/donors`:** live-pulse + urgency-sort + saved-filter + sort-dropdown + map/list toggle (উপজেলা) + claim-flow ("আমি দেব")।
- **`/emergency`:** district-tabs + "শেষ যাচাই" + ভুল-নম্বর রিপোর্ট + offline (service-worker cache)।
- **`/become-donor`:** stepper + consent-explainer + success (certificate teaser + "আপনার ব্যাজ")।
- **Acceptance:** অনুরোধ-শুরু → সফল-জমা ≥ ৬০%; দাতা-খোঁজায় শূন্য-ফল < ২৫% (GA4 দিয়ে মাপা)।

### Phase 3 — স্মার্ট টুলস (১–২ সপ্তাহ) ✅ সম্পন্ন (2026-12-28)
- **`/match`:** animated stepper + result-card + prefill-deep-link।
- **`/track`:** Timeline-view + status-explainer + SOS-link + device-list আগে (ইতিমধ্যে) + print।
- **`/sos`:** template-picker (৩টি টোন: জরুরি/সাধারণ/সচেতনতা) + channel-preview + copy-feedback।
- **`/compatibility`:** interactive matrix (৮×৮) + universal-highlight + "এই গ্রুপের দাতা খুঁজুন"।
- **`/guide` + `/eligibility`:** timeline + food-chart + animated quiz + result-card + NextStepLinks।
- **`/campaigns` + `/donors-roster`:** countdown + venue-map + RSVP + export-CSV + saved-filter।
- **Acceptance:** প্রতিটি টুল ৩ ক্লিকে কাজ শেষ; NextStepLinks থেকে পরের ধাপে যাওয়া ≥ ৪০%।

### Phase 4 — সংগঠন ও কন্টেন্ট (২ সপ্তাহ) ⏳ চলছে (ব্লগ-রিডার সম্পন্ন)
- **`/about`:** story-timeline (২০২৪→২০২৬) + team-cards (photo + role) + values + stats-animated।
- **`/impact` + `/transparency`:** chart (donut/bar) + monthly-filter + receipt-download + "প্রতিটি টাকা কোথায়"।
- **`/blog`:** hero-card + category-filter + reading-progress + related + share; `/blog/[slug]`-এ TOC + author + updated-date।
- **`/events` + `/gallery`:** calendar-view + RSVP + masonry + lightbox + album-filter।
- **`/donate`:** amount-chips (৫০০/১০০০/২০০০) + impact-line + transparency-link + QR + copy-number।
- **`/certificate`:** প্রফেশনাল ডিজাইন (border + seal + QR-verify) + PDF + share।
- **`/faq` + `/contact` + `/volunteer` + `/media` + `/organizations`:** search-FAQ + contact-cards + role-cards + press-cards + partner-cards।
- **Acceptance:** সংগঠনের বিশ্বাসযোগ্যতা স্পষ্ট; blog-এ গড়-পড়া-সময় ↑; donate-এ QR-স্ক্যান ↑।

### Phase 5 — ড্যাশবোর্ড + অ্যাডমিন + AI (২ সপ্তাহ) ⏳ চলছে (KPI + সংখ্যা-লোকেল ঠিক)
- **Dashboard:** data-table (sort/filter/bulk) + chart (finance/dues) + keyboard-shortcut (⌘K) + empty-state polish।
- **Admin:** bulk-action + audit-log-view + report-export + SEO-preview (title/desc/OG)।
- **শান্তি AI:** quick-replies + tool-deep-link ("রক্ত লাগবে?" → `/request-blood` prefill) + voice-waveform + "মানুষের সঙ্গে কথা" handoff।
- **Acceptance:** স্টাফের দৈনন্দিন কাজ ৩০% দ্রুত; AI থেকে টুলে যাওয়া মাপযোগ্য।

### Phase 6 — পলিশ, পারফরম্যান্স, SEO (১ সপ্তাহ) ⏳ চলছে (বান্ডল −৬৬ kB × ৩ পেজ, sitemap/headers ঠিক)
- Image optimization (Cloudinary `f_auto,q_auto,w_*`), font-subset, bundle-split (dynamic import for AI/CommandPalette), Core Web Vitals মনিটরিং।
- SEO: প্রতি পেজে metadata-audit, internal-linking (NextStepLinks), sitemap-স্বয়ংক্রিয়, OG-image-স্বয়ংক্রিয়।
- A11y: `npm run a11y` (৬ রুট) + keyboard-walkthrough + screen-reader-test।
- **Acceptance:** Lighthouse ≥ ৯৫ (Performance/SEO/A11y); `tsc` + `eslint` + `vitest` + `next build` সব পাস।

### Phase 7 — লঞ্চ ও মনিটরিং (চলমান) 🟢 কোয়ালিটি-গেট সম্পূর্ণ: `test:browser` + `test:a11y` + `test:perf` + `test:lighthouse`; নথি `docs/LAUNCH-CHECKLIST-2026-12-28.md`
- GA4 ইভেন্ট চালু (`tool_view`, `request_start/submit`, `donor_search`, `emergency_call`) — PII ছাড়া।
- সাপ্তাহিক ১৫-মিনিট রিভিউ: কোন ধাপে মানুষ থামছে → পরের সপ্তাহের অগ্রাধিকার।
- A/B (শুধু কপি/CTA, ডেটা-ভিত্তিক): হিরো-CTA, donate-amount, request-ফর্ম-ক্রম।

---

## ৬. প্রতিটি পেজের "সেরা" করার চেকলিস্ট (এক নজরে)

| পেজ | অবশ্যই থাকবে |
|---|---|
| সব পাবলিক পেজ | PageHeader + Breadcrumbs + metadata + loading + error + EmptyState + NextStepLinks + mobile-sticky-CTA (যেখানে প্রযোজ্য) |
| ফর্ম-পেজ (request/become-donor/contact/volunteer) | FormField + inline-validation + draft + sticky-submit + success-next-action |
| তালিকা-পেজ (donors/requests/roster/events/blog) | SearchField + FilterBar + sort + saved-filter + skeleton + empty-state |
| টুল-পেজ (match/track/sos/compatibility/guide/eligibility) | interactive-widget + result-card + print + NextStepLinks |
| কন্টেন্ট-পেজ (about/impact/transparency/gallery/media) | hero-image + chart/timeline + share + updated-date |
| ড্যাশবোর্ড/Admin | Card + Badge + SearchField + data-table + bulk-action + audit |

---

## ৭. ঝুঁকি ও সিদ্ধান্ত (Owner-এর জন্য)

| # | সিদ্ধান্ত | প্রস্তাব |
|---|---|---|
| D1 | GA4 ID (`site_settings.ga_id = null`) | `/admin/seo`-তে `G-XXXXXXXXXX` বসানো — নইলে funnel মাপা যাবে না |
| D2 | Telegram alert (কোড তৈরি, live নয়) | পরীক্ষামূলক অনুরোধে যাচাই; live হলে claim-flow দ্রুত হবে |
| D3 | Hero/gallery ছবি | আসল শিবিরের ছবি (Cloudinary) — stock নয়; না থাকলে illustration |
| D4 | দাতা-সংখ্যা (৮ → ১০০+) | UI-এর পাশাপাশি ক্যাম্পেইন + Facebook-শেয়ার — খালি UI-ও খালি দেখাবে |
| D5 | "শেষ যাচাই" তারিখ (emergency) | ডেটা-মালিকের সিদ্ধান্ত — প্রতিটি কার্ডে দেখানো হবে |

---

## ৮. পরবর্তী ধাপ — অনুমোদনের পর

1. **Phase 0** (ডিজাইন সিস্টেম v3) — নতুন atomics + টোকেন।
2. **Phase 1** (হোম + সেবা হাব) — লাইভ প্রিভিউতে দেখা যাবে।
3. তারপর Phase 2 → 7 ক্রমানুসারে, প্রতিটি Phase শেষে `tsc` + `eslint` + `vitest` + `next build` + `a11y` + browser-smoke।

> কোন Phase দিয়ে শুরু করব? প্রস্তাব: **Phase 0 + Phase 1** (ভিত্তি + হোম/সেবা-হাব) — সবচেয়ে বেশি দৃশ্যমান উন্নতি, সবচেয়ে কম ঝুঁকি।
