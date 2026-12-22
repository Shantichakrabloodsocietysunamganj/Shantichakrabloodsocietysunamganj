# পুরো ওয়েবসাইট: পেইজভিত্তিক অডিট ও ঠিক ৩টি Phase-এর পরিকল্পনা

**তারিখ:** ১৭ ডিসেম্বর ২০২৬ · **পরীক্ষিত checkout base:** `1ca0e8353a9974170833607dc5b15ec5676ea5d6`

## আগে সব পেইজের তালিকা ও পাশাপাশি মূল্যায়ন

**মোট ৭৯টি page route template**: ৪৩টি public/auth/personal utility, ১২টি dashboard, ২৪টি admin। `[id]`, `[slug]`, `[token]` প্রতিটি একটি template; প্রতিটি record-কে আলাদা পেইজ ধরে গণনা নয়।

**পড়ার নিয়ম:** “আছে” মানে source implementation পাওয়া গেছে, live acceptance test পাস নয়। “QA/যাচাই” মানে সম্ভাব্য ঝুঁকি পরীক্ষা করতে হবে, প্রমাণিত bug নয়। F-নম্বরযুক্ত বিষয়গুলো নিচে নির্দিষ্ট evidence-সহ আছে। Phase কলামটি মূল কাজের ধাপ; privacy/security prerequisite আগে হবে।

