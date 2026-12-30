# পরিকল্পনা — কমিটি পোরশন + ৩ডি স্লাইডশো (প্রতিষ্ঠাতা → উপদেষ্টা → সভাপতি → সদস্য)

**তারিখ:** ২০২৬-১২-২৮ · হালনাগাদ ২০২৬-১২-৩০ · **অবস্থা:** ✅ কার্যকর ও **লাইভে প্রয়োগ করা** — হোমপেজের সেকশন (`#committee`), `phase18` চালানো, ২২ জন সিড করা · **মালিক:** ওনার / কমিটি
**সংশ্লিষ্ট ডক:** `docs/PLAN-2026-12-28-SERVICES-PAGES-MASTERPIECE-UIUX.md` (§৫.০), `docs/LAUNCH-CHECKLIST-2026-12-28.md`

---

## ১. আজ কী আছে, কী নেই

| দিক | এখন |
| --- | --- |
| কোথায় দেখা যায় | শুধু `/about`-এর নিচে তিনটি সমান গ্রিড: প্রতিষ্ঠাতা · উপদেষ্টা · কার্যনির্বাহী (`PeopleGroup`) |
| ছবি | ৫৬×৫৬ px গোল থাম্বনেইল (`SmartImage`, `sizes="56px"`) — বড় ছবি কোথাও নেই |
| ক্রম | `category` (founder/advisor/member) + `order`; **সভাপতি/সাধারণ সম্পাদক আলাদা স্তর নয়** — ওঁরা `member`-এর ভেতরে `role` লেখায় লুকানো |
| তথ্য | `committee_members(id, name, role, category, photo_url, order, created_at, deleted_at)`; `role` মুক্ত লেখা; কোনো পরিচিতি (bio), মেয়াদ বা সামাজিক লিংক নেই |
| অ্যানিমেশন | শুধু `Reveal` (স্ক্রলে ফেড) — কোনো ক্যারাউজেল/৩ডি নেই; `framer-motion` নেই এবং যোগ করার পরিকল্পনা নেই |
| ফাঁকা-অবস্থা | `advisors: []` — উপদেষ্টা স্তর এখন খালি; ৫ প্রতিষ্ঠাতার মধ্যে ২ জনের ছবি আছে, ১৮ কার্যনির্বাহীর কারও ছবি নেই |

অর্থাৎ **তথ্যটা আছে, মঞ্চ নেই**। এই পরিকল্পনার কাজ: তথ্য-মডেলে স্তর (tier) যোগ করা, আর তার উপরে একটি স্ট্যান্ডার্ড, প্রফেশনাল ৩ডি কাভারফ্লো স্টেজ বানানো — যা বন্ধ-অবস্থায় (JS নেই, বা reduced-motion) পরিষ্কার গ্রিড হিসেবে পড়া যায়।

**নীতি:** ৩ডি স্টেজ *প্রগ্রেসিভ এনহ্যান্সমেন্ট*। সার্ভার-রেন্ডার করা HTML-এ সব সদস্য থাকবে, JS শুধু ঘোরানো/কীবোর্ড/সোয়াইপ যোগ করবে। কোনো নতুন npm নির্ভরতা নয় — শুধু CSS 3D transform + ~৪ kB ক্লায়েন্ট কোড।

---

## ২. সিদ্ধান্তের সারসংক্ষেপ (সুপারিশ)

1. ~~নতুন পেজ `/committee`~~ → **সিদ্ধান্ত বদল (২০২৬-১২-৩০, প্রতিষ্ঠাতা):** কমিটি **হোমপেজের নিচের অংশ** `#committee`। `/committee` ঠিকানা ৩০৮ রিডাইরেক্ট হিসেবে থাকে, যাতে পুরোনো লিংক না ভাঙে।
2. হোমপেজেই **পুরো স্টেজ + স্তরভিত্তিক তালিকা** (ছবি + পাশে ফেসবুক/ইনস্টাগ্রাম/ইউটিউব/ইমেইল → নাম → পদবি → সংক্ষিপ্ত পরিচিতি)।
3. `/about`-এর তিনটি গ্রিড সরিয়ে সেখানে গণনা-চিপ + `/#committee` লিংক — একই কনটেন্ট দুই জায়গায় নয়।
4. **৫ স্তর:** `founder` · `advisor` · `president` · `secretary` · `executive` (সহ-পদগুলো একই স্তরে, পার্থক্য `role` লেখায়: "সিনিয়র সহ-সভাপতি")।
5. **৩ডি = CSS coverflow**: কেন্দ্রে সক্রিয় কার্ড, দুই পাশে বাঁকানো (§৫)।
6. **অটো-প্লে ডিফল্টে বন্ধ**; চাইলে ৬ সেকেন্ডের স্লাইড + স্পষ্ট pause বাটন (WCAG 2.2.2)।

