# অ্যাক্সেসিবিলিটি অডিট (`npm run a11y`)

`docs/AUDIT-2026-12-07.md`-এর §৪.৪-এ "ইনপুট ১৮৭, `<label>` ৯৬ (৫১%)" লেখা
সংখ্যাটা কোড পড়ে অনুমান করা ছিল — রেন্ডার হওয়া HTML থেকে মাপা নয়। তাই এই
স্ক্রিপ্ট: বিল্ড করা সাইটের প্রতিটি পেজের HTML নামিয়ে সত্যিকারের DOM দিয়ে
গুনে দেখে।

## চালানো

```bash
# ১. প্রোডাকশন বিল্ড + সার্ভার
npm run build
npx next start -p 3108 -H 0.0.0.0 &

# ২. অডিট (বেস URL, তারপর যত পেজ ইচ্ছে)
npm run a11y -- http://localhost:3108 / /register /login /contact /sos
```

সব পাবলিক পেজ একসাথে:

```bash
npm run a11y -- http://localhost:3108 \
  / /register /login /forgot-password /contact /volunteer /request-blood \
  /become-donor /eligibility /guide /donate /faq /services /about /impact \
  /transparency /track /sos /requests /donors /blog /events /gallery /media \
  /privacy /terms /compatibility /match /emergency /blood-seekers
```

পাস হলে শেষ লাইনে `PASS`, নাহলে কতগুলো ফাইন্ডিং আর কোথায় তা দেখায়
(exit code 1 — CI-তে ব্যবহার করা যায়)। কোনো তৃতীয়-পক্ষ প্যাকেজ লাগে না।

## কী মাপে

| চেক | কেন গুরুত্বপূর্ণ |
|---|---|
| লেবেলহীন কন্ট্রোল | `<label for>`/`aria-label`/`aria-labelledby` কিছুই নেই — স্ক্রিন-রিডার শুধু "edit text" পড়ে, কোন ঘর বোঝে না। `checkbox/radio/file/hidden` বাদ (ওগুলো নিজের ভেতরের লেখা পড়ে)। |
| ভাঙা `for` | `<label for="x">` কিন্তু `id="x"` কোথাও নেই — ক্লিক করলে কিছু হয় না। |
| ডুপ্লিকেট `id` | একই id দুইবার থাকলে label/`aria-describedby`/অ্যাঙ্কর প্রথমটাতেই আটকে যায়। |
| `h1` সংখ্যা | ঠিক ১ হওয়া দরকার — ০ হলে পেজের নামই নেই, ২ হলে কনটেক্সট হারায়। |
| হেডিং লাফ | `h1` → `h3` মানে মাঝখানের স্তর বাদ; স্ক্রিন-রিডারের আউটলাইন ভেঙে যায়। |

## ৭ ডিসেম্বর ২০২৬-এর ফলাফল

প্রথম রানে ৩০টি পেজে **২০টি ফাইন্ডিং**, পরে শূন্য:

| পেজ | সমস্যা | সমাধান |
|---|---|---|
| `/register` | ৪টি ইনপুট লেবেলহীন | `htmlFor` + `id` জোড়া |
| `/login` | ২টি | একই |
| `/forgot-password` | ১টি | একই |
| `/contact` | ৪টি | একই |
| `/volunteer` | ৫টি (একটি `<select>`) | একই |
| `/eligibility` | ২টি + `h1` নেই + `h1→h3` লাফ | `SectionHeading as="h1"`, ধাপের শিরোনাম `h3→h2` |
| `/sos` | ৯টি | `Field` কম্পোনেন্ট এখন `cloneElement` দিয়ে `id`/`name` বসায় |
| `/guide` | ১টি (date ইনপুট) | `htmlFor` + `id` |
| `/donate` | `h1` নেই | `SectionHeading as="h1"` |
| `/blog`, `/events`, `/gallery`, `/media`, `/impact`, `/emergency` | `h1` নেই | একই |
| `/blog`, `/media`, `/impact` | কার্ডের শিরোনাম `h3` | `h3 → h2` |
| `/faq` | `h1→h3` | `Faq`-এ `headingLevel` প্রপ, `/faq`-এ `h2` |

`h2`/`h3` বদলালেও **কোনো ভিজ্যুয়াল পরিবর্তন নেই** — `globals.css`-এ এই
ট্যাগগুলোর জন্য শুধু `line-height`/`text-wrap` আছে, ফন্ট-সাইজ আসে
Tailwind ক্লাস থেকে।