| # | URL | বর্তমানে কোডে কী আছে | কী ভুল / কী যাচাই বা পরিবর্তন দরকার | পাশাপাশি আরও কী ভালো করা যায় | Phase |
|---|---|---|---|---|---|
| 1 | `/` | হোম: overview, safe request feed, campaign ও CTA | মোট/প্রস্তুত/সম্মত দাতার সংজ্ঞা ও error আলাদা QA | মূল ৩ কাজ আগে, বাকিটা সংক্ষিপ্ত | 2 |
| 2 | `/about` | পরিচিতি ও committee data | কমিটির তথ্য ও প্রকাশের সম্মতি যাচাই | দায়িত্ব ও সর্বশেষ হালনাগাদ দেখানো | 3 |
| 3 | `/admin` | donor/request/contact management home | প্রতি tab-এর capability ও error QA | অপ্রয়োজনীয় কাজ আলাদা queue-তে | 2 |
| 4 | `/admin/activity` | activity log | role/scope ও sensitive log redaction QA | actor/date/action filter | 1 |
| 5 | `/admin/blog` | blog CRUD | content permission, draft ও sanitized content QA | preview before publish | 3 |
| 6 | `/admin/broadcast` | notification পাঠানোর UI | recipient scope, double-submit ও audit QA | recipient preview ও confirmation | 2 |
| 7 | `/admin/campaigns` | CampaignManagement reuse | dashboard সংস্করণের সঙ্গে একই guard QA | একটি implementation বজায় রাখা | 2 |
| 8 | `/admin/committee` | কমিটি CRUD | ক্ষমতা ও public consent QA | মেয়াদ/পদের ক্রম | 3 |
| 9 | `/admin/contact-requests` | contact reveal review | /donor-requests-এর পৃথক workflow বোঝানো | এক জায়গা থেকে দুই queue-র link | 1 |
| 10 | `/admin/donation-methods` | পেমেন্ট নম্বর/QR CRUD | identity/finance permission ও ভুল নম্বর QA | পরিবর্তনের history/দ্বিতীয় যাচাই | 1 |
| 11 | `/admin/donations` | রক্তদানের ইতিহাস management | eligibility/certificate/stat সংযোগ QA | ভুল record correction audit | 2 |
| 12 | `/admin/donor-requests` | donor request/reviewer permission RPC | F2: non-staff reviewer middleware-এ আটকে যেতে পারে | capability-সামঞ্জস্যপূর্ণ প্রবেশপথ | 1 |
| 13 | `/admin/events` | event CRUD | content permission ও timezone QA | draft/preview | 3 |
| 14 | `/admin/faq` | FAQ CRUD | ক্রম, bilingual content ও permission QA | preview ও search | 3 |
| 15 | `/admin/import` | donor bulk import review | invalid/duplicate/CSV injection ও consent QA | প্রথমে dry-run ও row error export | 1 |
| 16 | `/admin/media` | gallery/media management ও reference check | upload permission, size/type ও linked image deletion QA | reference-aware delete confirmation | 2 |
| 17 | `/admin/media-coverage` | সংবাদ coverage CRUD | source URL ও content permission QA | source preview | 3 |
| 18 | `/admin/partners` | partner organization CRUD | suspended org write ও cross-org QA | প্রতিনিধি onboarding checklist | 1 |
| 19 | `/admin/reports` | donor/request reports | role-scope ও export PII QA | period filter ও safe summary export | 2 |
| 20 | `/admin/roster` | খাতার donor CRUD | phone access, org/campaign scope ও consent QA | duplicate শনাক্ত ও import preview | 1 |
| 21 | `/admin/seo` | site_settings-এ SEO CRUD | title/canonical/OG বাস্তবে প্রয়োগ QA | live metadata preview | 3 |
| 22 | `/admin/settings` | site_settings ও gallery updates | site.identity.manage ও ভুল update QA | change preview/history | 1 |
| 23 | `/admin/testimonials` | প্রশংসাপত্র CRUD | প্রকাশের অনুমতি ও সত্যতা QA | consent/reference ও expiry review | 3 |
| 24 | `/admin/trash` | soft-delete/restore | restore conflict ও unauthorized restore QA | retention ও related-record warning | 1 |
| 25 | `/admin/users` | role/status/contact permission UI | /dashboard/members-এর সঙ্গে guard/action parity QA | এক canonical member management entry | 1 |
| 26 | `/admin/volunteers` | আবেদন review/status CRUD | private contact scope ও status QA | pending/accepted queue | 2 |
| 27 | `/become-donor` | পাবলিক নিবন্ধন ফর্ম | duplicate, validation, consent ও ব্যর্থ-submit QA | সংক্ষিপ্ত form ও স্পষ্ট next step | 2 |
| 28 | `/blog` | প্রকাশিত blog তালিকা | DB/static fallback ও error পার্থক্য QA | বিষয় ও পড়ার সময় | 3 |
| 29 | `/blog/[slug]` | DB/static article বিস্তারিত | unknown/draft/deleted slug ও canonical QA | লেখক/তথ্য-পর্যালোচনার তারিখ | 3 |
| 30 | `/blood-seekers` | নিয়মিত refresh হওয়া live feed | /requests-এর সঙ্গে একই তথ্যের consistency QA | নতুন রক্তপ্রার্থী বনাম তালিকার উদ্দেশ্য স্পষ্ট | 2 |
| 31 | `/campaigns` | পাবলিক campaign client | visibility, শুরু/শেষ ও timezone QA | চলমান/আসন্ন/সম্পন্ন আলাদা | 2 |
| 32 | `/certificate` | দানের রেকর্ডভিত্তিক certificate | ownership/eligibility ও QR verification QA | মুদ্রণের জন্য পরিষ্কার layout | 2 |
| 33 | `/compatibility` | রক্ত সামঞ্জস্যতা নির্দেশিকা | clinical সীমা/কনটেন্ট চিকিৎসা-রিভিউ | component-specific সতর্কতা | 3 |
| 34 | `/contact` | যোগাযোগের ফর্ম | validation, abuse ও retry QA | response expectation দেখানো | 2 |
| 35 | `/dashboard` | সদস্য/role dashboard | সব role-এ task/dues/data scope QA | আজকের কাজ ও দ্রুত করণীয় | 2 |
| 36 | `/dashboard/approvals` | ফোন/finance approval | requester ≠ reviewer ও race QA | ঝুঁকি/অপেক্ষার সময় অনুযায়ী queue | 1 |
| 37 | `/dashboard/campaigns` | CampaignManagement reuse | ব্যক্তিগত campaign manager-এর scope QA | শুধু নিজের campaign shortcut | 2 |
| 38 | `/dashboard/donors` | ডোনার ব্যবস্থাপনা | নিজ org বনাম অন্য org access QA | search/filter ও safe bulk action | 2 |
| 39 | `/dashboard/donors/consent` | সম্মতি ব্যবস্থাপনা ও contact audit | নথিভুক্ত সম্মতি ছাড়া bulk publish নয় | প্রত্যাহার ও audit trail সহজ | 1 |
| 40 | `/dashboard/dues` | চাঁদা calendar/collection/arrears | নিজের তথ্য, retry atomicity, rate change QA | পরের বাকি মাস ও স্পষ্ট receipt | 1 |
| 41 | `/dashboard/dues/receipts` | রসিদ খোঁজার UI | member বনাম finance visibility QA | year/date filter | 2 |
| 42 | `/dashboard/dues/receipts/[id]` | ReceiptPrint | অন্যের receipt ID-তে denial QA | print ও void watermark | 1 |
| 43 | `/dashboard/finance` | আয়-ব্যয় ও approval flow | ৳১০,০০০ সীমা, self-approval, double-submit QA | balance explanation ও reversal trace | 1 |
| 44 | `/dashboard/invitations` | আমন্ত্রণ ব্যবস্থাপনা | scope, revoke, expiry ও role-limit QA | pending invite পুনরায় কপি | 2 |
| 45 | `/dashboard/members` | সদস্য ও PermissionCenter | roleHas বনাম DB capability; senior-role guard QA | কে কেন অনুমতি পেল ইতিহাস | 1 |
| 46 | `/dashboard/settings` | TOTP/MFA setup ও account settings | MFA lockout/recovery/session QA | setup completion ও backup নির্দেশনা | 1 |
| 47 | `/donate` | DB-চালিত donation methods ও QR | প্রাপকের নম্বর/QR বাস্তব যাচাই বাকি | লেনদেনের আগে যাচাই নির্দেশনা | 1 |
| 48 | `/donor-contact` | অনুরোধের status component; noindex | ডিভাইস/token ownership ও অনুমোদন QA | pending/denied/expired স্পষ্ট | 1 |
| 49 | `/donor/[id]` | public_donor_directory দিয়ে বিস্তারিত | consent প্রত্যাহারে 404/metadata QA | সর্বনিম্ন ব্যক্তিগত তথ্য | 1 |
| 50 | `/donors` | ডোনার সার্চ ও নম্বর অনুরোধ | ফিল্টার, consent, denied/error state QA | এলাকা/গ্রুপ URL-এ রাখা | 2 |
| 51 | `/donors-roster` | খাতাভিত্তিক roster public UI | public সীমিত তথ্য বনাম private phone QA | donors directory থেকে পার্থক্য বোঝানো | 1 |
| 52 | `/eligibility` | ইন্টার‌্যাক্টিভ যোগ্যতা যাচাই | গাইড/প্রোফাইলের তারিখের নিয়ম মেলে কি না QA | চিকিৎসক-পরামর্শ disclaimer ও review date | 2 |
| 53 | `/emergency` | জরুরি নম্বরের ডিরেক্টরি | নম্বর বাস্তবে সচল কি না যাচাই বাকি | verified-at ও ভুল নম্বর report | 1 |
| 54 | `/events` | events তালিকা | expired event ও empty/error QA | calendar link ও upcoming filter | 3 |
| 55 | `/faq` | FAQ component | FAQ কনটেন্ট ও বাস্তব feature মিল QA | search ও relevant CTA | 3 |
| 56 | `/forgot-password` | reset ইমেইল অনুরোধ | enumeration/limit ও callback QA | একই নিরাপদ success copy | 1 |
| 57 | `/gallery` | gallery data ও grid | ভাঙা ছবি, alt ও image consent QA | responsive image ও pagination | 3 |
| 58 | `/guide` | প্রস্তুতি ও পরের যত্নের নির্দেশিকা | ক্যালকুলেটর ও eligibility নিয়ম এক করা | print-friendly checklist | 2 |
| 59 | `/impact` | impact_stats ও donor overview | হাতে লেখা পরিসংখ্যান বনাম live metric মিল QA | ডেটার উৎস/সময় প্রকাশ | 2 |
| 60 | `/invite/[token]` | peek_invitation ও accept; noindex | ভুল ব্যক্তি, expired/revoked/used token QA | গ্রহণের আগে role/org স্পষ্ট | 1 |
| 61 | `/login` | sign-in ও next query | safe redirect, MFA, denied state QA | মূল destination ধরে রাখা | 1 |
| 62 | `/match` | সেবা খোঁজার wizard | সঠিক destination ও back navigation QA | সরাসরি জরুরি সহায়তা shortcut | 2 |
| 63 | `/media` | media coverage | source URL, broken image ও permission QA | মাধ্যম/তারিখ filter | 3 |
| 64 | `/notifications` | নিজের notification তালিকা | অন্যের notification read/update নিষিদ্ধ QA | unread filter ও pagination | 2 |
| 65 | `/organizations` | public organizations RPC | active-only ও count consistency QA | অঞ্চলভিত্তিক filter | 2 |
| 66 | `/organizations/[slug]` | সংগঠন বিস্তারিত; raw donors থেকে group count | F1: safe aggregate RPC ব্যবহার; error ≠ 0 | সব গ্রুপে consistent count | 1 |
| 67 | `/privacy` | গোপনীয়তা ও cookie preferences | আসল data flow, voice/AI provider, retention মিল QA | সহজ ভাষায় অধিকার ও যোগাযোগ | 1 |
| 68 | `/register` | account registration | donor-registration থেকে উদ্দেশ্য আলাদা QA | সদস্য account বনাম donor স্পষ্ট | 2 |
| 69 | `/request-blood` | রক্তের অনুরোধ ফর্ম | ownership, সময়, duplicate-submit ও privacy QA | জরুরি/সাধারণ flow স্পষ্ট | 2 |
| 70 | `/requests` | ফিল্টারযুক্ত অনুরোধ তালিকা | feed-এর সঙ্গে status/count মিল QA | একই request model ও filter | 2 |
| 71 | `/requests/[id]` | safe projection দিয়ে অনুরোধ বিস্তারিত | expired/completed/unknown ID ও contact QA | শেষ হালনাগাদ ও নিরাপদ শেয়ার | 1 |
| 72 | `/reset-password` | নতুন password; noindex | expired/reused recovery session QA | password rule ও login handoff | 1 |
| 73 | `/reveal/[token]` | ব্যক্তিগত reveal flow; noindex | expired/reused/wrong token ও cache QA | কপি/শেয়ারে privacy warning | 1 |
| 74 | `/services` | search/category-সহ service hub | সব public route discoverable কি না QA | প্রয়োজনভিত্তিক navigation | 2 |
| 75 | `/sos` | জরুরি শেয়ার বার্তা তৈরি | শেয়ার টেক্সটে অনাকাঙ্ক্ষিত তথ্য/মোবাইল overflow QA | শেয়ারের আগে preview | 2 |
| 76 | `/terms` | ব্যবহারের শর্ত | মেডিক্যাল/স্বেচ্ছাসেবী সীমা ও বাস্তব নিয়ম মিল QA | revision date | 1 |
| 77 | `/track` | নাম/হাসপাতাল/ID-তে অনুসন্ধান, limit 20 | ফল সীমাবদ্ধ হলে ব্যবহারকারী বোঝে কি না QA | pagination ও নিরাপদ reference lookup | 2 |
| 78 | `/transparency` | পাবলিক summary/entries/monthly RPC | private voucher/void/total consistency QA | সময়সীমা filter ও সহজ ব্যাখ্যা | 2 |
| 79 | `/volunteer` | স্বেচ্ছাসেবী আবেদন | consent, duplicate ও success/error QA | আবেদনের পর করণীয় | 2 |