---

## ৩. তথ্য-মডেল — মাইগ্রেশন `phase18-committee-tier.sql`

`category` রেখে দেওয়া হবে (পুরোনো কোড/অ্যাডমিন ভাঙবে না), পাশে `tier` যোগ হবে:

```sql
alter table public.committee_members
  add column if not exists tier      text,
  add column if not exists term      text,            -- '২০২৬–২০২৭'
  add column if not exists bio       text,            -- বাংলা পরিচিতি (১–৩ বাক্য)
  add column if not exists bio_en    text,
  add column if not exists socials   jsonb not null default '{}'::jsonb,  -- {facebook,email,linkedin}
  add column if not exists is_active boolean not null default true;

-- ব্যাকফিল: category + role লেখা দেখে tier বসানো (একবারই চলে)
update public.committee_members set tier = case
  when category = 'founder' then 'founder'
  when category = 'advisor' then 'advisor'
  when role like '%সভাপতি%'    and role not like '%সহ-%' then 'president'
  when role like '%সম্পাদক%'   and role not like '%সহ-%' and role like '%সাধারণ%' then 'secretary'
  else 'executive'
end
where tier is null;

alter table public.committee_members
  alter column tier set default 'executive',
  alter column tier set not null;
alter table public.committee_members
  add constraint committee_tier_chk
  check (tier in ('founder','advisor','president','secretary','executive'));

create index if not exists committee_tier_order_idx
  on public.committee_members (tier, "order") where deleted_at is null;
```

- **RLS/নীতি অপরিবর্তিত** ("Public committee read" = true; লেখা `can_manage_content()`-এর হাতে)। নতুন কলাম টেবিল-ব্যাপী grant-এ কভার হয় — আলাদা column-grant নেই (`phase15`-এ শুধু টেবিল তালিকা)।
- **`scbs_verified_mutation` গার্ড**: `auth.uid() is null` হলে কিছু আটকায় না, তাই migration-এর ব্যাকফিল (postgres হিসেবে) চলবে; কিন্তু অ্যাডমিন প্যানেল থেকে লেখা আগের মতোই verified-session দাবি করবে।
- **রোলব্যাক বিন্দু:** ব্যাকফিলের ফল `select tier, count(*) ... group by 1` দিয়ে মিলিয়ে নেওয়ার আগে কোনো ডেটা মুছবেন না।

**প্রত্যাশিত ফল (এখনকার ডেটায়):** founder ৫ · advisor ০ · president ১ · secretary ১ · executive ১৬ → মোট ২৩।

---

## ৪. পেজের গঠন (`/committee`)

```
┌ Breadcrumbs: হোম › কমিটি ──────────────────────────────────────┐
│ eyebrow: নেতৃত্ব            H1: আমাদের কমিটি ২০২৬–২০২৭         │
│ উপশিরোনাম: প্রতিষ্ঠাতা থেকে কার্যকরী সদস্য — যাঁরা রক্তসেবা      │
│            সুনামগঞ্জে পৌঁছে দেন।                                │
│ [ছোট trust-chip: ২৩ জন · ৫ স্তর · স্বেচ্ছাসেবী]                 │
├ স্তর-ট্যাব (sticky নয়): প্রতিষ্ঠাতা | উপদেষ্টা | সভাপতি |        │
│                          সাধারণ সম্পাদক | কার্যকরী সদস্য        │
├ ৩ডি স্টেজ (§৫) ────────────────────────────────────────────────│
│  [◀]        ▁▂▃ ▟███▙ ▃▂▁          [▶]                          │
│            নাম · পদবি · এক-লাইন পরিচিতি · [প্রোফাইল]           │
│            ● ○ ○ ○ ○   (ডট + "৪ / ২৩")                         │
├ নিচে: সবার তালিকা (গ্রিড) — স্ক্রল করে পড়ার জন্য, JS-নিরপেক্ষ   │
├ JSON-LD: Organization.member[] (Person) — §৮                    │
└ CTA: "কমিটিতে যোগ দিতে চান?" → /volunteer                      │
```

**স্তরক্রম (প্রদর্শনের ক্রম):** `founder → advisor → president → secretary → executive`, প্রতিটির ভেতরে `order` তারপর নাম। স্তর-ট্যাবে ক্লিক করলে স্টেজ সেই স্তরের প্রথম কার্ডে লাফ দেয় (ডিফল্ট: প্রতিষ্ঠাতা)।

**খালি স্তর** (এখন উপদেষ্টা): ট্যাবটি লুকাবে — খালি ৩ডি স্টেজ দেখানো যাবে না; `/about`-এর মতোই `advisors.length > 0` শর্ত।

---

## ৫. ৩ডি স্টেজ — কারিগরি নকশা

### ৫.১ উপাদান-বিভাজন

