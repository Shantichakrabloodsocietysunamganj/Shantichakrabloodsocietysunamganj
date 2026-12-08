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

## এখনো বাকি

`/dashboard/*` ও `/admin/*` পেজগুলো লগইন ছাড়া ৩০৭ দিয়ে `/login`-এ যায়,
তাই এই স্ক্রিপ্ট ওগুলো মাপতে পারে না (কোনো লগইন সেশন নেই)। ওখানে হাতে
দেখা গেছে একই প্যাটার্ন — যেমন `dashboard/donors/DonorFormCard.tsx`-এ
১০টি লেবেল `htmlFor` ছাড়া। সেশনসহ চালাতে চাইলে কুকি দিয়ে `fetch` করতে
হবে; স্ক্রিপ্টে `--cookie` অপশন যোগ করা যায় ভবিষ্যতে।