## স্ক্যানের পরিধি ও বর্তমান অবস্থা

- Route inventory: `frontend/src/app/**/page.tsx`; page imports/data calls/guards, shared layouts, middleware, roles, MFA, public APIs, sitemap/robots, package/build configuration এবং বর্তমান/পুরোনো পরিকল্পনা ও migration register পর্যালোচনা। প্রতিটি source-এর প্রতিটি line বা সব conditional branch-এর পূর্ণ security audit দাবি নয়।
- অতিরিক্ত endpoint: `/api/chat`, `/api/data/campaigns`, `/api/donors/[id]/contact`, `/api/requests/[id]/contact`, `/api/upload`। `/auth/callback` auth handler, পেইজ নয়। Generated sitemap, robots, manifest, OG/icon ও not-found/error/loading UI-ও page template সংখ্যায় নেই।
- Shared UI: Navbar, Footer, BottomNav, floating actions, cookie banner, language provider, deferred tools, toast/confirm, admin/dashboard shell—সব পেইজের mobile/keyboard QA-তে অন্তর্ভুক্ত করতে হবে।
- **এই সেশনে চালানো:** `npm ci`, `npm run typecheck`, `npm run lint`, `npm run check:suite`, `npm test`, `npm run build` সফল। Test output: **410 passed, 1 skipped; 62 test files passed, 1 skipped**। এটি তারিখযুক্ত snapshot, ভবিষ্যৎ release status নয়; পুনরায় CI output দেখুন। Build-এ contact প্রায় 305 kB, become-donor/request-blood প্রায় 302 kB First Load JS; এগুলো optimization candidate, মাপা real-device performance score নয়।
- Full `vercel-build` command বা `CHECKS_BUILT_CSS=1` suite এই সেশনে চালানো হয়নি। `check:suite` SQL-এর **structure check**, PostgreSQL behavioral test নয়।
- **লাইভ Supabase/Vercel এই সেশনে query করা হয়নি।** বর্তমান donor/member সংখ্যা, production deployment, live migration ও actual permissions নতুন করে নিশ্চিত নয়। `supabase/MIGRATIONS.md` ১৭ ডিসেম্বরের Phase 12/13/14 প্রয়োগ ও verification লিপিবদ্ধ করেছে—এটি repository record, এই সেশনের স্বাধীন live verification নয়।
- Browser দিয়ে ৭৯টি route-এর authenticated visual/E2E, বাস্তব mobile, email delivery, payment recipient, emergency number, load/penetration test করা হয়নি। Build pass ≠ সব workflow pass। Production data-তে test submission করা হয়নি।

## প্রমাণিত অসামঞ্জস্য ও অগ্রাধিকার