| ফাইল | ধরন | কাজ |
| --- | --- | --- |
| `src/components/committee/PersonCard.tsx` | সার্ভার | ছবি (`SmartImage`, ৩:৪), নাম, পদবি, মেয়াদ-রিবন, monogram ফলব্যাক |
| `src/components/committee/CommitteeStage.tsx` | ক্লায়েন্ট (~৪ kB) | স্টেট (active index), কীবোর্ড, সোয়াইপ, অটোপ্লে, `aria-live` |
| `src/components/committee/TierTabs.tsx` | ক্লায়েন্ট | স্তর-ট্যাব (স্টেজকে নিয়ন্ত্রণ করে) |
| `src/components/committee/CommitteeStrip.tsx` | সার্ভার | হোমপেজের ৫-জন টিজার |
| `src/app/committee/page.tsx` | সার্ভার | ডেটা, metadata, JSON-LD, SSR স্টেজ + রিডেবল গ্রিড |

### ৫.২ জ্যামিতি (কেন ঠিক এই সংখ্যাগুলো)

স্টেজে `perspective: 1400px`, ট্র্যাকে `transform-style: preserve-3d`। প্রতিটি কার্ডের `--d = index − active`:

| গুণ | সূত্র | কেন |
| --- | --- | --- |
| অনুভূমিক সরণ | `translateX(calc(var(--d) * 44%))` | পাশের কার্ড কেন্দ্রের কার্ডের ~৪৪% গলে দেখা যায় — ক্লাসিক কাভারফ্লো স্পেসিং |
| গভীরতা | `translateZ(calc(abs(var(--d)) * -150px))` | প্রতি ধাপে ১৫০ px পেছনে — বড় পর্দাতেও হারিয়ে যায় না |
| ঘূর্ণন | `rotateY(calc(var(--d) * -32deg))` | ৩২°-এর বেশি হলে মুখ পড়া যায় না; কম হলে ৩ডি বোঝা যায় না |
| স্কেল | `scale(calc(1 − abs(var(--d)) * 0.04))` | অতিরিক্ত গভীরতা-ইঙ্গিত |
| অস্বচ্ছতা | `calc(1 − abs(var(--d)) * 0.18)`, `abs>3` হলে `0` | ৭টির বেশি কার্ড একসাথে নয় (পারফরম্যান্স ও চোখের শান্তি) |
| zIndex | `100 − abs(var(--d))` | কেন্দ্র সবসময় উপরে |

CSS-এ `abs()` সব ব্রাউজারে নেই — তাই JS কার্ডে `--ad` (absolute distance) সেট করবে; **SSR-এ ডিফল্ট active=০** ধরে একই মান ইনলাইন স্টাইলে বসবে, তাই JS ছাড়াও দৃশ্যটি ঠিক থাকে।

```css
.stage { perspective: 1400px; }
.track { transform-style: preserve-3d; }
.card {
  position: absolute; inset-block-start: 0; left: 50%;
  transform:
    translateX(-50%) translateX(calc(var(--d) * 44%))
    translateZ(calc(var(--ad) * -150px))
    rotateY(calc(var(--d) * -32deg))
    scale(calc(1 - var(--ad) * 0.04));
  opacity: calc(1 - var(--ad) * 0.18);
  z-index: calc(100 - var(--ad));
  transition: transform 520ms cubic-bezier(.22,1,.36,1), opacity 520ms;
  will-change: transform, opacity;
}
@media (max-width: 640px) { .card { /* ±৪৪% → ±৩৮%, ঘূর্ণন ২৪° */ } }
```

**শুধু `transform`/`opacity`** অ্যানিমেট হবে — লেআউট/পেইন্ট নয়, তাই মেইন-থ্রেড ফাঁকা থাকে (TBT বাজেট §৭)।

### ৫.৩ ইন্টারঅ্যাকশন

- কীবোর্ড: `←` `→` `Home` `End`; বাটনে ফোকাস থাকলে পেজ স্ক্রল হবে না।
- মাউস/টাচ: ড্র্যাগ ও সোয়াইপ (থ্রেশহোল্ড ৪০ px), `touch-action: pan-y` — উল্লম্ব স্ক্রল কেড়ে নেওয়া যাবে না।
- ডট: প্রতিটি ডট একটি বাটন, `aria-current="true"` সক্রিয়টিতে; ৪৪×৪৪ px হিট-এরিয়া।
- অটোপ্লে: ডিফল্ট **বন্ধ**। চালু করলে ৬ সেকেন্ড, এবং hover · ফোকাস · ট্যাব-লুকানো · `prefers-reduced-motion` — চারটিতেই থামবে, সাথে দৃশ্যমান pause/play বাটন।
- ফোকাস বৃত্ত: `focus-visible` রিং টোকেন (`--ring`) — কার্ড ঘোরানোর সময় ফোকাস হারায় না, ফোকাস সবসময় কন্ট্রোলে থাকে।

