# নতুন UI — ফাউন্ডেশন + পাবলিক পেজ (v2)

**তারিখ:** ২০২৬-১২-০৭ · **শাখা:** `arena/bd6f94d3-shantichakrabloodsocietysunamg`
**দিক:** “আধুনিক অ্যাপ (app-like)” · **ব্র্যান্ড:** একই নীল `#0B4F9C` + লাল `#D62828`
**স্কোপ:** ডিজাইন ফাউন্ডেশন + ৩১টি পাবলিক পেজ (auth/dashboard/admin আগের মতোই, কিন্তু নতুন টোকেন পেয়ে গেছে)

---

## ১. যা বদলেছে — এক নজরে

| আগে | এখন |
|---|---|
| ৩টি ধূসর সিস্টেম (`zinc` ৫৭ ফাইল + `slate` ৩৮ ফাইল + `ink/canvas`) | **একটাই semantic টোকেন সেট** (`bg-surface`, `text-ink-2`, `border-line`) |
| ডার্ক মোড = globals.css-এ **৬২ লাইন + ৬৭টি `!important`** | ডার্ক মোড = **ডিজাইন টোকেনেই** (একই ক্লাস, আলাদা মান) — `!important` ওভাররাইড ০ |
| ফন্ট `Hind Siliguri` শুধু tailwind config-এ নাম ছিল, **লোড হতো না** | preconnect + `fonts.googleapis` স্টাইলশিট — বাংলা টাইপোগ্রাফি এখন সত্যিই দেখা যাবে |
| `!px-3 !py-2` দিয়ে বাটন ছোট করা (৪০+ জায়গা) | `.btn-sm / .btn / .btn-lg / .btn-icon` — size variant |
| পেজ হেডার ৪ রকম (২৩টি হাতে লেখা `h1`, ১১টি gradient hero, ১৪টি সাদা) | একটি `PageHeader` কম্পোনেন্ট + দৃশ্যমান breadcrumb |
| সেকশন শিরোনামে ২টি ডুপ্লিকেট `SectionHeading` (একটি অব্যবহৃত) | একটি `ui/SectionHeading` — `align="left"` ডিফল্ট |
| কোনো `loading.tsx` নেই | ১৩টি রুটে `PageSkeleton` (layout লাফায় না) |
| ৮টি টপ-লেভেল nav লিংক + মেগা-মেনু | ৩টি লিংক + একটাই “সেবা” hub, মোবাইলে গ্রুপ করা শিট |
| হোমপেজে ১০টি সেকশন, ৩ সারি CTA | app-style হোম: hero → stats → ২টি কাজ → live → সেবা → বিশ্বাস → গল্প → FAQ |

---

## ২. নতুন ডিজাইন টোকেন

`globals.css`-এ `:root` ও `.dark` — দুটোতেই একই ভেরিয়েবল:

```
--bg / --surface / --surface-2 / --surface-3   → পেজ, কার্ড, inset, muted
--line / --line-strong                          → বর্ডার
--ink / --ink-2 / --ink-3                       → প্রাইমারি / সেকেন্ডারি / টারশিয়ারি টেক্সট
--tint                                          → ব্র্যান্ড টিন্ট (icon tile, chip)
--shadow-xs / sm / card / card-hover / float / sheet
```

Tailwind-এ এগুলো এভাবে পাওয়া যায়:
`bg-surface`, `bg-surface-2`, `text-ink`, `text-ink-2`, `text-ink-3`, `border-line`, `bg-tint`, `shadow-card`
→ **নতুন কোনো কম্পোনেন্ট লিখলে `zinc-`/`slate-`/`bg-white` ব্যবহার করবেন না।**

### টাইপ স্কেল (বাংলার জন্য টিউন করা)

`text-hero-lg` · `text-hero` · `text-title-lg` · `text-title` · `text-title-sm` · `text-ui-lg` · `text-ui-base` · `text-ui-sm` · `text-ui-xs`

লাইন-হাইট বাংলা হেডলাইনের জন্য ১.৩২, বডি ১.৬৫–১.৭।

### কম্পোনেন্ট লেয়ার (সব পেজে পাওয়া যায়)

`.card` `.card-hover` `.card-flat` `.inset-panel` `.list-card` `.row` `.row-tap` `.row-divide`
`.btn .btn-sm .btn-lg .btn-icon` + `.btn-primary .btn-blood .btn-outline .btn-ghost .btn-white .btn-dark`
`.input` `.label` `.help` `.chip` `.eyebrow` `.page-title` `.section-title` `.muted` `.subtle` `.skeleton` `.scroll-x`