| ID / priority | প্রমাণ / বর্তমানে কী | ফলাফল / কী বদলাতে হবে | গ্রহণযোগ্যতার পরীক্ষা |
|---|---|---|---|
| F1 / P1 | `app/organizations/[slug]/page.tsx`: `.from("donors").select("blood_group")`; RPC থেকে পাওয়া `donor_count` না নিয়ে rows client-side নয়, server page-এই গণনা; error ব্যবস্থাপনা নেই | RLS/session অনুযায়ী ফল বদলানো বা denied query-কে 0 দেখানো সম্ভব। ফোন leak প্রমাণ নয়। Public org-scoped aggregate RPC দরকার; base-table grant খুলে সমাধান নয় | anonymous/member/own-partner/other-partner-এ একই অনুমোদিত public count; DB error-এ unavailable, মিথ্যা 0 নয় |
| F2 / P1 | `lib/supabase/middleware.ts` `/admin`-এ `isStaffRole` দাবি করে; `app/admin/layout.tsx` আবার `donor.contact.requests.manage` capability-ধারীকেও allowed করে; `roles.ts` staff তালিকায় member/partner নেই | granted non-staff reviewer-এর জন্য layout-এর capability exception middleware-এ পৌঁছানোর আগেই blocked। এমন live user আছে কি না অজানা | শুধু review capability-সহ member target review page-এ ঢুকবে, অন্য admin surface নয়; revoked user denied |
| F3 / P1 | `app/api/data/campaigns/route.ts`: DB error/exception-এও HTTP 200 `{campaigns: []}` | banner-এ “ক্যাম্পেইন নেই” আর “লোড ব্যর্থ” আলাদা করা যায় না; outage আড়াল হয়। Public-এ raw DB error নয়, sanitized status/observability দরকার | empty success এবং failed fetch আলাদা test; privacy-safe logging |
| F4 / P2 | `app/organizations/[slug]/page.tsx` generateMetadata-তে বাংলা hardcoded; page body language-aware। root `layout.tsx` OG locale সবসময় `bn_BD` | English mode metadata/body-এর ভাষা অসামঞ্জস্য। সামগ্রিক metadata audit প্রয়োজন | bn/en title, description, locale, canonical ও noindex assertions |
| F5 / P1 | `docs/README.md` ১২ ডিসেম্বরের plan-কে “এখনকার প্রধান” বলে। সেটিতে OTP-অচল, grant UI অনুপস্থিত ইত্যাদি লেখা; বর্তমান `admin/users`-এ grant RPC আছে, phone approval ও পরের migration-ও আছে | পুরোনো সমস্যা আবার বানানো/ভুল rollout হওয়ার ঝুঁকি। তারিখভিত্তিক evidence ও বর্তমান নথিকে আলাদা করা দরকার | নতুন plan-এ পুরোনো finding কপি করে open bug না করা; migration register-এর সঙ্গে reconciliation |
| F6 / P2 | `next.config.mjs` security headers-এ CSP নেই; chat-core-এর rate/cache process-local Map; chat route body আগে `req.text()` পড়ে তারপর string length মাপে | hardening gap, exploit-এর দাবি নয়। Serverless-wide abuse control, byte/stream সীমা, CSP report-only rollout মূল্যায়ন | multi-instance limit test, multibyte/oversized body test; CSP-তে Supabase/Cloudinary/AI/analytics না ভাঙা |
| F7 / P1 | `.github/workflows` নেই; workflow উদাহরণ আছে `docs/ci/workflow-ci.yml`-এ | repo-তে GitHub Actions auto-run workflow পাওয়া যায়নি। Vercel/external CI নেই—এমন দাবি নয় | বর্তমান external checks inventory; প্রয়োজন হলে active workflow, required checks, deployed smoke test |

**যা আবার বানানোর দরকার নেই:** role/capability model, consent-based public directory, phone-request flows, dues/finance RPC, receipt UI, campaign management, MFA UI ও approval UI ইতিমধ্যে আছে। সেগুলোর correctness/scope পরীক্ষা করে gap ঠিক করতে হবে। `/admin/campaigns` ও `/dashboard/campaigns` একই component reuse করে—দুই URL থাকাই duplicate implementation bug নয়। `/requests` ও `/blood-seekers`, দুই contact-request queue, এবং `/admin/users` বনাম `/dashboard/members` উদ্দেশ্য বুঝিয়ে সমন্বয় করতে হবে; অনুমোদন ছাড়া route মুছে ফেলা নয়।

## Phase 1 — নিরাপত্তা, নির্ভরযোগ্যতা ও সঠিক তথ্য

**লক্ষ্য:** ভুল/গোপন তথ্য না দেখিয়ে বিদ্যমান মূল সিস্টেম নিরাপদে চালু রাখা।

1. F1–F3 সংশোধন; F5 docs reconciliation; F7 CI inventory ও release gates। এ রিপোর্ট লেখা F5-এর documentation অংশ এগোয়, application fix সম্পন্ন করে না।
2. F2-এর narrow route capability guard; navigation, server access ও DB RPC/RLS একসঙ্গে মেলানো। Role label দিয়ে broad access নয়। MFA শুধু UI/middleware নয়—sensitive RPC-তে AAL enforcement আছে কি না independently যাচাই; না থাকলে design ও reviewed migration।
3. Anonymous/member/moderator/partner/cashier/general-secretary/president/founder (এবং legacy admin) দিয়ে read/write negative matrix। Own/other org, suspended/deleted user, revoked permission, consent withdrawal, token expiry/replay অন্তর্ভুক্ত।
4. Dues/finance: duplicate submit, concurrent collect, atomic ledger, void audit, ৳১০,০০০+ entry/void approval, self-approval নিষিদ্ধ—PostgreSQL staging-এ আচরণগত পরীক্ষা। নতুন করে ledger table বানানো নয়।
5. Read-only live schema/deployment reconciliation, environment inventory (secret প্রকাশ নয়), backup ও rollback rehearsal। বর্তমান hosted staging plan-এ সীমা থাকলে disposable PostgreSQL পরিবেশ; production-এ পরীক্ষার data লেখা নয়।
6. Emergency phone ও payment QR মানুষ দিয়ে যাচাই; medical/legal copy review; uploads ও AI/contact endpoints-এর authorization/abuse সীমা।

**Deliverables:** permission matrix, sanitized defect log, reviewed fixes/migrations যেখানে প্রয়োজন, negative-test evidence, deployment/rollback checklist।

**শেষ হওয়ার শর্ত:** critical/high privacy defect খোলা নেই; unauthorized reads/writes ব্যর্থ; count/error সত্য; CI ও production-like build green; data migration হলে backup/rollback ও owner approval।

## Phase 2 — মূল কাজের প্রবাহ ও একীভূত ব্যবহারযোগ্যতা

