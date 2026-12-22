# CI ও Phase 1 release gates

বর্তমান executable configuration: **`.github/workflows/ci.yml`**। এই ফোল্ডারের
`workflow-ci.yml` ঐতিহাসিক উদাহরণ—এটি GitHub Actions চালায় না।

| Job | কী চালায় | সীমা |
|---|---|---|
| `check` | typecheck, zero-warning lint, unit tests, SQL structure check, production build, built-CSS suite | hosted DB বা browser integration নয় |
| `database-security` | `scripts/db-tests`: নিজস্ব PostgreSQL 17, baseline replay, MFA/role/token/finance tests, concurrency, স্থানীয় clone/restore ও cold archive recovery | GoTrue/PostgREST/hosted cron/PITR নয় |

দুটি job-ই production credentials ছাড়া চলে। Test counts হাতে ধরে রাখবেন না;
সর্বশেষ run-এর output দেখুন। Frontend history-based i18n test-এর পুরোনো commit
না পাওয়া গেলে সেটি skip হয়; skip-কে pass বলা যাবে না।

## GitHub-এ চালু হওয়া বনাম ফাইল থাকা

ফাইল স্থানীয় branch-এ তৈরি হয়েছে। এই সেশনে push/Actions run বা branch
protection যাচাই করা হয়নি। আগের সেশনে token-এর workflows permission নিয়ে
সমস্যা নথিভুক্ত হয়েছিল; বর্তমান permission অপরিবর্তিত ধরে নেবেন না। GitHub
যদি push-এ workflow-permission error দেয়, Arena-র GitHub connection-এর
repository Workflows permission ঠিক করতে হবে—চ্যাটে token চাইবেন না।

Required checks হিসেবে `check` ও `database-security` বেছে নেওয়ার আগে প্রথম
remote run সফল হয়েছে কি না দেখুন। কোনো workflow চালানো/branch protection
সক্রিয় করা হয়েছে—এমন দাবি এই ফাইল করে না।

## স্থানীয় যাচাই

```bash
cd frontend
npm ci
npm run typecheck
npm run lint -- --max-warnings=0
npm run vercel-build
cd ../scripts/db-tests
npm ci
npm test
```

সর্বশেষ Phase 1 evidence ও rollout hold:
[`WEBSITE-AUDIT-3-PHASE-2026-12-17.md`](../WEBSITE-AUDIT-3-PHASE-2026-12-17.md)।

### নতুন browser gate

Frontend job এখন Node 22 ব্যবহার করে (bundled Chromium-এর engine requirement),
production build/built tests-এর পরে `npm run test:browser` চালায় এবং
`.browser-results/report.json` artifact রাখে। Local run: `cd frontend && npm run
build && npm run test:browser`। Pinned Chromium/Playwright/axe dependencies
registry থেকে `npm ci`-এ আসে; আলাদা browser CDN download নেই। Linux tar প্রয়োজন।
সকল 79 route/hosted Auth নয়—Services responsive/keyboard/axe ও request initial
validation scope, বিস্তারিত `docs/A11Y-AUDIT.md`। Remote workflow permission
সমাধান/প্রথম successful Actions run এখনও স্বাধীন release gate।