### নতুন React প্রিমিটিভ (`src/components/ui/`)

| কম্পোনেন্ট | কাজ |
|---|---|
| `PageHeader` | eyebrow · title · description · actions · **breadcrumb** · tone(app/plain/brand) |
| `Button` / `ButtonLink` | variant + size, `Link` সাপোর্ট |
| `StatTile` | যেকোনো পরিসংখ্যান কার্ড (icon, tone, link) |
| `EmptyState` | খালি/এরর/ফলাফল নেই — একই অভিজ্ঞতা |
| `Sheet` | মোবাইল bottom-sheet + **focus trap**, Escape, scroll lock, focus restore |
| `Tabs` | URL-ভিত্তিক tab (share/SEO-safe) |
| `FilterBar` / `FilterChip` | মোবাইলে হরাইজন্টাল স্ক্রল ফিল্টার |
| `Skeleton` / `CardSkeleton` / `GridSkeleton` / `PageSkeleton` | লোডিং অবস্থা |

---

## ৩. নতুন হোমপেজ (`/`)

1. **Hero** — এক মেসেজ, দুইটি CTA (রক্ত লাগবে? / দাতা খুঁজুন), নিচে ৮ গ্রুপের লাইভ কাউন্ট; “ফোন নম্বর কখনো প্রকাশ্য নয়” ট্রাস্ট লাইন
2. **পরিসংখ্যান** — ৪টি `StatTile` (দাতা · চলমান অনুরোধ · সাহায্যপ্রাপ্ত রোগী · উপজেলা) — hero-এর সঙ্গে ওভারল্যাপ
3. **ট্রাস্ট স্ট্রিপ** — স্বেচ্ছাসেবী · ২৪/৭ · ফ্রি · ২০২৪
4. **দুই বড় কাজ** — লাল কার্ড “এখনই রক্ত দরকার?” + সাদা কার্ড “রক্তদাতা হোন”
5. **গ্রুপভিত্তিক প্রস্তুত দাতা** — ৮টি সারি, availability bar + Critical/Low/Good লেবেল
6. **লাইভ রক্তপ্রার্থী** (আগের মতোই, নতুন কার্ড)
7. **সেবা** — ৮টি কার্ড, এক লাইনে “সব সেবা”
8. **সামঞ্জস্যতা** — ইন্টার‌্যাক্টিভ চার্ট (এখন বাংলা ফ্যাক্টসহ)
9. **ফিচার্ড দাতা** — consent-scoped, নতুন `DonorCard`
10. **কর্মসূচি → সাফল্যের গল্প → FAQ → সহযোগী → নিউজলেটার → শেষ CTA**

> ⚠️ **বাগ ফিক্স:** আগে “বাঁচানো জীবন” = `livesSaved || donorCount` — মানে ০ হলে **দাতার সংখ্যাই** দেখাচ্ছিল। এখন `impact_stats` থেকে আসল সংখ্যা, না থাকলে ০।

---

## ৪. শেল (প্রতিটি পেজে)

- **Navbar (ডেস্কটপ):** লোগো · দাতা · জরুরি · আমাদের সম্পর্কে · সেবা (মেগা-মেনু) · সার্চ (Ctrl K) · থিম · ভাষা · অ্যাকাউন্ট · **“রক্ত লাগবে?” লাল বাটন**
- **Navbar (মোবাইল):** লোগো · থিম · মেনু → ফুল-স্ক্রিন শিট: সার্চ, বড় লাল CTA, **৩টি গ্রুপে ২২টি লিংক**, লগইন/ড্যাশবোর্ড; Escape/স্ক্রল-লক/ফোকাস রিস্টোর
- **BottomNav:** হোম · দাতা · **(কেন্দ্রে) রক্ত লাগবে?** · সেবা · অ্যাকাউন্ট — কেন্দ্রের বাটন উঁচু, active indicator
- **Footer:** ৪ কলাম (ব্র্যান্ড + ৩টি লিংক গ্রুপ), সরাসরি ফোন/ইমেইল/ঠিকানা, জরুরি নম্বর বাটন, গোপনীয়তা/শর্তাবলী

---

## ৫. স্ক্রিপ্টে রূপান্তর (৩১ পাবলিক পেজ)

সব পাবলিক পেজে স্বয়ংক্রিয়ভাবে প্রয়োগ হয়েছে:

- `bg-zinc-*` / `bg-white` / `bg-canvas` → `bg-surface`, `bg-surface-2`, `bg-surface-3`
- `text-ink/50·60·70` → `text-ink-2` / `text-ink-3`
- `border-zinc-*` → `border-line`
- সব `dark:*` ওভাররাইড **মুছে ফেলা** (টোকেনই ডার্ক মোড সামলায়)
- `ui-surface-card` → `border border-line bg-surface shadow-xs`
- `btn-x !px-* !py-*` → `btn-x btn-sm`
- `section-title` (h1 হিসেবে) → `page-title` (একই স্কেল সব পেজে)
- ডেকোরেটিভ gradient হারলাইন সরানো

**যাচাই:** `tsc` ✅ · `vitest` ৭৮/৭৮ ✅ · `next build` ৭০/৭০ পেজ ✅ · ২৫টি পাবলিক রুট HTTP 200 ✅ · CSS-এ `--surface/--ink` টোকেন কম্পাইল হয়েছে ✅

---

## ৬. এখনো বাকি (পরের ধাপ)

1. **ব্রাউজার-লেভেল ভিজ্যুয়াল QA** — ৩২০/৩৬০/৭৬৮/১৪৪০px, ডার্ক মোড, বাংলা হেডলাইন wrapping (এই sandbox-এ Chrome চালানো যায় না)
2. **Auth + Dashboard + Admin** — এখন নতুন টোকেন পেয়ে গেছে, কিন্তু নিজস্ব লেআউট আছে; admin-এর শেয়ার্ড sidebar shell এখনো বাকি
3. **ফন্ট self-host** — `next/font` ব্যবহার করতে Google Fonts বিল্ড-টাইমে দরকার; এখন `<link>` (render-blocking নয়, `display=swap`)
4. **Inline `en ? … : …` কপি (৩২০টি)** — `t()` ডিকশনারিতে সরানো
5. **অবশিষ্ট `text-white`** (লাল/নীল সলিড ব্যাকগ্রাউন্ডে ইচ্ছাকৃত, ঠিক আছে)

---

## ৭. ধাপ ২ — Admin শেল (২০২৬-১২-০৭, commit `7dfe315`)

**সমস্যা ছিল:** ২০টি admin মডিউল আলাদা দ্বীপ — এক মডিউল থেকে অন্যটিতে যাওয়ার কোনো উপায় ছিল না, `/admin` overview-তে ২০টি লিংকের গ্রিড ছাড়া। কোনো server-side guard-ও ছিল না (প্রতিটি পেজে আলাদা ক্লায়েন্ট redirect)।

**এখন:**

| জিনিস | বিস্তারিত |
|---|---|
| `lib/adminNav.ts` | সব মডিউলের **একক উৎস** — ৬টি গ্রুপে (সারসংক্ষেপ · রক্ত সেবা · কনটেন্ট · মানুষ · আর্থিক · সিস্টেম), প্রতিটি আইটেমে `adminOnly` / `finance` ফ্ল্যাগ |
| `AdminShell` | ডেস্কটপে গ্রুপ করা সাইডবার (বর্তমান মডিউল হাইলাইট), মোবাইলে drawer + বর্তমান মডিউলের নাম, রোল-ভিত্তিক মেনু ফিল্টার, access না থাকলে স্পষ্ট নোটিস |
| `app/admin/layout.tsx` | **পুরো `/admin` ট্রি server-side guard** — লগইন না থাকলে `/login?next=/admin` |
| `login` | `?next=` সম্মান করে (open-redirect সুরক্ষিত) — লগইনের পর সরাসরি কাঙ্ক্ষিত মডিউলে |
| `/admin` overview | গ্রুপ করা, রোল-ফিল্টার করা মডিউল গ্রিড (`ADMIN_GROUPS` থেকেই) |
| ১৯টি মডিউল পেজ | নিজেদের `container-page py-10` ও “← ড্যাশবোর্ড” বাটন বাদ — শেল-ই কাঠামো দেয় |

**যাচাই:** `tsc` ✅ · ৭৮/৭৮ টেস্ট ✅ · build ✅ · `/admin` (লগআউট) → `307 /login?next=/admin` ✅

**এখনো বাকি:** `users` ও `settings`-এর মতো admin-only পেজে ক্লায়েন্ট-লেভেল `isAdminRole` চেক আছে (UX-এর জন্য ভালো), কিন্তু **সার্ভার-লেভেল কোর্স-গ্রেইন guard** যোগ করা যায় `redirect()` দিয়ে — চাইলে পরের ধাপে।