**লক্ষ্য:** রক্ত চাওয়া, দাতা খোঁজা, সদস্য ও হিসাবের কাজ সহজ করা।

1. উপরের Phase 2 rows অনুযায়ী home → request → track/share এবং donors → request number → status flow end-to-end। Consent ছাড়া নম্বর প্রকাশ নয়।
2. Services hub-এ ৩ প্রধান পথ: “রক্ত দরকার”, “রক্ত দিতে চাই”, “সদস্য/অফিসের কাজ”। Existing URL রাখুন; merge করলে approved redirect/canonical map।
3. Loading/empty/error/permission-denied/success/retry state এক নিয়মে; duplicate submit আটকানো; form label/help ও next action পরিষ্কার।
4. Role dashboard-এ আজকের কাজ, নিজের dues বনাম সবার collection স্পষ্ট, receipt/void history, pending approvals; master data এক উৎসে।
5. Campaign, roster, public donor ও organizations-এর উদ্দেশ্য/visibility আলাদা করে বোঝানো; private bulk import dry-run ও scoped export।
6. Shared shell ও core flows 360/390/768/1280px, keyboard, screen reader, বাংলা/ইংরেজি ও reduced-motion-এ যাচাই। Floating tools যেন form/submit ঢেকে না দেয়।

**Deliverables:** unified component/state patterns, core workflow E2E, page/role acceptance checklist, mobile/keyboard report।

**শেষ হওয়ার শর্ত:** core journeys-এ dead end নেই; error-এ data হারায় না; প্রয়োজনীয় permission ছাড়া action দৃশ্যমান/কার্যকর নয়; Bengali/English ও mobile core flows verified।

## Phase 3 — কনটেন্ট, সৌন্দর্য, পারফরম্যান্স ও পরিচালনা

**লক্ষ্য:** বাকি public/content pages polished করা এবং নিয়মিত মান বজায় রাখা।

1. About/blog/events/gallery/media/FAQ/impact/terms/privacy কনটেন্ট owner ও review date; clinical advice বিশেষজ্ঞ দিয়ে review, claims-এর উৎস।
2. F4 metadata language/canonical/noindex audit; sitemap-এ public published content, private token/receipt/profile utility নয়। robots.txt access control নয়।
3. Real-device measurement নিয়ে বড় client bundle কমানো; image sizes/alt, lazy tools, route-level splitting, public-safe caching—কোনো private response shared cache নয়। F6 CSP report-only → reviewed enforcement।
4. ৭৯ route template-এর smoke suite: valid/invalid dynamic examples; applicable role/session; DB unavailable/empty/error। Lighthouse/axe + manual keyboard/screen reader evidence।
5. Privacy-safe error monitoring, uptime check, backup restore drill, owner runbook, periodic permission/consent/retention audit; performance budget baseline মেপে স্থির।
6. ঐচ্ছিক: safe saved filters, print checklists, campaign calendar export, notification preferences। SMS/WhatsApp automation বা offline cache চাইলে আলাদা consent/cost/privacy decision; donor phone/medical data offline রাখা নয়।

**Deliverables:** complete route QA matrix, content/SEO sign-off, measured performance baseline, release evidence ও operational runbook।

**শেষ হওয়ার শর্ত:** সব route template-এর accountable QA result আছে; broken links/critical accessibility issue নেই; agreed performance budget পূরণ; deployment rollback ও backup restore পরীক্ষিত।

## বাস্তবায়নের নিয়ম

অডিট তৈরির সময় এটি **শুধু অডিট ও পরিকল্পনা** ছিল; পরের user request অনুযায়ী Phase 1-এর code changes নিচের progress ledger-এ আছে। Production role/data/schema/deployment বদলানো হয়নি। প্রতিটি Phase-এর আগে scope ও business সিদ্ধান্ত নিশ্চিত হবে। নতুন feature-এর আগে বিদ্যমান feature/DB reuse; approved migration ছাড়া production SQL নয়। অজানা বিষয়কে “সমাধান হয়েছে” বা পুরোনো finding-কে “আজও bug” বলা যাবে না।


## Phase 1 অগ্রগতি — ১৭ ডিসেম্বর, implementation pass

**অবস্থা: আংশিক বাস্তবায়িত; পুরো Phase 1 complete নয়।** উপরের audit/test ফল audit-পূর্ব snapshot। নিচের ফল এই implementation pass-এর।

| বিষয় | এই pass-এ কী হয়েছে | কী এখনও বাকি |
|---|---|---|
| F1: public organization count | raw donor query সরানো; production-এ read-only definition inspection করে নিশ্চিত করা `get_public_organizations()`-এর `donor_count` ব্যবহার। এটি approved/non-deleted org donor-এর security-definer aggregate, session-এর raw rows নয়। List/detail DB error এখন throw করে sanitized organization error boundary/retry দেখায়; false empty/404 নয়। | **সাময়িকভাবে per-group breakdown সরানো হয়েছে**: existing RPC শুধু মোট দেয়। Group breakdown ফিরিয়ে আনতে reviewed aggregate RPC লাগবে; raw donor access/grant ফেরানো নয়। ভিন্ন role-এ live browser/behavioral QA এখনও বাকি। |
| F2: reviewer gate | active non-staff কেবল exact `/admin/donor-requests`-এ DB capability true হলে প্রবেশ করেন। অন্য admin path rejected; error/null/string truthy capability fail-closed। Missing/inactive profile denied। Non-staff shell শুধু delegated module দেখায়। Staff-এর পূর্বের page-level guard/RLS ও privileged-role MFA gate বজায় আছে। | staging-এ বাস্তব granted/revoked/expired reviewer এবং cookie/session E2E; সব admin page-এর authorization audit এখনও বাকি। |
| F3: campaign error | DB/exception-এ sanitized `503`, `no-store`, retry-after, fixed error log event; empty success কেবল 200। Campaigns page-এ error/retry ও response-shape check। Optional home banner failure-এ hidden থাকে; “ক্যাম্পেইন নেই” বলে না। | Monitoring destination/alert integration; production smoke। |
| F5: docs | docs index-এ নতুন audit-কে current করেছে; পুরোনো role/business docs history হিসেবে চিহ্নিত। | সব পুরোনো live-status দাবির পূর্ণ reconciliation নয়। |
| F7: CI | `.github/workflows/ci.yml` যোগ: main/arena push, main PR, read-only contents permission, timeout, full history, typecheck, zero-warning lint, unit tests, SQL structure check, build, built-CSS suite। | workflow GitHub-এ এখনও push/run হয়নি; required status/branch protection সেট হয়নি। Remote workflow inventory-তে GitHub API `EOF` দিয়েছে; external CI যাচাই অমীমাংসিত। |

