# CI — কেন workflow ফাইলটা এখানে, `.github/workflows/`-এ নয়

রিপোজিটরিতে `.github/workflows/` বানানোর অনুমতি নেই (GitHub App token-এ
`workflows` scope নেই), তাই pipeline-টার কপি এখানে রাখা হলো।

## এখন কী চলে

| স্তর | কী | কোথায় |
| --- | --- | --- |
| Build gate | `tsc --noEmit` → `vitest run` → সুইট-গঠন → `next build` | `frontend/package.json` → `vercel-build` (Vercel-এ প্রতিটি deploy) |
| Lint | `next lint` (`no-console`, `prefer-const`, `no-var` errors) | নিজে `npm run lint` চালান, অথবা নিচের workflow যোগ করলেই auto |
| Unit tests | ২২৯টি টেস্ট (২৭ ফাইল) | `npm test` (Vercel deploy gate-এও চলে) |
| সুইট-গঠন | `node ../scripts/check-release-suite.mjs` | `npm run check:suite` (Vercel gate-এও চলে) |

`vercel-build` স্ক্রিপ্টে টেস্ট ফেল করলে deploy হবে না — অর্থাৎ PR merge-এর
আগে Vercel check লাল হলে সেটা আসল সংকেত, শুধু টাইপ এরর নয়।

## workflow চালু করতে

> **যাচাই করা হয়েছে (২০২৬-১২-১০):** এই এজেন্টের token-এ `workflows` scope নেই —
> `.github/workflows/ci.yml` push করতে গেলে GitHub সরাসরি প্রত্যাখ্যান করে:
> `refusing to allow a GitHub App to create or update workflow … without
> workflows permission`. নিচের ধাপটি তাই নিজের মেশিন থেকে করতে হবে।

`.github/workflows` লেখার অনুমতি দিলে (GitHub App installation → Repository
permissions → Workflows) এই ফাইলটা সরাসরি সেখানে বসিয়ে দিন:

```bash
mkdir -p .github/workflows
cp docs/ci/workflow-ci.yml .github/workflows/ci.yml
git add .github/workflows/ci.yml && git commit -m "ci: enable the workflow"
```

`full-history` job-টা `fetch-depth: 0` দিয়ে চলে, কারণ
`src/lib/i18n-dict/migration.test.ts` পুরনো কমিট (`f0dbae0`) থেকে ফাইল পড়ে
যাচাই করে যে মাইগ্রেশন বাংলা লেখা বদলায়নি। Shallow checkout-এ ওই টেস্ট
স্পষ্টভাবে skip হয় (নীরবে পাশ করে না)।
