# CI — কেন workflow ফাইলটা এখানে, `.github/workflows/`-এ নয়

রিপোজিটরিতে `.github/workflows/` বানানোর অনুমতি নেই (GitHub App token-এ
`workflows` scope নেই), তাই pipeline-টার কপি এখানে রাখা হলো।

## এখন কী চলে

| স্তর | কী | কোথায় |
| --- | --- | --- |
| Build gate | `tsc --noEmit` → `vitest run` → সুইট-গঠন → `next build` | `frontend/package.json` → `vercel-build` (Vercel-এ প্রতিটি deploy) |
| Lint | `eslint .` (ESLint 9 flat config; `next lint` থেকে সরানো হয়েছে ২০২৬-১২-১৭-এ) | নিজে `npm run lint` চালান, অথবা নিচের workflow যোগ করলেই auto |
| Unit tests | ৪০৬+১ skip টেস্ট (৬২ ফাইল) | `npm test` (Vercel deploy gate-এও চলে) |
| সুইট-গঠন + লিপি-যাচাই | `node ../scripts/check-release-suite.mjs` | `npm run check:suite` (Vercel gate-এও চলে) |

`check:suite` চারটি SQL সুইটের গঠন দেখে (single transaction, `rollback`,
`commit` নেই, রোল-নিরাপত্তা) — এবং **নবম** ধারায় `frontend/src`-এর
প্রতিটি `.ts`/`.tsx` ফাইলে বাংলা লেখার মাঝে অন্য লিপির অক্ষর খোঁজে। কারণটি
বাস্তব: ছয়টি ফাইলে "сервер", "组件", "проходит", "شبکه", "这一类",
"persönliche" — এই শব্দগুলো বিল্ড ভাঙে না, কোনো টেস্ট ধরে না, কিন্তু বাংলা
পাঠক ভুল ভাষা দেখেন। এখন ওগুলো ইমোজি/বিরামচিহ্নের একটি স্পষ্ট তালিকা ছাড়া
ধরা পড়ে (ইতিবাচক ও নেতিবাচক — দুই দিকেই যাচাই করা)।

`vercel-build` স্ক্রিপ্টে টেস্ট ফেল করলে deploy হবে না — অর্থাৎ PR merge-এর
আগে Vercel check লাল হলে সেটা আসল সংকেত, শুধু টাইপ এরর নয়।

> ⚠️ **ক্রম গুরুত্বপূর্ণ (২০২৬-১২-১০-এ ধরা পড়েছে)।** আগে `vercel-build` ছিল
> `tsc && vitest && check:suite && next build` — অর্থাৎ vitest চলত `next build`-এর
> **আগে**। `touch-targets.test.ts` বাটনের উচ্চতা মাপে `.next`-এর বানানো CSS থেকে,
> আর `.next` না পেলে ইচ্ছাকৃতভাবে **ব্যর্থ** হয় (তাকেই বলে "সবুজ কিন্তু কিছুই
> মাপা হয়নি")। ফলে Vercel-এ প্রতিটি deploy লাল হচ্ছিল — `1 failed | 237 passed |
> 1 skipped` — অথচ লোকাল মেশিনে পুরোনো `.next` পড়ে থাকায় সবুজ দেখাচ্ছিল।
> এখন ক্রম `tsc && check:suite && next build && vitest`; অর্থাৎ CSS তৈরি হওয়ার
> পরেই মাপা হয়। পরীক্ষাটি আগের মতোই কঠোর, কেবল ব্যর্থতার বার্তা এখন বলে কী
> করতে হবে। পরিষ্কার checkout-এ যাচাই করা (`rm -rf .next` আগে): `next build`
> সফল, তারপর ৩১ ফাইল / ২৩৯ টেস্ট পাস।
>
> ⚠️ প্রথম চেষ্টায় ক্রম ভুল বসিয়েছিলাম (`vitest` তখনো `next build`-এর আগে) —
> নিজের মেশিনে আগের বিল্ডের `.next` পড়ে থাকায় সেটি সবুজ দেখিয়েছিল। ঠিক সেই
> ফাঁদেই আবার পড়েছিলাম; তাই এই যাচাইটি `.next` মুছে করাই নিয়ম।

## workflow চালু করতে

> **যাচাই করা হয়েছে (২০২৬-১২-১০ ও ২০২৬-১২-১৭):** এই এজেন্টের token-এ `workflows` scope নেই —
> `.github/workflows/ci.yml` push করতে গেলে GitHub সরাসরি প্রত্যাখ্যান করে:
> `refusing to allow a GitHub App to create or update workflow … without
> workflows permission`। ২০২৬-১২-১৭-এ আবার একই ফল পাওয়া গেছে — তাই PR #103-এ
> workflow ফাইলটি ছাড়া সব কাজ গেছে; ফাইলটি লোকাল `.github/workflows/ci.yml`-এ
> প্রস্তুত পড়ে আছে। নিচের ধাপটি তাই নিজের মেশিন/GitHub web UI থেকে করতে হবে।

`.github/workflows` লেখার অনুমতি দিলে (GitHub App installation → Repository
permissions → Workflows) এই ফাইলটা সরাসরি সেখানে বসিয়ে দিন:

```bash
mkdir -p .github/workflows
cp docs/ci/workflow-ci.yml .github/workflows/ci.yml
git add .github/workflows/ci.yml && git commit -m "ci: enable the workflow"
```

ওয়ার্কফ্লোতে **একটিই job** (`check`), আর সেটি `fetch-depth: 0` নেয় — কারণ
`src/lib/i18n-dict/migration.test.ts` পুরনো কমিট (`f0dbae0`) থেকে ফাইল পড়ে
যাচাই করে যে মাইগ্রেশন বাংলা লেখা বদলায়নি। Shallow checkout-এ ওই টেস্ট
স্পষ্টভাবে skip হয় (নীরবে পাশ করে না), আর `fetch-depth: 0` থাকলে সেটি চলে।

> **যাচাই (২০২৬-১২-১০):** রিপোটি এখানে shallow ছিল (`f0dbae0` অনুপস্থিত), তাই
> টেস্টটি skip হচ্ছিল। `git fetch --unshallow` করার পর সেটি সত্যিই চলে —
> **৩৯৩টি বাংলা স্ট্রিং অপরিবর্তিত**, ০ drift — এবং পুরো সুইট ২৩৯টি টেস্ট
> পাস করে, একটিও skip ছাড়া।

ওয়ার্কফ্লোর চারটি ধাপই আলাদা করে চালিয়ে দেখা হয়েছে: `npm ci` (৪১৬ প্যাকেজ),
`tsc --noEmit`, `npm run lint` (এখন `eslint .`), `vitest run`, `check:suite` — সবই সবুজ।

> ~~⚠️ `npm run lint` (`next lint`) Next.js ১৬-এ সরিয়ে ফেলা হবে — Next আপগ্রেডের
> আগে ESLint CLI-তে সরানো দরকার, নইলে CI লাল হবে।~~
> **✅ সম্পন্ন (২০২৬-১২-১৭):** `npm run lint` এখন `eslint .` (flat config
> `eslint.config.mjs`), কারণ `.eslintrc.json` মুছে ফেলা হয়েছে; CI workflow-এর
> `npm run lint -- --max-warnings=999` নতুন স্ক্রিপ্টের সাথে সরাসরি চলে।