### এই pass-এর পরীক্ষার প্রমাণ

- `npm run typecheck` — PASS।
- `npm run lint -- --max-warnings=0` — PASS।
- **পূর্ণ `npm run vercel-build` — PASS:** typecheck + release SQL structure + production build + built-CSS-enabled test suite।
- **437 passed / 1 skipped; 66 test files passed / 1 skipped।** নতুন 27টি পরীক্ষা: middleware 16, campaign API 4, campaign client retry/network/malformed response 3, organization safe total/error/not-found/zero 4। সব mock/source/component checks; এগুলো PostgreSQL role behavior-এর বিকল্প নয়।
- skipped test পুরোনো i18n history guard; সেই base commit এই checkout-এ পাওয়া যায়নি। CI full fetch দিয়ে history পাওয়ার চেষ্টা করবে; skip মানে ওই check পাস নয়।

### নতুন live read-only evidence ও release blockers

Supabase connector দিয়ে **শুধু list/SELECT** চালানো হয়েছে; secret/key retrieval, DDL/DML, role changes, migration বা deployment নয়।

1. Production project `shwtkhmaxemldmsvgvdp` active/healthy। Migration history-তে `20261217123500` Phase 14, `20261217120700` Phase 12, `20261214191238` Phase 13 আছে। Schema presence/ledger match behavioral regression পাসের নতুন প্রমাণ নয়।
2. Read-only `get_public_organizations()` definition: active own/partner organizations, aggregate donor_count where org matches + approved + not deleted। `has_permission()` active profile, scoped/non-expired grants এবং active partner org যাচাই করে।
3. Table-grant **subset** check-এ anon UPDATE/DELETE/TRUNCATE/TRIGGER/REFERENCES = 0; authenticated TRUNCATE = 0। এটি পূর্ণ grant/column/function/default-ACL audit নয়; “সব permission নিরাপদ” বলা যাবে না।
4. **Staging আছে**, `shantichakra-staging` (`yzrbizhxugzvfnffnqeu`), কিন্তু presence check-এ profiles আছে, finance_transactions / public-org RPC / dual-approval RPC নেই। তাই পুরোনো “staging তৈরি করা যায়নি” note বর্তমান inventory নয়; staging প্রস্তুত ও schema-compatible না করে finance behavioral suite চালানো যাবে না। কোনো staged project reset বা production data copy করা হয়নি।
5. **MFA/AAL blocker:** inspect করা dues/finance/role/reviewer RPC-তে সরাসরি `aal` check নেই। Inspected `has_permission`, `is_admin`, `is_finance` helpers-ও role/activity দেখে, AAL নয়। তাই middleware MFA gate-কে DB-level enforcement বলা যায় না। সম্পূর্ণ call graph ও RLS audit, aal1/aal2 direct-RPC negative tests, recovery/access design, তারপর reviewed migration প্রয়োজন। কোনো bypass exploit চালানো হয়নি; metadata inspection-কে exploit proof বলা হচ্ছে না।
6. Emergency phone/QR recipient যাচাই, complete role matrix, token lifecycle, concurrency/atomicity, backup restore drill, live deployment ও browser QA এখনও open। এই gate-গুলো বন্ধ না হওয়া পর্যন্ত Phase 1 complete/release-approved নয়।

পুনর্ব্যবহারযোগ্য **SELECT-only** inventory: `supabase/tests/phase1-readonly-inventory.sql` (উপরের equivalent checks আলাদা SELECT দিয়ে চালানো হয়েছে; এই নতুন ফাইল নিজে live execute করা হয়নি)।

### পরের Phase 1 কাজের ক্রম ও rollback

1. Production-এর schema-only inventory নিয়ে staging drift review ও restore/rollback rehearsal; কোনো user PII copy নয়। Staging baseline প্রস্তুত না হওয়া পর্যন্ত SQL release hold।
2. MFA-sensitive write/read policy scope এবং existing RPC call graph পর্যালোচনা; aal1/aal2 ও unauthorized role tests; owner-approved recovery flow-সহ migration। Broad global permission helper হঠাৎ বদলে account lockout নয়।
3. Staging-এ full role/scope/consent/token/dues/finance-negative এবং concurrency suite; manual mobile/auth smoke। তারপর approved rollout।
4. এই frontend patch rollback করলে raw organization donor query বা campaign fake-200 পুনঃস্থাপন না করে আগের নিরাপদ fallback/maintenance ব্যবহার করুন। DB rollback প্রয়োজন হয়নি—এই pass-এ DB বদলায়নি। GitHub workflow প্রয়োজনে আলাদা reviewed revert; deploy status দেখে rollout সিদ্ধান্ত।


## Phase 1 completion pass — code ও isolated-DB verification

**সঠিক status:** Phase 1-এর এই pass-এর code/migration/test package প্রস্তুত;
**production release ও মূল পরিকল্পনার সব external acceptance gate complete নয়।**
আগের “migration ডিজাইন বাকি” অবস্থার পর এখন নিচের কাজগুলো হয়েছে।

