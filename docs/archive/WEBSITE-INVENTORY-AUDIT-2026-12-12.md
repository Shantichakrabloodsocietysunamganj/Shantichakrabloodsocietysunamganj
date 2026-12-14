# শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ — পূর্ণ ওয়েবসাইট ইনভেন্টরি, অডিট ও আধুনিকায়ন পরিকল্পনা

**তারিখ:** ১২ ডিসেম্বর ২০২৬<br>
**পর্যালোচিত শাখা:** `arena/6a2b7313-shantichakrabloodsocietysunamg`<br>
**পরিধি:** Next.js পেজ/রুট, API ও shared components, static content, Supabase schema/policies ও সীমিত production metadata/aggregate, Vercel deployment metadata এবং বিদ্যমান পরীক্ষা।<br>
**পরিবর্তন:** এই follow-up-এ branch-এর source/content ও tests-এ অগ্রাধিকারভিত্তিক নিরাপদ সংশোধন করা হয়েছে; production database/schema/deployment পরিবর্তন করা হয়নি।

## ফল কীভাবে পড়বেন

- **কোডে নিশ্চিত:** এই branch-এর source/config/test-এ সরাসরি দেখা যায়। এটি production-এ একই code চলছে—তার প্রমাণ নয়।
- **লোকাল যাচাই:** এই branch-এ test/build চালানো হয়েছে। এটি live browser, সব account role বা real Supabase workflow পরীক্ষা নয়।
- **লাইভ read-only:** Supabase/Vercel connector-এর মাধ্যমে সীমিত health, aggregate ও deployment metadata দেখা হয়েছে; কোনো record পড়ে report-এ প্রকাশ, insert, update বা delete করা হয়নি।
- **যাচাই বাকি/ঝুঁকি:** কোড বা aggregate দেখে সন্দেহ/ঘাটতি চিহ্নিত; বাস্তব ব্যবহার, সম্মতি, তথ্যের সত্যতা বা আইনি/চিকিৎসা বৈধতা প্রমাণিত নয়।

## ১. নির্বাহী সারাংশ

সাইটটি শুধু প্রচারমূলক ওয়েবসাইট নয়—রক্তের অনুরোধ, দাতা ডিরেক্টরি ও সম্মতি, volunteer/member workflow, অর্থ-সংক্রান্ত dashboard, content publishing এবং admin tools-সহ একটি বড় সেবা-প্ল্যাটফর্ম। কোডে bilingual UI, dark theme, shared component library, safe-view pattern, tests এবং Supabase RLS-ভিত্তিক কাঠামো আছে। নতুন করে সবকিছু বানানোর চেয়ে প্রথমে তথ্যের বিশ্বাসযোগ্যতা, privacy, operational health ও role-based browser testing নিশ্চিত করা বেশি জরুরি।

### এখনই নজর দেওয়ার মতো ফল

1. **লাইভ Realtime service unhealthy।** Supabase-এর DB/Auth/REST/Storage health ভালো, কিন্তু Realtime health check ব্যর্থ। একই live audit-এ `blood_requests` `supabase_realtime` publication-এ আছে, `donors` নেই—যদিও SQL setup দুটিই যোগ করার চেষ্টা করে। বর্তমান public request hook নিরাপদ projection-এ polling করে; তাই এটিকে পুরো সাইট বন্ধ বলে ধরা যাবে না, কিন্তু service/config drift যাচাই দরকার।
2. **দাতা-ফোনের সম্ভাব্য মিল আছে, নিশ্চিত duplicate নয়।** একই normalized phone-এ ৩টি group/৭টি active donor row এবং একই phone+name-এ ২টি group পাওয়া গেছে। এটি কেবল review candidate; স্বয়ংক্রিয় merge/delete করা যাবে না। অন্য নির্বাচিত duplicate criteria-তে শূন্য group মানে শুধু ওই নিয়মে মিল পাওয়া যায়নি।
3. **Static blog ও homepage-এর বিশ্বাসযোগ্যতা-সংক্রান্ত copy এই branch-এ সংশোধিত।** ২৪/৭/তাৎক্ষণিক ফল ও সরাসরি donor-phone যোগাযোগের দাবি সরিয়ে conservative bilingual fallback copy বসানো হয়েছে। তবে production database-এ publish হওয়া blog content দেখা বা বদলানো হয়নি—সেগুলো admin/editor review বাকি।
4. **অযাচাইকৃত testimonial fallback এই branch-এ সরানো।** এখন homepage-এ fetched database testimonials থাকলেই section দেখায়; approval/consent filtering independently যাচাই করা হয়নি। কোনো story-কে মিথ্যা বলা হচ্ছে না—source/consent নিশ্চিত না হওয়া পর্যন্ত static personal quote দেখানো হয় না।
5. **Analytics consent ও script safety branch-এ উন্নত।** Banner-এ “শুধু প্রয়োজনীয়”/“অ্যানালিটিক্স অনুমোদন”, privacy page থেকে পছন্দ বদলানো, consent-এর পরেই script load, strict GA4 ID validation ও safe client-side loader যোগ হয়েছে। Live ID অনুপস্থিত—production-এ এই code deploy/বাস্তবে consent flow চলছে কি না অজানা।
6. **অন্যান্য copy fixes:** emergency-directory বানান, stale Google voice translation ও ২-মিনিট registration claim ঠিক করা; FAQ fallback-এ নির্দিষ্ট interval/instant reach/security guarantee সরানো; donation impact wording-কে সম্ভাব্য সহায়তা হিসেবে লেখা; guide/eligibility self-check-এ final clinical decision-এর disclaimer; privacy policy-তে collection/access সীমা স্পষ্ট করা হয়েছে।
7. **আগের কয়েকটি গুরুত্বপূর্ণ code issue-ও branch-এ সংশোধিত**, কিন্তু production browser-এ confirm করা হয়নি: donor photo upload path সরানো, AI-এর donor contact/medical claims ঠিক করা, live request feed-এ নতুন item শনাক্ত করা ও ভুল cached fallback বন্ধ, stats error-কে ০ না দেখানো, certificate query error state যোগ করা এবং third-party TTS বাদ দেওয়া। বিস্তারিত §৪-এ.