### ৫.৪ অ্যাক্সেসিবিলিটি চুক্তি (গেটে যাচাই হবে)

- কনটেইনার: `role="region"` + `aria-roledescription={lang==='bn' ? 'ক্যারাউজেল' : 'carousel'}` + `aria-label="কমিটি সদস্য"`।
- প্রতিটি কার্ড: `role="group"` + `aria-roledescription="স্লাইড"` + `aria-label="{i+1} / {n} — {নাম}, {পদবি}"`।
- **নিষ্ক্রিয় কার্ড `aria-hidden="true"`** এবং তার ভেতরের লিংক `tabIndex={-1}` — নইলে স্ক্রিন-রিডার ২৩টি অদৃশ্য কার্ড পড়বে, আর কীবোর্ড অফ-স্ক্রিন লিংকে আটকে যাবে।
- পরিবর্তনের ঘোষণা: `aria-live="polite"` রিজিয়নে "৪ / ২৩ — নাম, পদবি" — **কেবল ব্যবহারকারীর চাপে**; অটোপ্লেতে `aria-live="off"` (নইলে স্ক্রিন-রিডার অনবরত কথা বলবে)।
- `prefers-reduced-motion: reduce` → **CSS দিয়েই** স্টেজ ভেঙে সাধারণ গ্রিড হবে (JS-এর অপেক্ষা নেই):
  ```css
  @media (prefers-reduced-motion: reduce) {
    .track { display: grid; gap: 1rem; transform: none; }
    .card { position: static; transform: none; opacity: 1; }
    .stage-controls { display: none; }
  }
  ```
- ছবির `alt` = নাম (+ পদবি নয়, নিচের লেখায় আছে)। ছবি না থাকলে monogram কার্ড — `alt=""` + `aria-hidden`, কারণ নাম লেখা অবস্থাতেই আছে।

---

## ৬. ডেটা-প্রবাহ ও ফলব্যাক

```
Supabase committee_members (is_active, tier, order)
   └─ /committee  → SSR (createClient) → tier-এ গ্রুপ → স্টেজ + গ্রিড + JSON-LD
   └─ / (হোম)     → SSR → top 5 (president, secretary, founder) → CommitteeStrip
   └─ DB ব্যর্থ    → src/data/site.ts ফলব্যাক (founders ৫ + volunteers ১৮; tier অনুমান করে)
```

ফলব্যাক ম্যাপিং এক জায়গায় থাকবে (`src/lib/committee.ts`): `tierOf(role, category)`, `groupByTier(list)`, `displayOrder(tier)`. `/about`-এর বর্তমান `category === 'founder'` চেকগুলো এই হেল্পারে যাবে — যাতে নিয়ম দুই জায়গায় আলাদা না হয়।

---

## ৭. পারফরম্যান্স ও গেট বাজেট

| আইটেম | বাজেট | কীভাবে |
| --- | --- | --- |
| নতুন JS | ≤ ৪.৫ kB gzip | কোনো লাইব্রেরি নয়; `useState` + পয়েন্টার ইভেন্ট |
| ছবি | কেন্দ্র ±১ = eager, বাকি সব lazy | `SmartImage priority={ad<=1}`, `sizes="(min-width:1024px) 320px, 60vw"` |
| Cloudinary | কার্ডে `f_auto,q_auto,w_480`, প্রোফাইলে `w_960` | ছোট helper `cloudinaryCard(url, w)` — মূল URL অপরিবর্তিত থাকবে ডেটাবেসে |
| CLS | ০ | স্টেজের নির্দিষ্ট `aspect-[3/4]` + monogram ও একই বক্স |
| LCP (`/committee`) | ≤ ২.৫ s (মোবাইল সিম) | প্রথম কার্ড `priority`, HeroImage নয় |
| TBT | ≤ ২০০ ms | শুধু transform; `will-change` কেবল `ad ≤ 2` |
| Lighthouse (`/committee`) | perf ≥ ৯০ · a11y ১০০ · bp ≥ ৯৫ · SEO ১০০ | নতুন গেটেই যাচাই |

**গেট-তালিকায় যোগ:** `scripts/a11y-sweep.mjs` ROUTES-এ `/committee`, `scripts/perf-budget.mjs` DEFAULT_ROUTES-এ `/committee`, আর Lighthouse-এর ডিফল্ট রুটে (`LH_ROUTES` ডিফল্ট) `/committee`। এর আগে গেট চালালে নতুন পেজ অদৃশ্য থেকে যাবে — এটাই সবচেয়ে সহজ ফাঁক।

