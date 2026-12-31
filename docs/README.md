# ডকুমেন্টেশন — কোথায় কী আছে (একমাত্র প্রবেশপথ)

এই ফোল্ডারে বছরের পর বছর ধরে অনেক অডিট/পরিকল্পনা জমেছে। একই বিষয় একাধিক
নথিতে ভিন্ন সংখ্যা/অবস্থাসহ লেখা থাকায় নতুন কেউ বুঝতে পারেন না কোনটা সত্য।
এই ফাইলটি সেই সমস্যার সমাধান: **প্রথমে এখান থেকেই শুরু করুন**।

## এখন যা প্রামাণ্য (canonical)

**বর্তমান নির্দেশ: ঠিক ২টি Phase।** ব্যবহারকারীর নতুন পরিকল্পনা ও implementation
status-এর প্রধান নথি **[`WEBSITE-PLAN-2-PHASE-2026-12-17.md`](WEBSITE-PLAN-2-PHASE-2026-12-17.md)**:
Phase 1 বিদ্যমান ভুল/নিরাপত্তা/সঠিক workflow সংশোধন, Phase 2 advanced উন্নয়ন।
আগের **[`WEBSITE-AUDIT-3-PHASE-2026-12-17.md`](WEBSITE-AUDIT-3-PHASE-2026-12-17.md)**
৭৯-route inventory ও তারিখযুক্ত test/evidence history হিসেবে রাখুন; তার তিন-ধাপের
execution plan superseded। পুরোনো findings-কে progress না পড়ে বর্তমান bug বলবেন
না। DB rollout-এর সত্যের জন্য migration register পড়ুন। ব্যবহারকারী নিজে PR/merge
করবেন; local code/test pass-কে hosted deployment বা external sign-off বলা যাবে না।

| নথি | কী দিয়ে কাজে লাগবে |
|---|---|
| **[`PLAN-2026-12-12-ROLES-DONORS-FINANCE-UX.md`](PLAN-2026-12-12-ROLES-DONORS-FINANCE-UX.md)** | **১২ ডিসেম্বরের role/finance baseline ও সিদ্ধান্তের ইতিহাস; বর্তমান দুই-ধাপের plan উপরে।** ভূমিকা/পারমিশন ম্যাট্রিক্স, ভুল ও দ্বিরুক্তির প্রমাণসহ তালিকা, চাঁদা/ফিন্যান্স, এবং "অ্যাপ-স্টাইল" UI রোডম্যাপ। লাইভ Supabase ও কোড — দুটোই যাচাই করা। |
| [`USER-TEST-KIT-2026-12-31.md`](USER-TEST-KIT-2026-12-31.md) | Phase 5 ফিল্ড টেস্টের কিট: ৫ জন আসল মানুষ দিয়ে ৩টি কাজের পরীক্ষা চালানোর নির্দেশনা, পর্যবেক্ষণ শিট ও ফল লেখার সারণি। |
| [`PLAN-2026-12-22-TOP-TOOLS-UX.md`](PLAN-2026-12-22-TOP-TOOLS-UX.md) | **সংস্করণ ২ (২৫ ডিসেম্বর ২০২৬ হালনাগাদ):** প্রধান ৮টি টুলের তালিকা ও ক্রম, ব্যবহার মাপার (GA4) পরিকল্পনা, বর্তমান UX সমস্যা U1–U13, টুলভিত্তিক নকশা, ডেটার বাস্তবতা ও ধাপ খ₂–চ; ধাপ গ–ঙ-এর অংশবিশেষ কোডে আছে (live নয়)। |
| **[`PLAN-2026-12-31-FACEBOOK-STYLE-EASY-UX.md`](PLAN-2026-12-31-FACEBOOK-STYLE-EASY-UX.md)** | **সহজ UI/UX ট্র্যাক (উপরের দুই-ধাপ পরিকল্পনার Phase 2-এর ভেতরে):** নতুন/কম-অভ্যস্ত মানুষের জন্য Facebook-স্টাইল Feed ও Composer, সহজ ভাষার শব্দতালিকা, প্রতিটি পেজের ব্লুপ্রিন্ট এবং Phase 0–৫ ধাপ। Phase 1–4 কোডে সম্পন্ন; Phase 5-এর কোড (GA4 funnel) ও পরীক্ষা-কিট তৈরি, ফিল্ড টেস্ট বাকি। |
| [`../supabase/MIGRATIONS.md`](../supabase/MIGRATIONS.md) | ডেটাবেস migration-এর ক্রম, কোনটা লাইভে প্রয়োগ হয়েছে, এবং নিরাপত্তা-নোট। **DB বদলানোর আগে এটাই পড়ুন।** |
| [`../DEPLOYMENT.md`](../DEPLOYMENT.md) | ডিপ্লয়মেন্ট ও environment variable-এর নির্দেশনা। |
| [`PHASE1-HOSTED-PREFLIGHT-2026-12-17.md`](PHASE1-HOSTED-PREFLIGHT-2026-12-17.md) | Phase 1 hosted schema blockers, metadata evidence ও offline comparison tool; deployment approval নয়। |
| [`PHASE1-RECOVERY-DRILL-2026-12-17.md`](PHASE1-RECOVERY-DRILL-2026-12-17.md) | Local cold-archive restore-এর প্রমাণ ও hosted recovery সীমা। |
| [`RELEASE-CHECKLIST.md`](RELEASE-CHECKLIST.md) | রিলিজের আগে যাচাইয়ের তালিকা। |
| [`A11Y-AUDIT.md`](A11Y-AUDIT.md) | অ্যাক্সেসিবিলিটি সংক্রান্ত বিস্তারিত। |

## ঐতিহাসিক (ইতিহাস হিসেবে রাখা, সিদ্ধান্তের ভিত্তি নয়)

এগুলো `docs/archive/`-এ সরানো হয়েছে। এদের সংখ্যা/অবস্থা পুরোনো; বর্তমান
সত্যের জন্য উপরের canonical নথি দেখুন।

- `AUDIT-2026-12-07.md` — ৭ ডিসেম্বরের অডিট
- `WEBSITE-INVENTORY-AUDIT-2026-12-11.md`, `…-12-12.md` — ইনভেন্টরি অডিট (এখন PLAN-এ একীভূত)
- `MASTER-PLAN.md` — পরিকল্পনা v3 (PLAN-এ একীভূত)
- `UI-UX-REDESIGN-PLAN.md`, `UI-V2-FOUNDATION.md` — UI পরিকল্পনার পুরোনো খসড়া (PLAN §৭-এ একীভূত)
- `PHASE-6-ROLES-DONORS-FINANCE-PLAN.md` — Phase 6 পরিকল্পনা (সম্পন্ন)
- `function-drift.md`, `reports/*` — এককালীন রিপোর্ট

## নিয়ম (ভবিষ্যতে drift এড়াতে)

1. নতুন অবস্থা লিখলে **canonical নথিতেই** লিখুন; নতুন সমান্তরাল অডিট ফাইল খুলবেন না।
2. টেস্ট-সংখ্যা/বিল্ড-অবস্থা হাতে লিখবেন না — `npm run check:suite` ও CI-র ফলকেই সত্য ধরুন।
3. কোনো migration প্রয়োগ করলে `supabase/MIGRATIONS.md`-এ তারিখসহ লিখুন।
4. পুরোনো নথি মুছবেন না — `archive/`-এ সরান, যাতে ইতিহাস থাকে।