| কাজ | এখনকার প্রমাণ | Production অবস্থা |
|---|---|---|
| Database MFA | `phase15-release-security.sql`: AAL2 ছাড়া admin/founder/president/cashier capability ও legacy helper বন্ধ; mutation guards; NULL-role finance approval fail-closed | নতুন migration এখনও apply হয়নি |
| Middleware/API parity | legacy admin-ও MFA role; upload-এ inactive staff rejected এবং privileged AAL2 check provider/body parsing-এর আগে | frontend deploy হয়নি |
| Role/finance/token validation | বাস্তব disposable PostgreSQL 17.12-এ 29 test groups: all role scopes, active/inactive/no-profile, grant expiry/revocation, token consent/expiry, dues ও finance approval/replay/concurrency | hosted Auth/PostgREST test নয় |
| Group-count breakdown | phone-free aggregate RPC; eight blood groups; unknown/suspended org-এ rows নেই; role-জুড়ে consistent aggregate test; frontend fallback-সহ breakdown ফিরেছে | RPC না থাকলে শুধু total + unavailable message |
| Fresh baseline | migration chain fresh engine-এ চলে; bootstrap column order, optional legacy table ও stray SQL/comment defects সংশোধিত | পুরোনো SQL production-এ পুনরায় চালানো হয়নি |
| Privileges/forms | `audit-privileges.sql` ও Phase 8 public-form suite বাস্তবে PASS; unused campaign hard-delete grant revoked in phase15 | নতুন revoke এখনও production-এ নয় |
| Rollback/restore | migration দ্বিতীয়বার প্রয়োগে একই function/ACL definitions; rollback-এ আগের definitions/ACL ফিরে আসে; local database snapshot→synthetic corruption→separate restore-এ profile/ledger/function digests মেলে | cloud backup/PITR/অন্য host-এ disaster recovery প্রমাণ নয় |
| Contact response safety | phone redirect/failure no-store + no-referrer; back link শুধু same-origin HTTP(S), javascript/data/external link নয় | deploy হয়নি |
| CI | isolated PostgreSQL job যোগ হয়েছে, frontend job-এর পাশাপাশি | GitHub remote run/required check এখনও অযাচাইকৃত |

### পুনরায় চালানোর উপায়

```bash
cd frontend && npm ci
npm run typecheck
npm run lint -- --max-warnings=0
npm run vercel-build
cd ../scripts/db-tests && npm ci && npm test
```

Runner কোনো database URL নেয় না, নিজে loopback-bound database তৈরি করে,
কেবল synthetic fixture ব্যবহার করে এবং শেষে মুছে ফেলে। Supabase platform-এর
`auth` API contract স্থানীয়ভাবে bootstrap করা; hosted pg_cron schedule block
স্থানীয় binary-তে নেই বলে বাদ (retention functions বাদ নয়)। পুরোনো Phase 4/6
suite-এর stale expectation/undeclared variable-কে “passed” ধরা হয়নি; বিস্তারিত
`scripts/db-tests/README.md`-এ।

### এখনও যে কারণে পুরো Phase 1 release-complete বলা যাচ্ছে না

- Hosted staging-এর অসম্পূর্ণ schema reconcile ও actual TOTP recovery/
  PostgREST/browser integration এখনও করা হয়নি। Production/staging data untouched।
- Production baseline backup/restore evidence ও approved recovery procedure
  ছাড়া security migration চালানো নিরাপদ নয়; local clone সেই অনুমোদন নয়।
- Emergency directory-এর নম্বর বা payment QR beneficiary বাস্তবে ফোন/লেনদেন
  করে যাচাই করা হয়নি। Medical/legal wording-এর responsible-person sign-off বাকি।
- Live deployment, real mobile/auth workflow QA ও GitHub required checks বাকি।

এগুলো green না হওয়া পর্যন্ত deployment hold। Phase 1-কে 100% complete বলা
হবে না; তবে পরীক্ষিত code package এখন ready for hosted-staging validation।

**এই pass-এর সর্বশেষ স্থানীয় ফল:** strict typecheck PASS; zero-warning ESLint
PASS; `vercel-build` (release SQL structure + production build + regression)
PASS, **453 tests passed / 1 history-dependent test skipped**, 67 files passed /
1 skipped। PostgreSQL runner PASS: preflight, idempotence/transaction rollback,
privilege audit, Phase 8 forms, 29 security groups ও local clone/restore।

### পরের verification pass: hosted blocker নিশ্চিত

Read-only hosted metadata যাচাইয়ে production-এর ২৪/২৪ prerequisite table
ও core RPC পাওয়া গেছে। Staging-এ ৬/২৪ table এবং finance approval RPC অনুপস্থিত;
সেটি Phase 11 fixture-only environment। তাই migration/reset করা হয়নি।
Production metadata-তে RLS-disabled ordinary public table নেই; audited explicit
anon dangerous grants ও authenticated TRUNCATE grants শূন্য। এগুলো সীমিত catalog
check, সম্পূর্ণ security attestation নয়। নতুন column-level preflight স্থানীয়ভাবে
পরীক্ষিত; hosted column/type parity এখনও যাচাই করা হয়নি।

Actual donor/request API handler-এর ৪০টি regression test যোগ ও PASS হয়েছে।
Migration rollback/idempotence এখন function ছাড়াও relation ACL/RLS ও trigger
definitions compare করে; PostgreSQL runner আবার PASS। বিস্তারিত evidence ও
নিরাপদ reconciliation order:
[Hosted preflight evidence](PHASE1-HOSTED-PREFLIGHT-2026-12-17.md)।

এই continuation-এর final verification: strict typecheck ও zero-warning lint
PASS; `vercel-build` PASS; **493 passed / 1 history-dependent skipped**, 68 test
files passed / 1 skipped। Hosted write/deployment হয়নি।

### আরও শক্ত recovery evidence: cold archive → source deletion → restart

আগের template clone-এর বাইরে এখন পুরো disposable PostgreSQL cluster cleanly
বন্ধ করে tar archive নেওয়া, মূল data directory মুছে ফেলা, অন্য directory-তে
extract ও অন্য loopback port-এ restart পরীক্ষা PASS। **৩৯টি public/auth table**
ও metadata (ACL/RLS/policy/function/trigger/role/sequence/constraint/index)
match করেছে। Restore-এর পর AAL1 founder write ও anonymous raw-phone read blocked,
AAL2 finance capability available। কোনো bootstrap/migration replay করা হয়নি।
এটি **local cold physical restore**, hosted backup/PITR/cross-host/cross-version
বা logical SQL restore নয়। `pg_dump`/`pg_restore` এই binary-তে নেই।
[Recovery drill evidence ও limits](PHASE1-RECOVERY-DRILL-2026-12-17.md)।
PostgreSQL suite পুনরায় PASS; production/staging untouched, rollout hold বহাল।

### Staging reconciliation প্রস্তুতি: read-only inventory + offline diff