**নতুন vitest:** `committee.test.tsx` — (ক) tier গ্রুপিং ও ক্রম, (খ) নিষ্ক্রিয় কার্ডে `aria-hidden` ও `tabIndex=-1`, (গ) `ArrowRight` চাপে active বাড়ে, শেষে গিয়ে ঘোরে, (ঘ) ফাঁকা স্তর লুকায়, (ঙ) ছবি না থাকলে monogram।
**browser-smoke:** `/committee`-তে Tab-যাত্রা — ডট → কার্ড CTA → পরের বাটন, কোনো অদৃশ্য লিংকে ফোকাস পড়ে না।

---

## ৮. SEO ও শেয়ার

- `metadata`: শিরোনাম ও বর্ণনা bn + en (`generateMetadata`, `/about`-এর মতো), canonical `/committee`, OG `type: profile`-নয় বরং `website`।
- **JSON-LD** (`Organization` + `member: Person[]`): প্রতিটি সদস্যের `name`, `jobTitle` (role), `image`, `memberOf` → সংগঠন। প্রথম ৫০ জন পর্যন্ত (তার বেশি হলে ক্রলারের জন্য অকেজো)।
- `BreadcrumbList` (হোম › কমিটি)।
- `sitemap.ts`-এ `/committee` (priority ০.৭, monthly)।
- নেভিগেশন: হেডার "আমাদের সম্পর্কে" ড্রপডাউনে ও ফুটারে "কমিটি" লিংক — `/about`-এর ভেতরেই লুকানো থাকবে না।

**কনটেন্ট:** প্রতিটি সদস্যের ১–৩ বাক্যের পরিচিতি (bio) না থাকলে কার্ড শুধু নাম-পদবি দেখাবে — খালি জায়গা রাখা যাবে না, আর **কোনো পরিচিতি বানানো যাবে না**। bio ও ছবি ওনার-সাপ্লাইড; না এলে monogram।

---

## ৯. অ্যাডমিন ফ্লো (`/admin/committee` আপডেট)

1. ফর্মে `tier` সিলেক্ট (৫টি) + `role` (মুক্ত লেখা, আগের মতো) + `term` + `bio`/`bio_en` + `socials` (facebook/email) + `is_active` টগল।
2. তালিকা স্তর অনুযায়ী গ্রুপড; `order` আগের মতোই (কম = আগে)।
3. ছবি আপলোড আগের Cloudinary পথেই; ৩:৪ সেন্টার-ক্রপ প্রিভিউ (স্টেজে যেভাবে দেখা যাবে ঠিক সেভাবেই)।
4. `is_active=false` → পাবলিক পেজে দেখাবে না, কিন্তু রেকর্ড থাকবে (সাবেক কমিটি)।
5. পুরোনো রেকর্ড (`tier` null) থাকলে migration-এর ব্যাকফিল ধরবে; অ্যাডমিনে `tier` খালি পেলে error দেখাবে (চুপচাপ `executive` ধরে নেবে না)।

---

## ১০. ধাপে ধাপে বাস্তবায়ন

| ধাপ | কাজ | প্রমাণ (definition of done) |
| --- | --- | --- |
| **১. তথ্য** | `phase18-committee-tier.sql` + ব্যাকফিল; অ্যাডমিন ফর্ম/তালিকা | tier বণ্টন ৫/০/১/১/১৬ মেলে; পুরোনো ২৩ রেকর্ডের নাম-ছবি অপরিবর্তিত |
| **২. উপাদান** | `PersonCard`, `CommitteeStage`, `TierTabs`, `src/lib/committee.ts`, i18n কী | vitest ৫টি টেস্ট পাস; JS বন্ধে গ্রিড পড়া যায়; reduced-motion-এ গ্রিড |
| **৩. পেজ** | `/committee` + `/about` স্লিম + হোম টিজার + নেভ/ফুটার + sitemap | তিন পেজে লিংক-চেইন কাজ করে; `/about`-এ ডুপ্লিকেট গ্রিড নেই |
| **৪. SEO** | metadata bn/en, JSON-LD, OG | Rich Results-এ `Organization` + `Person` ভ্যালিড |
| **৫. গেট** | a11y-sweep + perf-budget + Lighthouse + browser-smoke + vitest-এ `/committee` | চারটি গেট সবুজ; `.browser-results/*.json`-এ `/committee` দেখা যায় |

আনুমানিক পরিশ্রম: ধাপ ১ = ছোট (মাইগ্রেশন + ফর্ম), ধাপ ২ = সবচেয়ে বড় (স্টেজ), ধাপ ৩–৫ = মাঝারি। মোট ২ রিভিউ-রাউন্ড।

---

## ১১. ঝুঁকি