## লগইন-দেওয়া পেজ: রেন্ডার নয়, সোর্স থেকে

`/dashboard/*` ও `/admin/*` লগইন ছাড়া ৩০৭ দিয়ে `/login`-এ যায়, তাই উপরের
স্ক্রিপ্ট ওগুলো দেখতে পায় না। ওগুলোর জন্য **সোর্স-বিশ্লেষণকারী টেস্ট** আছে:
`src/lib/a11y-labels.test.ts` (TypeScript AST দিয়ে `src/**/*.tsx` পড়ে)।

```bash
npm test        # সব টেস্টের সাথে এটাও চলে, লগইন বা সার্ভার লাগে না
```

দুইটা নিয়ম চেক করে:

1. **প্রতিটি `<label>` বাঁধা** — হয় `htmlFor` আছে, নাহয় ইনপুট লেবেলের ভেতরে।
2. **একই ফাইলে একই `id` দুইবার নয়** — ডুপ্লিকেট হলে `htmlFor`/`aria-describedby`/
   অ্যাঙ্কর প্রথম এলিমেন্টেই আটকে যায়।

### কেন ESLint নয়

`jsx-a11y/label-has-associated-control` নিয়মটা এই কোডবেসে অনির্ভরযোগ্য প্রমাণিত
হয়েছে (পরীক্ষা করে দেখা): `assert: "either"` দিলে আউটপুটহীন, আর `"both"` দিলে
ঠিকঠাক wrapping লেবেলকেও ভুল বলে ধরে — অর্থাৎ সমস্যা ধরেও না, আবার মিথ্যা রিপোর্টও
দেয়। AST টেস্ট দুই ক্ষেত্রেই নির্ভুল (প্রথম রানে ২টি ফাইল ধরেছে যেগুলো ESLint
বাদ দিয়েছিল)।

### ৮ ডিসেম্বর ২০২৬-এর ফলাফল

সোর্স টেস্ট প্রথম রানে **৩৬টি লেবেল, ১১টি ফাইলে** পায় — সবই ড্যাশবোর্ড/অ্যাডমিন:

| ফাইল | লেবেল |
|---|---|
| `dashboard/donors/DonorFormCard.tsx` | ১০ |
| `dashboard/finance/page.tsx` | ৬ |
| `admin/seo/page.tsx` | ৫ |
| `admin/settings/page.tsx` | ৪ |
| `components/dashboard/DonorPanels.tsx` | ৩ |
| `dashboard/dues/page.tsx`, `dashboard/donors/page.tsx` | ২টি করে |
| `admin/partners`, `admin/testimonials`, `match/MatchClient` | ১টি করে |
| `components/EligibilityChecker.tsx` | ১ (বাটন-গ্রুপ) |

সব ঠিক করা হয়েছে — id গুলো ক্ষেত্রের নাম থেকে (`seo-meta-title`,
`finance-amount`, `donors-blood-group`), তাই `getByLabelText` টেস্টেও কাজ করবে।

দুটি লেবেল ইনপুট নয়, বাটনের গ্রুপ — ওখানে `role="group"` +
`aria-labelledby` ব্যবহার করা হয়েছে; আর `admin/seo`-র Open Graph ক্যাপশন
একটি `<span>` (একই কন্ট্রোলের জন্য দুইটা লেবেল বৈধ HTML নয়)।

### একটা বাগ যা এই কাজে ধরা পড়েছে

`request-blood/RequestSteps.tsx`-এর তিনটি স্টেপের শিরোনামেই একই
`id="request-step-title"` ছিল। একসাথে একটা স্টেপই রেন্ডার হয়, তাই চোখে পড়ে না —
কিন্তু `RequestBloodClient` স্টেপ বদলানোর পর ওই id দিয়ে হেডিংয়ে ফোকাস দেয়।
id গুলো এখন `request-step-1-title` … `-3-title`, এবং ফোকাস কোডটাও সেই অনুযায়ী
বদলানো হয়েছে। (এটা না করলে id রিনেম করলে স্টেপ বদলে স্ক্রিন-রিডারের ঘোষণা
চুপ হয়ে যেত।)

---

# ডায়ালগে কিবোর্ড আটকানো (focus trap)