`supabase/tests/phase15-schema-inventory.sql` ও `scripts/schema-diff.mjs` যোগ হয়েছে।
Public schema-এর relation/column/type/grant/RLS/policy/trigger/function/index/
constraint/sequence ও selected metadata difference দেখায়; business rows/function
source ফেরত দেয় না, migration বানায় বা apply করে না। Missing/unexpected/changed
objects আলাদা report হয়, malformed input fail করে, overload signatures পৃথক থাকে।
সাতটি offline unit/CLI test PASS; real PostgreSQL-এ synthetic column addition ও
RLS disable সঠিকভাবে detect হয়েছে। এরপর security 29 groups, rollback ও cold
restore আবার PASS; SQL structure/diff checks PASS। এই continuation-এ hosted
inventory export বা schema change করা হয়নি। ব্যবহার ও সীমা `scripts/db-tests/README.md`-এ।

### PR/merge readiness check (user-authorized)

ব্যবহারকারী বাকি repository কাজ যাচাই করে PR ও merge করতে বলেছেন। Final local
verification আবার চালানো হয়েছে: strict typecheck, zero-warning lint,
`vercel-build` PASS (**493 tests pass / 1 history-dependent skip**); database
suite PASS (৭টি offline comparison/CLI test, actual drift detection, ২৯ security
groups, rollback/idempotence, clone ও source-deletion cold archive restore)।

এই repository changes merge করা Phase 1-এর hosted rollout approval বা সব
external acceptance gate complete হওয়ার সমার্থক নয়। Phase 15 SQL স্বয়ংক্রিয়ভাবে
apply করার কোনো workflow নেই; hosted schema reconciliation, real TOTP recovery,
hosted backup evidence এবং ফোন/QR verification এখনও release hold। GitHub/Vercel
integration main merge-এ frontend deployment trigger করতে পারে; নতুন group RPC
না থাকলে UI safe fallback রাখে। PR-তেও এই সীমাগুলো উল্লেখ করতে হবে।

## Phase 2 ও Phase 3 implementation — user-managed PR/merge

সর্বশেষ নির্দেশ: **PR ও merge ব্যবহারকারী করবেন**। এই pass-এ push/PR/merge বা
hosted database change করা হয়নি। সব Phase complete হিসেবে চিহ্নিত করা হয়নি।

### এই pass-এ বাস্তবায়িত

- Services hub-এ তিনটি সরাসরি path: রক্ত দরকার → request/track; রক্ত দিতে চাই →
  registration/eligibility; সদস্য ও অফিস → dashboard/own dues। URL অপরিবর্তিত,
  search/filter empty হলেও path থাকে; dashboard permission বাড়ানো হয়নি।
- বাংলা/ইংরেজি নির্দেশনা; guaranteed match/জরুরি চিকিৎসার বিকল্প হওয়ার দাবি
  নয়। Filter buttons-এ aria-pressed, responsive grid ও theme-aware link colour।
- Tracking utility sitemap থেকে সরানো, noindex/nofollow ও no-referrer।
  Invite/reveal/donor-contact/track/certificate/Auth callback/reset-password
  routes-এ response-level noindex/noarchive, no-referrer ও private/no-store।
  এগুলো authorization-এর বিকল্প নয়।

### Verification

Typecheck ও zero-warning lint PASS। Full vercel-build PASS: **499 tests passed /
1 history-dependent skipped**, 70 files passed / 1 skipped। ছয়টি নতুন regression
bilingual journeys, empty-search next steps, sitemap, metadata ও header config
cover করে। স্থানীয় production server-এ services/track এবং synthetic-token
reveal/invite ও certificate shell HTTP 200; sensitive paths-এ সঠিক privacy headers
পাওয়া গেছে। Invalid-token shell 200 মানে token valid/approved নয়; hosted token
flow পরীক্ষা নয়। Existing HTML a11y script-এ services ও track PASS, unlabeled
controls 0। এটি browser E2E/axe/contrast/real-device/screen-reader প্রমাণ নয়।

### Remaining acceptance gates

| Phase | বাকি কাজ | প্রয়োজনীয় প্রমাণ |
|---|---|---|
| 1 | Hosted staging reconcile, real MFA recovery/PostgREST, hosted backup, phone/QR verification | approved diff/migration, behavioral evidence, hosted restore ও responsible-person sign-off |
| 2 | Request→track/share, phone-request→status, role dashboards/receipt/void/import/export E2E | synthetic hosted accounts দিয়ে browser tests; permission ও data-retention assertions |
| 2 | 360/390/768/1280px, keyboard/reduced-motion/Bengali-English flows | real browser/device ও assistive-tech results |
| 3 | 79 route templates, dynamic valid/invalid, empty/error/DB-down states | accountable QA matrix, broken-link/axe/manual results |
| 3 | Clinical/legal/content ownership, review dates, performance/CSP | expert sign-off ও measured device baseline/reviewed rollout |
| 3 | Monitoring/uptime/retention ও production recovery | approved integrations, alert delivery, hosted rollback/restore evidence |

এই gate ছাড়া সব Phase complete বা production release approved বলা যাবে না।

### Phase 2–3: actual browser verification যোগ ও স্থানীয় PASS

আগের HTML-only a11y check-এর বাইরে pinned Chromium + Playwright-core + axe
runner যোগ হয়েছে। 360/390/768/1280px, বাংলা/ইংরেজি, light/dark Services hub,
reduced-motion, actual keyboard Tab, empty-search next actions এবং incomplete
request form-এ validation/input retention মিলিয়ে **২৪ scenario PASS**। এই scope-এ
axe violation, horizontal overflow ও uncaught page error শূন্য। Selected private
route headers-ও HTTP-তে যাচাই হয়েছে। Full build/strict typecheck/zero-warning
lint আবার PASS; unit/regression **499 pass / 1 history-dependent skip**।

Runner `frontend/scripts/browser-smoke.mjs`; `npm run test:browser` (build-এর
পরে)। Report gitignored `.browser-results/report.json`; CI-তে build-এর পরে
browser gate/report upload যোগ, Node22 করা হয়েছে। Browser external network
blocked; synthetic input only; hosted Auth/DB write নেই। Sandbox-এর missing
NSS/NSPR bundled libraries দিয়ে পূরণ করা হয়েছে, system config বদলানো হয়নি।

এতে services/request-এর নির্দিষ্ট responsive/keyboard/axe gate শক্ত হয়েছে,
**সব Phase complete নয়**: 79 route full QA, hosted core/role/consent journeys,
full form save/error recovery, real device/screen-reader/performance, expert
sign-off, hosted backup ও phone/QR verification এখনও open। ব্যবহারকারী নিজে
PR/merge করবেন; এই pass-এ push/PR/merge করা হয়নি।