| ঝুঁকি | প্রভাব | প্রশমন |
| --- | --- | --- |
| ১৮ কার্যনির্বাহীর কারও ছবি নেই | স্টেজে সব monogram — "প্রফেশনাল" লাগবে না | ধাপ ২-এ monogram-কে ডিজাইন-আইটেম বানানো (ব্র্যান্ড-গ্রেডিয়েন্ট + নামের আদ্যক্ষর), পরে ছবি এলে স্বয়ংক্রিয়ভাবে বদলে যাবে |
| ছবির অনুপাত এলোমেলো (৩:৪, ১:১, ল্যান্ডস্কেপ) | কার্ড দেখতে অসমান | `object-cover` + ৩:৪ ফ্রেম + অ্যাডমিনে ক্রপ প্রিভিউ |
| সংগঠনের রাজনীতি (কে আগে, কে পরে) | ভুল ক্রম প্রকাশ্যে | ক্রম সম্পূর্ণ `order` + `tier`-নির্ভর; ওনার লিখিত অনুমোদন ছাড়া প্রকাশ নয় (D4) |
| স্টেজের ভেতরে লিংক | কীবোর্ড/স্ক্রিন-রিডার জট | §৫.৪-এর `aria-hidden` + `tabIndex=-1` চুক্তি, টেস্টে বাঁধা |
| স্যান্ডবক্সে Cloudinary বন্ধ | `/committee` ছবি ৫০০ → Lighthouse bp কমে | Lighthouse-এ `/_next/image` noise-ফিল্টার ইতিমধ্যেই আছে (PR #120) |
| `/about` থেকে গ্রিড সরানো | কেউ বুকমার্ক করা অংশ হারায় | `/about#committee` → `/committee`-তে ৩০১ রিডাইরেক্ট বা অ্যাংকর রাখা |

---

## ১২. ওনারের সিদ্ধান্ত (উত্তর দিলেই ধাপ ১ শুরু)

| # | প্রশ্ন | সুপারিশ |
| --- | --- | --- |
| **D1** | আলাদা পেজ `/committee` + হোম টিজার — ঠিক আছে? নাকি শুধু হোমপেজে বড় সেকশন? | আলাদা পেজ + হোম টিজার (SEO ও লিংক-শেয়ারের জন্য) |
| **D2** | ২৩ জনের ছবি কে জোগাড় করবেন, কত সময়ে? ছবি না এলে monogram-ই থাকবে — গ্রহণযোগ্য? | হ্যাঁ; প্রথম রিলিজে monogram + যাঁদের ছবি আছে তাঁদের আগে |
| **D3** | উপদেষ্টা স্তর খালি — নাম আছে কি? না থাকলে ট্যাব লুকানো থাকবে | নাম পেলে সাথে যোগ, নইলে লুকানো |
| **D4** | অটোপ্লে চালু থাকবে কি? (বন্ধ = শান্ত, চালু = "স্লাইডশো" অনুভূতি) | ডিফল্ট বন্ধ, পেজে pause/play বাটন |
| **D5** | ২০২৬–২০২৭ মেয়াদই দেখাব, নাকি সাবেক কমিটিও (মেয়াদ-ট্যাব)? | প্রথম রিলিজে শুধু চলমান মেয়াদ |

---

## ১৩. এক নজরে

- **নতুন:** `/committee` (৩ডি কাভারফ্লো + পূর্ণ গ্রিড), `CommitteeStage`/`PersonCard`/`TierTabs`/`CommitteeStrip`, `src/lib/committee.ts`, migration `phase18`, vitest ৫+ কেস, চার গেটে নতুন রুট।
- **বদল:** `/about` (গ্রিড → টিজার), `/` (টিজার স্ট্রিপ), `/admin/committee` (tier/bio/term/socials), `sitemap`, নেভ/ফুটার।
- **নয়:** কোনো নতুন npm নির্ভরতা, কোনো stock ছবি, বানানো পরিচিতি/পদবি, হোমপেজে ভারী ৩ডি।

---

## ১৪. বাস্তবায়ন-লগ (যা কোডে গেছে) — ২০২৬-১২-২৮

প্রস্তাবের সাথে **একটি ইচ্ছাকৃত পরিবর্তন**: স্টেজ এক স্তরে সীমাবদ্ধ নয় — **পুরো কমিটি** একসাথে
ঘোরে, আর স্তর-ট্যাব সেই স্তরের প্রথম সদস্যে লাফ দেয়। কারণ: প্রতিষ্ঠাতা স্তরে ১ জন ছিলেন, ফলে
স্তরভিত্তিক স্টেজ "১ / ১" দেখিয়ে স্লাইডশোর অর্থই হারাত। ট্যাবের `aria-pressed` তখন বর্তমান
সদস্যের স্তর দেখায়।

| যা | ফাইল |
| --- | --- |
| মাইগ্রেশন | `supabase/phase18-committee-tier.sql` (তালিকায় #২১) |
| নিয়ম (এক জায়গায়) | `src/lib/committee.ts` — `tierOf`, `groupByTier`, `orderedMembers`, `tierLabel`, `bioFor`, `initials`, `cardImageUrl` |
| ৩ডি স্টেজ | `src/components/committee/CommitteeStage.tsx` (ক্লায়েন্ট) + `PersonCard.tsx` + `globals.css`-এ `.committee-stage` |
| পাঠযোগ্য তালিকা | `src/components/committee/TierGrid.tsx` (স্তরপ্রতি `h3` + গ্রিড, সামাজিক লিংক) |
| হোম সেকশন | `src/components/committee/CommitteeSection.tsx` — শিরোনাম + স্টেজ + স্তরভিত্তিক তালিকা + CTA |
| পুরোনো ঠিকানা | `src/app/committee/page.tsx` → `permanentRedirect("/#committee")` (৩০৮) |
| ডেটা (সার্ভার) | `src/lib/committee-data.ts` — নতুন/পুরোনো স্কিমা + স্ট্যাটিক ফলব্যাক |
| অ্যাডমিন | `src/app/admin/committee/page.tsx` — **সম্পাদনা/ছবি বদল/ছবি সরান**, tier · মেয়াদ · পরিচিতি (bn/en) · ফেসবুক · ইনস্টাগ্রাম · ইউটিউব · টিকটক · গিটহাব · ইমেইল · `is_active` |
| সংযোগ | ফুটার লিংক, `sitemap.ts`, `/about`-এর তিন গ্রিড → গণনা-চিপ + লিংক |
| টেস্ট | `src/lib/committee.test.ts` (১২), `src/components/committee/CommitteeStage.test.tsx` (৬) |
| গেট | `a11y-sweep` ও `perf-budget`-এ `/committee`; Lighthouse ডিফল্ট রুটে `/committee`; `a11y-sweep` এখন আর্গুমেন্ট নেয় (`node scripts/a11y-sweep.mjs /committee`) |

**মাপা ফল (লোকাল Chromium, এই মেশিনে):**

| গেট | ফল |
| --- | --- |
| `vitest` | ৮০৮ পাস / ১ স্কিপ (১১৫ ফাইল) |
| `test:a11y` (৩৩ রুট × en/bn × ৩৯০px = ৬৬ লোড) | **০ ভায়োলেশন** |
| `test:perf` (২৩ রুট) | LCP গড় ৮৮৪ ms · `/committee` ১,২২০ ms · CLS সর্বোচ্চ ০.০৯৪ → সব বাজেটে |
| `test:lighthouse` (৬ রুট) | perf ৯৬–৯৯ · a11y ১০০ · bp ১০০ · SEO ১০০ |
| বান্ডল | `/committee` ৪.৮ kB পেজ · ২০৩ kB ফার্স্ট-লোড (বাকি পাবলিক পেজের সমান) |

**Lighthouse-এ নতুন পরিবেশ-শব্দ:** গেট নিজের `next start`-এ স্টাব URL বসালেও `NEXT_PUBLIC_*`
**বিল্ডে** ইনলাইন হয়ে যায়, তাই ক্লায়েন্ট-ফেচ পুরোনো `placeholder.supabase.co`-তে গিয়ে DNS-এ
ব্যর্থ হয় → console error → bp কমত। ওই হোস্টটিও `LH_IGNORE_ERRORS`-এর ডিফল্ট তালিকায়
(`/_next/image,res.cloudinary.com,placeholder.supabase.co`) — রিপোর্টে `environmentNoise`
হিসেবে নাম ধরে দেখা যায়।

**পর্দার ছবি (লোকাল বিল্ড, স্যান্ডবক্সে Cloudinary বন্ধ থাকায় ছবির জায়গায় নামের আদ্যক্ষর দেখাচ্ছে — লাইভে আসল ছবি বসবে):**
`docs/screenshots/home-committee-stage.png` · `docs/screenshots/home-committee-mobile.png` · `docs/screenshots/home-committee-grid.png`

**কার্ডের ক্রম (প্রতিষ্ঠাতার নির্দেশ):** ছবি (৪:৫) → নাম → পদবি → ফেসবুক/ইমেইল আইকন → সংক্ষিপ্ত পরিচিতি। স্টেজে শুধু কেন্দ্রের কার্ডের লেখা দেখা যায় (পাশের কার্ডের লেখা কেন্দ্রের কার্ডের গায়ে পড়ে দৃশ্য জট পাকাত); নিচের তালিকায় সবার।

**ছবি বিশাল হয়ে যাওয়া (২০২৬-১২-৩০):** `SmartImage` ভেতরে `next/image fill` ব্যবহার করে — প্যারেন্টে `relative` ছাড়া ছবির কনটেইনিং ব্লক হয় ভিউপোর্ট, আর `overflow-hidden` ছোট বাক্সও ক্লিপ করতে পারে না। ফলে ৪৮px অ্যাভাটার **১২৮০×১০০০** হয়ে পুরো স্ক্রিন ঢেকে দিত (ব্রাউজারে মেপে যাচাই করা)। কমিটি অ্যাডমিন পেজে দুটি, মিলিয়ে পুরো সাইটে **২১ জায়গায়** প্যারেন্টে `relative` যোগ করা হয়েছে; `SmartImage`-এর ডকুমেন্টেশনে নিয়মটা লেখা আছে।

**অ্যাডমিন UI (২০২৬-১২-৩০):** `/admin/*`-এ পাবলিক নেভবার · ফুটার · ফ্লোটিং SOS/চ্যাট · মোবাইলের নিচের ট্যাব বসে অ্যাডমিনের সাইডবার ও ফর্মের ঘরের উপর পড়ত (`PublicChrome` গার্ডে বন্ধ)। কমিটির সদস্য-কার্ডে নাম `truncate`-এ কাটা যেত — সম্পূর্ণ নাম, আলাদা সারিতে ক্রম/লুকানো অবস্থা ও সম্পাদনা/মুছুন বাটন, আর **মুছার আগে নিশ্চিতকরণ** (ভুল করে কারো সারি মুছে যাওয়ার ঘটনা ঘটেছিল)।

**সোশ্যাল আইকন ছবির পাশে (২০২৬-১২-৩০):** প্রতিষ্ঠাতার নির্দেশে ফেসবুক/ইমেইল আইকন ছবির নিচের সারি থেকে সরিয়ে **ছবির ডান ধারে সোজা সারিতে** (`SocialRail`) বসানো হয়েছে — স্টেজ আর নিচের তালিকা, দুই জায়গাতেই একই জিনিস। যে লিংক দেওয়া নেই, সেই আইকনই বসে না (ফেসবুক → ইনস্টাগ্রাম → ইউটিউব → টিকটক → গিটহাব → ইমেইল ক্রমে)।

- অ্যাডমিন হ্যান্ডেল (`@scbs`) বা ডোমেইন (`facebook.com/x`) — যেভাবেই লিখুক, `normalizeSocialUrl()` সঠিক ঠিকানা বানায়; `javascript:`/`data:` জাতীয় স্কিম বাদ পড়ে (লিংক ডেটাবেস থেকে আসে)।
- **কীবোর্ড**: স্টেজে কেবল কেন্দ্রের (আর কম-অ্যানিমেশন মোডে সব) কার্ডের আইকন ট্যাব-ক্রমে ঢোকে (`tabIndex={-1}` বাকিগুলোতে) — নইলে ২২ কার্ডের লিংক পেরোতে হয়রানি, আর `aria-hidden` কার্ডে ফোকাস হারাত।
- আইকন inline SVG (Simple Icons, CC0) — `lucide-react`-এ ব্র্যান্ড আইকন নেই, নতুন npm প্যাকেজও যোগ করা হয়নি।

**লাইভে প্রয়োগ (২০২৬-১২-৩০):**

| কাজ | ফল |
| --- | --- |
| `phase18` মাইগ্রেশন | চালানো হয়েছে (`20261230120243`) — `BEGIN … ROLLBACK` ড্রাই-রানের পরে; ১৪টি কলাম, `committee_tier_chk`, `committee_tier_order_idx`; RLS নীতি অপরিবর্তিত, `anon` ২২টি সারি পড়ে |
| প্রাথমিক তালিকা সিড | `phase18-committee-seed.sql` — টেবিলটা **খালি ছিল**, তাই সাইট `site.ts`-এর স্ট্যাটিক তালিকা দেখাত যা অ্যাডমিন থেকে বদলানো যেত না। এখন **২২ জন** ডেটাবেসে (৪ প্রতিষ্ঠাতা · ০ উপদেষ্টা · ১ সভাপতি · ১ সাধারণ সম্পাদক · ১৬ কার্যকরী) |
| একীভূত রেকর্ড | "রাহাত আহমেদ" (প্রতিষ্ঠাতা তালিকা) ও "রাহাত আহমদ" (সাধারণ সম্পাদক) একই মানুষ — এক সারিতেই, পদ "সহ-প্রতিষ্ঠাতা ও সাধারণ সম্পাদক" |
| ছবি | ২ জনের ছবি ডেটায় আছে; বাকি ২০ জনের অ্যাডমিন → কমিটি → সম্পাদনা → "ছবি বদলান" দিয়ে যোগ করতে হবে |

**বাকি (ওনার-নির্ভর, কোডে ব্লক নেই):** ২০ জনের ছবি ও পরিচিতি আপলোড (অ্যাডমিন → কমিটি → সম্পাদনা); উপদেষ্টার নাম থাকলে নতুন সারি; সাবেক কমিটি দেখানোর সিদ্ধান্ত (D5)।