অডিটের §৪.৪-এ লেখা ছিল **"Modal focus trap: ০"** — `CommandPalette`,
`RequesterFollowUp` আর গ্যালারির লাইটবক্সে `aria-modal="true"` ছিল, কিন্তু
সত্যিকারের আটক ছিল না। ফলে Tab চাপলে ফোকাস ডায়ালগের পিছনের পেজে চলে যেত:
চোখে দেখা যায় না কোথায় আছেন, আর স্ক্রিন-রিডার পেছনের লিংক পড়তে শুরু করে।
`Sheet` কম্পোনেন্টে একটাই ঠিকঠাক trap ছিল — সেটাই এখন হুকে বের করা হয়েছে।

## `components/ui/useFocusTrap.ts`

```ts
useFocusTrap({ active, containerRef, onEscape, initialFocus? })
```

| যা করে | কেন |
|---|---|
| খোলার সময় প্রথম জিনিসে ফোকাস | কিবোর্ড ব্যবহারকারী ডায়ালগেই শুরু করেন |
| Tab শেষ → শুরুতে, Shift+Tab শুরু → শেষে | ফোকাস পিছনের পেজে পালাতে পারে না |
| ফোকাস যদি বাইরে থাকে, ফিরিয়ে আনে | ক্লিক/স্ক্রিপ্টে ফোকাস হারালেও কাজ করে |
| Escape → `onEscape` | বন্ধ করার একমাত্র নির্ভরযোগ্য উপায় |
| বন্ধ হলে আগের জায়গায় ফোকাস | Tab চাপতে থাকলে কোথায় ছিলেন তা হারায় না |

লাগানো হয়েছে চার জায়গায়: `ui/Sheet.tsx`, `CommandPalette.tsx`,
`RequesterFollowUp.tsx`, `GalleryGrid.tsx`। আগে তিনটি আলাদা জায়গায় তিন
রকম (বা কোনো) হ্যান্ডলিং ছিল।

## পাশাপাশি যা ঠিক হলো

- **`Sheet`**: `useId` দিয়ে শিরোনামের id — একই পেজে দুইটা শিট খুললে
  `sheet-title` ডুপ্লিকেট হতো, এখন হয় না।
- **`CommandPalette`**: সার্চ ইনপুটে `aria-label` + `aria-describedby`
  (নিচের "↑↓ / Enter / Esc" নির্দেশনা এখন স্ক্রিন-রিডারেও পড়া যায়), আর
  সক্রিয় সারিতে `aria-current`।
- **`RequesterFollowUp`**: কনটেইনারে ছিল `role="presentation"` অথচ ভেতরে
  `role="dialog"` — সরানো হয়েছে; বর্ণনায় `aria-describedby` যোগ হয়েছে।
- **`GalleryGrid`**: থাম্বনেইল `<figure onClick>` ছিল — **কিবোর্ড দিয়ে ছবি
  খোলাই যেত না**। এখন `role="button"`, `tabIndex={0}`, Enter/Space
  সাপোর্ট আর ফোকাস-রিং। লাইটবক্সেও `role="dialog"` + `aria-modal`।

## কীভাবে যাচাই করা হলো — এবং কী যাচাই করা হয়নি

এই স্যান্ডবক্সে **ব্রাউজার নেই** (Playwright/Chromium দুটোই নেই), তাই "ব্রাউজারে
Tab চেপে দেখেছি" বলা মিথ্যা হতো। বদলে:

- `src/components/ui/useFocusTrap.test.tsx` — **৯টি টেস্ট**, এবং টেস্টটা
  `useFocusTrap.ts`-এর **আসল ফাইলটাই** `ts.transpileModule` দিয়ে চালায়
  (React-এর `useEffect`/`useRef` আর DOM-এর বদলে ছোট নকল)। কপি নয়, তাই হুক
  বদলালে টেস্ট সত্যি কথা বলবে।
- যাচাই করা হয়েছে যে টেস্টটা সত্যিই ধরে: Escape হ্যান্ডলিং ইচ্ছাকৃতভাবে
  ভেঙে দেখলে টেস্ট fail করে, ফেরত দিলে pass।

**এখনো হাতে দেখার কাজ বাকি** (কারও ব্রাউজারে): কমান্ড প্যালেট খুলে Tab
চেপে দেখা ফোকাস সার্চ → ফলাফল → ঘুরে ফিরে আসে, Esc-এ আগের জায়গায় ফেরে।
কোড ও পরীক্ষা ঠিক আছে, কিন্তু আসল ফোকাস-রিং আর স্ক্রিন-রিডারের আওয়াজ
কেবল ব্রাউজারেই বোঝা যায়।