## ২. Route ও feature inventory

`frontend/src/app`-এ **৭০টি `page.tsx`** পাওয়া গেছে: **৩৯ public/account/special, ১১ dashboard, ২০ admin**। Dynamic route-এ একটিই template; প্রতিটি record-কে আলাদা page হিসেবে গণনা করা হয়নি। Route path collision পাওয়া যায়নি। Page থাকা মানেই route production-এ ঠিকমতো চলে—এমন নয়।

### ২.১ Public, account ও special page — ৩৯টি

| বিভাগ | রুট | প্রধান কাজ |
|---|---|---|
| রক্তসেবা | `/`, `/donors`, `/donor/[id]`, `/become-donor`, `/request-blood`, `/requests`, `/requests/[id]`, `/blood-seekers`, `/track`, `/sos`, `/match`, `/emergency` | হোম, সম্মত দাতা খোঁজা, donor verification page, নিবন্ধন, অনুরোধ পোস্ট/দেখা, follow-up, জরুরি তথ্য ও সহায়তা নির্দেশনা |
| স্বাস্থ্য/সহায়ক টুল | `/eligibility`, `/compatibility`, `/guide`, `/services`, `/certificate` | সাধারণ eligibility/compatibility তথ্য, গাইড, service catalogue ও printable donor certificate |
| সংগঠন/প্রকাশনা | `/about`, `/impact`, `/events`, `/gallery`, `/media`, `/blog`, `/blog/[slug]`, `/faq`, `/organizations`, `/organizations/[slug]`, `/donate`, `/transparency`, `/contact` | পরিচিতি, impact, কার্যক্রম, ছবি, media, article, FAQ, partner directory, আর্থিক সহায়তা, transparency ও contact |
| অংশগ্রহণ/অ্যাকাউন্ট | `/volunteer`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/invite/[token]`, `/notifications`, `/privacy`, `/terms` | volunteer, auth/reset/invitation, notification ও নীতিমালা |

### ২.২ Member dashboard — ১১টি

`/dashboard`, `/dashboard/approvals`, `/dashboard/donors`, `/dashboard/donors/consent`, `/dashboard/dues`, `/dashboard/dues/receipts`, `/dashboard/dues/receipts/[id]`, `/dashboard/finance`, `/dashboard/invitations`, `/dashboard/members`, `/dashboard/settings`।

### ২.৩ Admin — ২০টি

`/admin`, `/admin/activity`, `/admin/blog`, `/admin/broadcast`, `/admin/committee`, `/admin/donation-methods`, `/admin/donations`, `/admin/events`, `/admin/faq`, `/admin/import`, `/admin/media`, `/admin/media-coverage`, `/admin/partners`, `/admin/reports`, `/admin/seo`, `/admin/settings`, `/admin/testimonials`, `/admin/trash`, `/admin/users`, `/admin/volunteers`।

**পরিভাষার ঝুঁকি:** `/admin/donations`-এ রক্তদানের record এবং `/donate`/`/dashboard/finance`-এ অর্থের donation/ হিসাব—দুটিই “donation” শব্দে বোঝানো হতে পারে। UI-তে “রক্তদান রেকর্ড” বনাম “আর্থিক অনুদান/হিসাব” নাম স্পষ্ট করুন।

### ২.৪ API, route handlers ও shared capability

- `/api/chat`, `/api/upload`, `/api/donors/[id]/contact`, `/api/requests/[id]/contact` — ৪টি API route; `/auth/callback` আলাদা auth route handler।
- SEO metadata, sitemap, robots ও web manifest আছে। PWA manifest থাকলেও service worker/offline app আছে—এমন প্রমাণ এই audit-এ পাওয়া যায়নি; full PWA audit করা হয়নি।
- Shared UI-তে navbar/mobile navigation, বাংলা–ইংরেজি toggle, light/dark theme, command palette, toast/confirm dialog, cookie banner, emergency banner, floating actions এবং AI chat/voice রয়েছে।
- Source inventory-তে ৯টি layout, ১৫টি loading file, ৩টি error file এবং বর্তমান পরিবর্তনের পর ৪২টি test file আছে (৪১টি pass, ১টি shallow-history কারণে skipped)।

### ২.৫ Content/data catalog

- Public service catalogue-এ **২৮টি** item; services page, menu, command palette ও homepage preview-তে একই source ব্যবহারের উদ্দেশ্য আছে।
- Static blog-এ **১০টি** article; database-এ publish হওয়া অতিরিক্ত article থাকতে পারে।
- আগে home fallback-এ **৪টি নামসহ success story** ছিল; এই branch-এ unverified static story ও নাম সরানো হয়েছে। Live database testimonial-এর approval/consent filtering এখনও source ও production flow-এ যাচাই করা দরকার।
- Emergency directory-তে **৪টি national hotline**, Sunamganj-এর ১টি facility record, Sylhet-এর ৯টি facility record আছে। Code-এ নিজেই নম্বর মাঝে মাঝে যাচাই করার সতর্কতা; এই audit-এ phone-call verification হয়নি।
- `site.ts`-এ hard-coded সংগঠন/যোগাযোগ/mission/vision ও founder/committee data-ও আছে। Live organization details-এর পূর্ণ সত্যতা যাচাই করা হয়নি।

## ৩. বর্তমান কোডে পুনরাবৃত্তি, ঘাটতি ও content-risk

### ৩.১ সম্ভাব্য পুনরাবৃত্তি বা কাছাকাছি কাজ

| ক্ষেত্র | পর্যবেক্ষণ | সুপারিশ |
|---|---|---|
| `/requests` ও `/blood-seekers` | দুটিই request feed-ভিত্তিক; route ও presentation আলাদা। উদ্দেশ্য কিছুটা overlap, আবার আলাদা view/CTA-ও আছে। | কোনটি primary “অনুরোধ” আর কোনটি “লাইভ সহায়তা” হবে তা usability test-এ ঠিক করুন। একীভূত করলে পুরোনো URL redirect/canonical রাখুন। |
| `/sos`, `/match`, `/track`, `/emergency` | জরুরি অবস্থায় ব্যবহারকারীকে ভিন্নভাবে সাহায্য করে; entry point-এর ভাষা/CTA পরস্পর অনুরূপ হতে পারে। | “এখন কী করব?”—একটি প্রধান route/CTA; তারপর ট্র্যাকিং, জরুরি নম্বর ও request post-এর সুস্পষ্ট আলাদা কাজ। |
| Home previews বনাম full pages | home-এ দাতা, অনুরোধ, FAQ, service, events/success story-এর preview পুনরায় থাকে। | Preview + বিস্তারিত লিংক গ্রহণযোগ্য; মূল তথ্য এক data source থেকে নিন ও repeat copy sync রাখুন। |
| AI/FAQ/guide/blog | একই eligibility ও donor-contact বিষয় কয়েকটি content source-এ পুনরায় আছে; wording আলাদা হলে ঝুঁকি। | অনুমোদিত medical/privacy fact sheet; source, reviewer ও last-reviewed date; automated consistency checks। |
| Founder/committee roster | `site.ts`-এর founder ও current committee list-এ একই রকম নাম থাকতে পারে; উদাহরণ: “রাহাত আহমেদ/রাহাত আহমদ”, “সালমান আহমেদ/সালমান আহমদ”। | সম্ভবত একই ব্যক্তি কি না নিশ্চিত করে এক বানান/role/date উৎসে রাখুন। এটি সম্ভাব্য spelling/identity overlap, নিশ্চিত duplicate নয়। |

### ৩.২ শনাক্ত copy mismatch ও branch-side সংশোধন

1. `frontend/src/data/emergency.ts`-এ ১৬২৬৩ নম্বরের নাম আগে **“শাস্থ্য বাতায়ন”** ছিল—এই branch-এ বানান “স্বাস্থ্য বাতায়ন” করা হয়েছে। জরুরি যোগাযোগের নম্বর/সেবার বর্তমানতা আলাদাভাবে ফোনে যাচাই করুন; এই code change যাচাই নয়।
2. `frontend/src/data/blog-articles.ts`-এর ১০টি static fallback article-এ এই branch-এ দাতার নম্বর/WhatsApp-এ সরাসরি যোগাযোগ, “২৪ ঘণ্টা” সেবা, তাৎক্ষণিক response এবং নিশ্চিত donor availability-র দাবি সরিয়ে cautious bilingual copy যোগ হয়েছে। তবে database-এ publish হওয়া dynamic blog content এবং `frontend/src/lib/i18n-dict/blog.ts`-এর translation-এ পুরোনো wording থাকতে পারে; admin/editor review দরকার।
3. Static fallback blog-এ blood donation eligibility, intervals, infection-risk এবং compatibility নিয়ে চিকিৎসা-সম্পর্কিত তথ্য আছে। ভাষা সতর্ক করা হয়েছে এবং FAQ fallback-এ নির্দিষ্ট eligibility threshold বাদ দেওয়া হয়েছে; eligibility calculator/guide-এর simplified interval logic-ও এখনও clinician/blood-bank review পায়নি। Page/result-এ final screening ও estimate-only disclaimer যোগ হয়েছে, তবে **যোগ্য clinician দ্বারা clinical review হয়নি**; definitive guidance হিসেবে ব্যবহার করার আগে review করান।
4. `frontend/src/lib/i18n-dict/copy.ts`-এর voice-selection translation-এ stale Google Translate/female-voice label সরানো হয়েছে; তবে user-facing local voice availability message আলাদা করে যোগ করা হয়নি।
5. `frontend/src/data/site.ts`-এর ৪টি unverified static success story ও `pages.ts`/`places.ts`-এর fallback name translation-গুলো সরানো হয়েছে। Homepage fetched testimonials থাকলেই section দেখায়; database record approval/consent filtering, source, quote approval ও withdrawal handling end-to-end যাচাই করা বাকি।

### ৩.৩ ডেটা ও privacy workflow-এর ঘাটতি/যাচাই বাকি

- Newsletter form `subscribe_to_newsletter` RPC ডাকে এবং ব্যর্থ হলে success দেখায় না—ভালো। Copy-তে unsubscribe/remove করতে সংগঠনের সঙ্গে যোগাযোগ করতে বলা হয়; এই review-তে self-service unsubscribe বা newsletter delivery/scheduling process নিশ্চিত হয়নি। বাস্তবে update না পাঠালে “newsletter” প্রতিশ্রুতি আরও সীমিত করুন; পাঠালে unsubscribe ও consent flow দিন।
- Privacy policy-তে AI/provider, browser voice, contact-access logging ও retention লক্ষ্য বলা আছে। কিন্তু cleanup schedule বাস্তবে চলছে কি না, data deletion সম্পূর্ণ হয় কি না, এবং প্রতিটি vendor/retention বিস্তারিত—এই audit-এ যাচাই হয়নি। নীতির ভাষা বাস্তব config/process-এর সঙ্গে মেলান।
- Donor phone public HTML-এ না রেখে contact API/RPC দিয়ে ব্যবহার করার design দেখা গেছে; public donor query-তে `public_donors` safe projection ব্যবহৃত হয়। এটি static source finding; live role/abuse/permission end-to-end test নয়।
- Patient name, hospital, condition, phone ও request message-এর মতো সংবেদনশীল তথ্য সংগ্রহের ক্ষেত্রে minimum necessary data, public visibility, consent, retention, audit access ও analytics exclusion পুনরায় নির্ধারণ করুন।
- Browser local storage-এ chat বা requester follow-up ownership token রাখা হয়—এই design source-এ দেখা গেছে। অন্য device, shared browser বা storage clear হলে user recovery কীভাবে হবে এবং device privacy কেমন হবে, বাস্তব flow-এ যাচাই করুন।
- Sitemap static route ও static blog article তৈরি করে; database blog বা organization detail route যুক্ত হয় কি না নিশ্চিত নয়। Static route-এর `lastModified` sitemap generate হওয়ার সময় বর্তমান তারিখে বসে; route-এর প্রকৃত content update time ব্যবহার করা ভালো। Public donor/request dynamic ID sitemap-এ না থাকা privacy-র পক্ষে ভালো হতে পারে—কোন route index করা উচিত SEO ও privacy মিলিয়ে ঠিক করুন।

### ৩.৪ Bilingual literal-copy audit — ১২ ডিসেম্বর follow-up

- Scan discrepancy মীমাংসা: আগের direction-aware script ২৬০ callsite/১৯৪ key/৭৪ file বলেছিল, কারণ `tr(s)`-এর মতো wrapper call-এ identifier-কে literal dictionary key ধরে ফেলেছিল। কেবল literal `tx`/`tr` argument ধরলে remediation-এর আগে ১৯৬টি unmapped callsite/১৮০ key/২৫টি admin-dashboard file পাওয়া যায়; আগের coverage test-ও admin/dashboard path বাদ দিত, তাই তার pass সম্পূর্ণ coverage প্রমাণ করেনি।
- `useTr()` থেকে destructured `t` alias-গুলোও ধরার পর আরও ১৫৮টি unmapped callsite/১৫১টি key পাওয়া যায়। মিলিয়ে remediation-এর আগে ৩৫৪টি direct-literal callsite/৩৩১টি unique key (৩২৯ বাংলা→ইংরেজি, ২ ইংরেজি→বাংলা), ৩৪টি admin/dashboard file-এ ছিল; এই historical scan conditional expression-এর literal branch আলাদা করে গণনা করেনি। Runtime dictionary-তে এসব copy যোগ করা হয়েছে। এখন `frontend/src/lib/i18n-coverage.test.ts` সব non-test TS/TSX application source-এ value-based `tx`/`tr` ও `useTr()`-এর `t` alias-এর literal argument এবং উভয় branch-এ literal string থাকা conditional expression সঠিক দিক দিয়ে যাচাই করে; DonorsClient-এর singular/plural ফলাফলও এভাবে ধরা হয়। পাশাপাশি `@/lib/i18n` থেকে imported key-based `t`-এর alias ও সরাসরি forwarding wrapper আলাদা করে শনাক্ত করে literal key-গুলো runtime `DICT`-তে আছে কি না যাচাই করে—`t as tr`-এর মতো নামের সংঘর্ষকে value-based translator হিসেবে ধরা হয় না। Follow-up-এ একটি stale `nav.onLogout` key `nav.logout` করা হয়েছে; Navbar-এর তিনটি navigation key-ও `t(l.key, lang)`-এর বদলে আলাদা literal call হিসেবে লেখা হয়েছে। ফলে বর্তমান scan-এ ১৬টি source file-এর মধ্যে ১৩টি file-এ ১০৬টি literal key call যাচাই হয়; unknown `DICT` key বা simple forwarding helper-এর বাইরের non-literal key argument—দুটিই ০। Value-based dynamic/interpolated arguments, database content, metadata ও browser-এর live language behavior এই static check-এর আওতায় নয়। এই অনুবাদ source copy-র যাচাই—চালু production permissions, RPC বা data behavior-এর প্রমাণ নয়।
- Hard-coded `aria-label` AST check-ও এখন সব application source-এ চলে; admin/dashboard loading ও monthly chart label-ও নির্বাচিত ভাষায় বদলায়। Facebook/WhatsApp brand label এবং ইচ্ছাকৃত bilingual language-toggle label allowlist-এ আছে। Breadcrumb navigation, toast region ও dialog-close label bilingual; transparency page-এ duplicate breadcrumb landmark সরানো হয়েছে।
- Public claim/copy follow-up: Bangladesh map এখন illustrative বলে জানায়, “coming soon”/সম্পূর্ণ active-র বদলে সাইটে কোন বিভাগের তথ্য তালিকাভুক্ত তা বলে, এবং animated cross-division/network claim সরায়; guide-এর খাবার/বিশ্রামের অনিরীক্ষিত নির্দেশনার বদলে blood service-এর নির্দেশনা নিতে বলে; compatibility chart-কে educational-only বলে; organization page-এ production permission/filter অনিরীক্ষিত বলে; invitation link copy-তে account-contact match ও link privacy স্পষ্ট করে; request share-এ urgency date-window অনুযায়ী দেখায় এবং WhatsApp action-কে সঠিক নামে চিহ্নিত করে। Eligibility calculation/categories, ৯০/১২০ দিনের interval logic ও clinical logic বদলানো হয়নি।

### Public request feed ও contact path — source review

- পর্যালোচিত browser-facing feed, detail, track, home activity, alert ও follow-up code `public_blood_requests` view পড়ে; ওই পথগুলো raw `blood_requests` table পড়ে না। Repository-র view allowlist-এ `id`, `patient_name`, `blood_group`, `units_needed`, `hospital`, `district`, `upazila`, `needed_date`, `contact_name`, `message`, `blood_component`, `request_type`, `status`, `created_at` আছে। `contact_phone`, `hemoglobin`, `disease`, `patient_age`, `patient_gender`, `requested_by` নেই।
- **এটি anonymous dataset নয়:** view-তে সম্পূর্ণ patient/contact name ও optional `message` রাখা আছে। `maskName()`-এ multi-part নাম সংক্ষিপ্ত হয়, কিন্তু single-part নাম অপরিবর্তিত থাকে; card/detail-এ message কিছু ক্ষেত্রে যেমন দেওয়া হয়েছে তেমনই দেখা যায়। Direct view/API response-এ নাম বা note mask হয় না। Migration-এ `anon`-এর view `SELECT` grant আছে। তাই এই migration-গুলো production-এ একইভাবে প্রয়োগ থাকলে ওই নাম/নোট সরাসরি view থেকে পড়া যায়। এই turn-এ live view definition বা grants পড়া হয়নি। Request form ও privacy page-এর disclosure এখন single-part নাম, note visibility ও unverified production state স্পষ্ট করে।
- `phase2-privacy.sql` anon-এর raw table `SELECT` প্রত্যাহার করে এবং authenticated raw read-কে requester/staff-এ সীমিত করে; `phase5-privilege-hardening.sql` view-তে write বন্ধ করে `SELECT`-only grants দেয়। `schema.sql`-এর bootstrap policy নিজে এখনও public read (`using (true)`) — bootstrap file-কে privacy migration-গুলোর বিকল্প ভাববেন না।
- `donor-privacy.sql`-এর প্রাথমিক view definition-এ `patient_age` ও `patient_gender` ছিল; এই branch-এ দুটো বাদ দিয়ে Phase 2 allowlist-এর সঙ্গে মিলিয়েছি এবং static contract test যোগ করেছি। এটি migration source/test পরিবর্তনমাত্র; live SQL চালানো হয়নি এবং existing deployment-এ নিজে থেকে প্রয়োগ হবে না।
- Request contact phone view-তে নেই, কিন্তু `/api/requests/[id]/contact` `get_request_contact(uuid,text,text)`-এ যায়। Repository-তে RPC-টি `SECURITY DEFINER`, `anon`/`authenticated`-কে `EXECUTE` দেওয়া এবং IP hash argument (`p_ip_hash`) caller থেকে নেওয়া হয়; rate-limit query সেই caller-supplied value-তেই group করে। সরাসরি RPC caller নতুন ৩২+ অক্ষরের hash পাঠিয়ে সীমা এড়াতে পারে—এটি source-level design risk, live exploit/runtime proof নয়। Contact API-কে private/server-only RPC ও trusted/shared rate-limit architecture-এ নেওয়ার জন্য আলাদা reviewed migration, staging ও regression test দরকার; এই turn-এ তা বদলানো বা deploy করা হয়নি।

### Requester follow-up — source timing

- Submission-এর সময় browser `localStorage`-এ request ID, management token ও reminder time রাখে। প্রথম check-এর সময় browser-local date/time-এ প্রয়োজনের তারিখের সন্ধ্যা ৬টা অথবা submit-এর ১২ ঘণ্টা পরে—যেটি পরে। Component সাইটে active/visible থাকলে শুরুতে, প্রতি ৬০ সেকেন্ডে, focus ও visibility change-এ পরীক্ষা করে; বন্ধ browser-এ push/SMS/scheduled reminder নেই।
- “Still looking” নির্বাচন করলে RPC ও local record-এ প্রায় ২৪ ঘণ্টা পরে check হয়; dismiss/Esc করলে local check ৬ ঘণ্টা পিছোয়। “Received” করলে request `completed` mark হয় এবং local token মুছে যায়। Database-এ `next_prompt_at` column/index আছে, কিন্তু repository-তে এই timestamp পড়ে চালানোর cron/trigger/scheduler পাওয়া যায়নি—আসল prompt browser storage থেকেই আসে।
- Success screen-এর bilingual copy এখন ৬ p.m. local time/ন্যূনতম ১২ ঘণ্টা, ২৪ ঘণ্টা recheck, ৬ ঘণ্টা snooze, browser availability ও no-SMS সীমা জানায়। Unit test scheduling calculation cover করে; browser lifecycle, storage failure ও live RPC workflow এখনও runtime-tested নয়।

## ৪. আগের গুরুত্বপূর্ণ সমস্যার branch-side অবস্থা

নিচেরগুলো বর্তমান source review-এ সংশোধিত দেখা গেছে; **এগুলো live production deployment বা পূর্ণ runtime test-এর নিশ্চয়তা নয়**।

| আগের সমস্যা | এই branch-এ বর্তমান অবস্থা | যা এখনো বাকি |
|---|---|---|
| সাধারণ donor form-এ optional image দিলে staff-only upload API-তে 401 হয়ে submit আটকে যাওয়া | Form থেকে image/upload step সরানো; registration সরাসরি donor record submit করে। | Public/member submission, RLS, duplicate handling ও consent বাস্তব Supabase-এ পরীক্ষা। |
| AI donor phone/availability সম্পর্কে ভুল প্রতিশ্রুতি ও নির্দিষ্ট চিকিৎসা নির্দেশনা | Prompt ও offline answer-এ donor phone private, consent/approval, doctor/blood bank decision ও compatibility caveat আছে। | সব static blog/FAQ/guide-এ একই নিয়ম; qualified clinical review; বাংলা/ইংরেজি red-team tests। |
| Request feed-এ new badge/count বাস্তবে কাজ না করা | Safe `public_blood_requests` projection-এ polling; prior IDs-এর তুলনা, fresh badge/count, last-updated/error states আছে। `live=false` polling-কে প্রকৃত realtime বলে না। | Production network outage, filter change, background/resume, duplicate poll ও alert behavior browser E2E। |
| Feed error ঢেকে cache-কে সম্পূর্ণ তালিকা দেখানো | Hook error আলাদা করে; cached request-কে পূর্ণ live feed হিসেবে দেখায় না। | Real network failure/empty vs error পরীক্ষা। |
| Home count query ব্যর্থ হলে ০ দেখানো | Counts error হলে `null`/unknown state; প্রকৃত ০ থেকে আলাদা। | Live homepage UI ও একেক RPC failure injection। |
| Certificate query error-কে ০/registration prompt হিসেবে দেখানো | Auth/donor/donation query error আলাদা; retry message আছে। | Authenticated browser flow এবং certificate data accuracy/official verification policy। |
| AI বাংলা TTS-এ text তৃতীয়-পক্ষ URL-এ পাঠানো; microphone blocked | TTS local browser voice only; browser-recognition disclosure/error handling; Permissions-Policy-তে `microphone=(self)`। | Browser/provider-এর voice/privacy behavior, device-specific error, user disclosure বাস্তবে পরীক্ষা। |
| Emergency directory details যাচাইহীনভাবে নিশ্চয়তার সঙ্গে বলা | Code-এ সতর্কতা ও কিছু নম্বরের source note আছে; Sunamganj-এর নম্বরকে জরুরি বিভাগের নম্বর বলা হয়নি। | প্রতিটি নম্বরে কল, current service/hour/blood-bank availability নিশ্চিত, যাচাইকারী ও next review date যোগ। |

## ৫. লাইভ Supabase/Vercel read-only ফল — ১২ ডিসেম্বর ২০২৬

### ৫.১ Supabase health ও configuration

Project reference `shwtkhmaxemldmsvgvdp`-এর connector health check:

| Component | ফল |
|---|---|
| Auth | Healthy |
| Database | Healthy |
| REST | Healthy |
| Storage | Healthy |
| Realtime | **Unhealthy — “Service health check failed”** |

Publication membership check: `blood_requests` `supabase_realtime` publication-এ অন্তর্ভুক্ত; `donors` অন্তর্ভুক্ত নয়। `supabase/schema.sql`/`supabase/enable-realtime.sql` setup-এ দুটিই শর্তসাপেক্ষে যোগ করার intent আছে। এটি configuration drift-এর লক্ষণ; কীভাবে/কবে হয়েছে বা কোনো বর্তমান feature নির্ভর করছে কি না—এই SELECT/metadata check দিয়ে নির্ধারিত নয়। Realtime service unhealthy থাকায় production UI-তে recovery/status যাচাই করে তারপর operator-controlled fix করুন; production-এ schema script অন্ধভাবে পুনরায় চালাবেন না।

Migration history-তে সর্বশেষ তালিকাভুক্ত entry: `20261211065631 phase6_9_fix_get_dues_arrears`। কোনো migration চালানো হয়নি। তালিকা সর্বশেষ দেখানো মানেই সব production object ওই migration-এ আছে—এমন নয়।

### ৫.২ সম্ভাব্য duplicate—শুধু aggregate

| নির্বাচিত key/criteria | মিলের group | ব্যাখ্যা |
|---|---:|---|
| Active donor-এর normalized phone | **৩ group / ৭ row** | সম্ভাব্য ফোন-মিল; বাস্তব ব্যক্তি/শেয়ার করা নম্বর হতে পারে। |
| একই normalized phone + normalized name | **২ group** | তুলনায় শক্তিশালী candidate; তবুও confirmed duplicate নয়। |
| Active blood request: patient/hospital/blood group/date | ০ | কেবল এই exact key-তে group মেলেনি। |
| Dues: member/year/month | ০ | কেবল এই exact key-তে group মেলেনি। |
| Non-empty finance voucher, case-insensitive | ০ | ফাঁকা voucher বাদ। |
| Newsletter email, normalized | ০ | কেবল নির্বাচিত normalized key-তে। |
| Event title/date | ০ | কেবল exact normalized title+date। |
| Volunteer phone | ০ | কেবল নির্বাচিত phone normalization-এ। |
| Blog slug | ০ | কেবল slug key-তে। |
| Testimonial name/message | ০ | কেবল নির্বাচিত normalization-এ। |

কোনো individual donor name/phone বা record ফেরত/প্রকাশ করা হয়নি। “০ group” মানে ওই query condition-এ match নেই; typo, ভিন্ন phone format, transliteration, repeated legitimate event/request বা অন্য key-তে duplicate নেই—তার প্রমাণ নয়। Donor phone matches-কে নিশ্চিত duplicate বলা যাবে না। অনুমোদিত staff পৃথক secure review/backup/rollback plan নিয়ে যাচাই করবেন; স্বয়ংক্রিয় merge/delete বা phone uniqueness constraint দেবেন না।

### ৫.৩ Analytics ও deployment metadata

- Live `site_settings.id=1` check-এ `ga_id_present=false`; format result null ছিল। তাই ১২ ডিসেম্বরের snapshot-এ GA ID সেভ ছিল—এমন প্রমাণ নেই। এই branch-এ allowlisted GA4 ID ছাড়া script load হয় না এবং analytics consent না দিলে GA script যোগ হয় না; branch deploy/production browser test এখনও হয়নি.
- Vercel linked project `shantichakrabloodsocietysunamganj-gp5b`-এর latest production deployment metadata `READY`/`PROMOTED`। এটি deploy state; current Arena branch-এর commit চলছে, env values ঠিক, custom-domain request সফল, বা feature ঠিকভাবে কাজ করছে—এসব নিশ্চিত করে না। Secret/env value পড়া হয়নি।

## ৬. গোপনীয়তা, নিরাপত্তা ও অপারেশনাল ঝুঁকি

| অগ্রাধিকার | বিষয় | অবস্থা/প্রয়োজনীয় যাচাই |
|---|---|---|
| উচ্চ | Analytics consent ও script safety | এই branch-এ banner-এ “শুধু প্রয়োজনীয়”/“অ্যানালিটিক্স অনুমোদন” choice, privacy page থেকে preferences reopen, strict `G-` + 10 alphanumeric validation ও client-side consent-gated script loader যোগ হয়েছে; invalid ID server settings থেকে এলে loader reject করে। Withdrawal-এর পরে browser-side GA collection disable করা হয়; ইতিমধ্যে পাঠানো data ফিরিয়ে নেওয়া যায় না। Live GA ID absent ছিল; current production deploy/behavior অজানা। Production deploy-এর পর actual network/consent flow ও third-party cookie behavior browser-এ যাচাই করুন। |
| উচ্চ | Realtime health/drift | Live health probe unhealthy; publication membership setup intent-এর সঙ্গে আলাদা। Monitoring, owner, incident route ও polling fallback-এর SLA ঠিক করুন। |
| উচ্চ | Medical/emergency copy | Static fallback blog ও homepage copy-তে unverified availability/rapid-response claim সরানো হয়েছে; FAQ/eligibility/guide copy-তে caveat যোগ হয়েছে। Eligibility helper-এর ৯০/১২০ দিনের rule, guide-এর ৯০ দিনের estimate, dynamic database FAQ/blog ও translated blog strings এখনও clinical/editor review পায়নি; emergency contact verification বাকি। |
| উচ্চ | Donor-match handling | ৩ group/৭ row সম্ভাব্য match; privacy-safe, role-restricted manual review, record provenance, consent ও audit history যাচাই। |
| মাঝারি | Public abuse/rate limit | Upload/chat-এর কিছু in-memory rate control serverless instance-ভিত্তিক; global abuse throttling, shared rate limits, request-size, alert/logging যাচাই করুন। Contact logging/hashed IP-ও retention/privacy policy-র সঙ্গে মিলান। |
| মাঝারি | Newsletter consent/removal | Subscription RPC আছে; self-service unsubscribe/delivery operation নিশ্চিত নয়। |
| মাঝারি | Retention/deletion | Privacy policy-তে retention target আছে; scheduled cleanup, hard-delete, backup lifecycle ও data-subject request বাস্তবে কার্যকর কি না যাচাই। |
| মাঝারি | AI/vendor disclosure | Chat local browser storage-এ থাকে এবং configured AI provider-এ যেতে পারে; user-কে personal/medical details না দিতে বলা আছে। Provider retention/region, opt-out, prompt logging ও redaction যাচাই। |
| উচ্চ | Public request data/contact | Repository view public name/contact-name/note fields ফেরায়; UI name masking API access ঠেকায় না। `get_request_contact`-এ anon EXECUTE ও caller-supplied IP hash থাকায় source-level rate-limit bypass risk আছে। Live view/grants/function definition এই turn-এ পড়া হয়নি; server-only contact RPC, trusted rate-limit, minimum-field/consent design ও staging negative tests দরকার। কোনো production fix/deploy হয়নি। |

এগুলো security breach প্রমাণ নয়। এই audit-এ production RLS, privilege boundary, rate-limit bypass, provider delivery, backup/restore বা role impersonation test করা হয়নি।

## ৭. বিদ্যমান ডিজাইন ও আধুনিকায়নের দিকনির্দেশ

### ৭.১ বর্তমান ভিত্তি

Semantic color/theme token, shared UI components, dark mode, mobile navigation, local fonts, reduced-motion consideration, responsive classes এবং source-level accessibility/contrast tests আছে। তাই “পুরো design system নেই” বলা ঠিক হবে না। উন্নতির জায়গা হলো বাস্তব content hierarchy, urgency-first flow, bilingual consistency, trust markers, role-based task navigation এবং end-to-end device testing। এই audit-এ visual screenshot comparison বা actual browser/device review হয়নি।

### ৭.২ প্রস্তাবিত UX

- **হোমের প্রথম পর্দা:** তিনটি প্রধান কাজ—“রক্তের অনুরোধ”, “দাতা খুঁজুন”, “দাতা হোন”—স্পষ্ট; verified emergency contact ও data freshness-এর ছোট trust strip। অজানা count কখনো ০ নয়।
- **জরুরি journey:** নম্বর/সেবা যাচাইকৃত হলে “কল” CTA; request post, follow-up ও status tracking-কে পৃথক ধাপ হিসেবে দেখান। রোগীর সংবেদনশীল তথ্য কেন দরকার ও কে দেখতে পারে—ফর্মের আগেই বলুন।
- **Donor directory:** সম্মতি/প্রকাশ-তারিখ ও তথ্য যাচাইয়ের status থাকলে সেটি দেখান; ব্যক্তির live availability প্রমাণ না থাকলে “প্রস্তুত” বলবেন না। Direct phone disclosure-এর বদলে অনুমোদিত contact flow বজায় রাখুন।
- **Request list:** `/requests` ও `/blood-seekers`-এর পার্থক্য এক বাক্যে বোঝান; filter reset, result count, freshness, load-error, true-empty ও retry state একরকম রাখুন। Polling-কে “লাইভ realtime” বলে না দেখিয়ে refresh interval/last updated সত্যভাবে জানান।
- **Navigation:** Blood service, Donors, Organization/transparency, Volunteer/support, Account—৫টির বেশি নয় এমন user task group; admin/dashboard-এ role অনুযায়ী primary actions। Floating controls যেন জরুরি CTA ঢেকে না দেয়।
- **Bilingual content:** বাংলা ও ইংরেজি প্রতিটি route-এর label, empty/error state, policy, voice ও medical copy সমানভাবে review। stale translation test যোগ করুন।
- **Trust design:** success story, event, partner, emergency number, media mention—প্রতিটিতে source/consent/review date/owner। “Verified” badge কেবল বাস্তবে verification হলে।
- **Accessibility ও performance:** 320/360 px, 200% zoom, keyboard/focus, screen reader, contrast, reduced motion, low-end Android ও slow network-এ browser test। Visual polish-এর আগে readable typography ও predictable form flow।

## ৮. অগ্রাধিকারভিত্তিক আধুনিকায়ন roadmap

| ধাপ | করণীয় | সম্পন্নের মাপকাঠি |
|---|---|---|
| **P0 — বিশ্বাস ও জরুরি copy** | Branch-side static copy, FAQ fallback ও testimonial fallback fix করা হয়েছে; dynamic database blog/FAQ এবং `i18n-dict/blog.ts` review, eligibility/guide thresholds-এর qualified medical review, emergency contacts-এ ফোন করে verification, testimonial provenance/consent/approval ও DB filtering যাচাই বাকি। | Approved bilingual content sheet; clinician/editor approval; verified contact log; testimonial permission/filter proof. |
| **P1 — Production reliability/privacy** | Supabase Realtime health ও publication drift operator দিয়ে তদন্ত; polling fallback monitor; এই branch deploy-এর পরে analytics consent/network/withdrawal browser-এ পরীক্ষা; newsletter unsubscribe/delivery; data retention schedule; donor phone candidates secure staff review। | Incident/rollback record; consent choices tested in browser; unsubscribe verified; manual dedupe outcome with audit trail; no PII exposed in public browser. |
| **P1 — Browser E2E** | Donor registration, request post/follow-up, public donor/contact, login/reset, member/approver/cashier/admin/partner role flows; failure/timeout/empty state। | Desktop+mobile browser E2E; anonymous/role negative cases; DB test fixture cleanup; no PII in snapshots/logs। |
| **P2 — Information architecture/UI** | `/requests` বনাম `/blood-seekers`; `/sos`/`/match`/`/track` entry points; blood donation vs financial donation terms; home section length; role-based nav। | Task-based tests in Bangla/English; kept URLs/redirects; emergency action completion time improves without regressions। |
| **P2 — Release hygiene** | Docs-এর test count/order এক করা; `npm test`-এর build CSS dependency document/decouple; tracked empty `.tmp` file review; lint migration; skip visibility। | One repeatable CI command, explicit skipped test reason, fresh clone clean run, docs match scripts. |
| **P3 — Incremental polish** | Design token/component variants, responsive data tables, loading skeletons, trust/verified date components, SEO dynamic sitemap policy। | Visual regression baseline; accessibility checks; real-device Core Web Vitals before/after. |

সময়সীমা বা নতুন feature সংখ্যা আগে ঠিক না করে, প্রথমে জরুরি কাজ সফলতার হার, failed submit/retry, stale data, support contact error, mobile usability এবং consent withdrawal-এর baseline মাপুন। Health/personal data analytics-এ পাঠাবেন না।

## ৯. লোকাল validation ও quality checks

| Check | ফল | সীমা |
|---|---|---|
| `npm ci` | সফল; install-এ ৪৬৮ package। | `whatwg-encoding` ও `eslint` deprecation warning। |
| `npm run typecheck` | পাস। | Static types only। |
| `npm run lint` | পাস। | `next lint` deprecated; Next 16 migration plan দরকার। |
| `npm run check:suite` | `release suite: structure OK`। | SQL suite structure check; database-এ SQL চালানো নয়। |
| `git diff --check` | পাস। | Whitespace check; behavioral বা production validation নয়। |
| `npm run build` | পাস; Next.js 15.5.29; ৭৬/৭৬ static-generation step। | Build pass ≠ Supabase credential, RLS, environment, production runtime pass। |
| `npm test` | **271 passed, 1 skipped**; 41 test file pass, 1 skipped (৪২টি file)। | Skipped migration-history test shallow clone-এ historical base commit `f0dbae0` না থাকায় skip; pass হিসেবে গণ্য নয়। |
| `npm audit --omit=dev` | **0 production dependency vulnerabilities** (পরীক্ষার সময়)। | Registry snapshot-ভিত্তিক; পরবর্তীতে বদলাতে পারে। |
| `a11y-audit.mjs --selftest` | Script-এর self-test পাস; unnamed checkbox ধরেছে। | Script logic self-test, site audit নয়। |
| Rendered HTML accessibility scan | Local Next production server-এ ২৪টি route response পাওয়া পর্যন্ত scanned; ওই responses-এ unlabeled control ০। ৩টি sample view-তে h1=0 (দুটি ইচ্ছাকৃত nonexistent dynamic slug; certificate client/auth loading view)। এরপর server request hang করে ১৮০s timeout—পুরো route scan অসম্পೂರ್ಣ। | Regex/static HTML check; browser DOM, keyboard, screen reader, authenticated dashboard/admin, mobile/visual audit নয়। 0 finding claim across whole site করা যাবে না। |

### Documentation drift

`DEPLOYMENT.md` ও `docs/ci/README.md`-এর পুরোনো test count/ক্রম এখনও documentation drift হিসেবে review বাকি; এই branch-এর সর্বশেষ run-এ ২৭১ passed/১ skipped, ৪১ test file pass/১ skipped এবং `vercel-build` build-এর পরে Vitest চালায়। Test counts build-এ generated CSS-এর কারণে বদলাতে পারে; একই reproducible command চালিয়ে docs, package scripts ও release checklist এক করতে হবে। `scripts/check-release-suite.mjs.tmp` Git-এ tracked, শূন্য-byte file—উদ্দেশ্য review করে রাখুন বা সরানোর সিদ্ধান্ত নিন।

## ১০. সীমাবদ্ধতা ও যা এখনো করা হয়নি

- ৭০ route-এ inventory/source inspection হয়েছে; সব ৭০টি live page account/role-সহ browser-এ click করে পরীক্ষা করা হয়নি।
- Role-based production E2E, visual/responsive screenshot audit, screen reader, keyboard-only journey, production Core Web Vitals ও low-network test করা হয়নি। Local rendered-HTML accessibility scan timeout হওয়ায় partial; route-by-route pass ঘোষণা করা যাবে না।
- Supabase check aggregate/health/metadata-only; duplicate rows/individual identities, full RLS behavior, grants/function execution, SQL migration apply/rollback বা restore drill নয়। কোনো live data/schema update হয়নি।
- Vercel status metadata only; active deployment source commit, secrets/env validity, DNS/TLS/browser response ও feature behavior confirm নয়।
- Medical content, emergency numbers, testimonial authenticity/consent, organization roster spelling/identity, newsletter email delivery ও retention job স্বাধীনভাবে যাচাই করা হয়নি।
- Production dependency audit-এর ফল ওই সময়ের; ভবিষ্যতের vulnerability status guarantee করে না।

## ১১. পুরোনো audit-এর অবস্থা

`docs/WEBSITE-INVENTORY-AUDIT-2026-12-11.md` আগের দিনের ঐতিহাসিক snapshot। সেখানে ২৩৮ test count, আগের Realtime/production notes ও branch-side fix status আছে; সেগুলো এই ১২ ডিসেম্বর report-এর current result-এর বিকল্প নয়। বর্তমান status/priority হিসেবে এই নথি ব্যবহার করুন।
