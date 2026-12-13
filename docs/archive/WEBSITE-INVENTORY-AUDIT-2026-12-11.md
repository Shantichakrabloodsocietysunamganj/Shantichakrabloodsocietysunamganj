# সম্পূর্ণ ওয়েবসাইট ইনভেন্টরি, অডিট ও আধুনিকায়ন পরিকল্পনা

> **ঐতিহাসিক snapshot:** ১২ ডিসেম্বর ২০২৬-এর হালনাগাদ inventory, live read-only checks, validation ফল ও বর্তমান অগ্রাধিকারের জন্য [`WEBSITE-INVENTORY-AUDIT-2026-12-12.md`](./WEBSITE-INVENTORY-AUDIT-2026-12-12.md) দেখুন। এই নথিতে আগের দিনের ফল অপরিবর্তিত রাখা হয়েছে।

**তারিখ:** ১১ ডিসেম্বর ২০২৬  
**পরিধি:** এই ব্রাঞ্চের Next.js ফ্রন্টএন্ড, API রুট, Supabase SQL/নিরাপত্তা নথি এবং বিদ্যমান পরীক্ষা। এটি বাস্তবায়ন পরিকল্পনা; এই অডিটে অ্যাপ বা ডেটাবেস পরিবর্তন করা হয়নি।  
**পদ্ধতি:** রুট ও ফিচার ইনভেন্টরি, গুরুত্বপূর্ণ ব্যবহারপ্রবাহের কোড পর্যালোচনা, ডকুমেন্ট তুলনা, লোকাল build/lint/typecheck/test এবং পরবর্তী ধাপে production-এ সীমিত read-only aggregate/metadata পরীক্ষা (§১০)। নিচে **নিশ্চিত কোড-সমস্যা**, **ঝুঁকি বা যাচাই বাকি**, এবং **প্রস্তাব** আলাদা করা হয়েছে। তালিকাটি বিস্তৃত, কিন্তু এই পরীক্ষাগুলো দিয়ে সব সম্ভাব্য বাগ বা সব ডুপ্লিকেট প্রমাণ করা সম্ভব নয়।

## বাস্তবায়ন অগ্রগতি — পরবর্তী পরিবর্তন

অডিটটি ঐতিহাসিক পর্যবেক্ষণ; নিচের অগ্রগতি এই ব্রাঞ্চে পরে যোগ করা হয়েছে, production-এ স্থাপন হয়েছে এমন দাবি নয়।

- **P0-1:** দাতা নিবন্ধনের পাবলিক ফর্ম থেকে staff-only API-নির্ভর ছবি বিকল্প সরানো হয়েছে; staff upload endpoint-এর নিরাপত্তা বদলানো হয়নি।
- **P0-2 (আংশিক):** AI prompt ও offline উত্তর থেকে সরাসরি দাতাকে কল, স্বয়ংক্রিয় যোগ্যতা এবং অসংগত নির্দিষ্ট চিকিৎসা দাবিগুলো সংশোধন; চূড়ান্ত যোগ্যতা ও compatibility-র জন্য চিকিৎসক/রক্তব্যাংকের পরামর্শ। পুরো সাইটের চিকিৎসা-নীতি বিশেষজ্ঞ দিয়ে যাচাই এখনো বাকি।
- **P1-1:** safe-view polling-এ পূর্বে দেখা ID ও সময়ের ভিত্তিতে নতুন ফল শনাক্ত করার ব্যবস্থা; filter বদলালে নতুন baseline। এটি realtime নয়, ডিভাইসের ঘড়ি/ব্রাউজারে বাস্তব যাচাই বাকি।
- **P1-2:** হোম পরিসংখ্যানে error ও শূন্য পৃথক, ফিড ব্যর্থ হলে তথ্য অনুপস্থিতির বার্তা; server তালিকার পরিবর্তে পুরোনো sessionStorage অনুরোধ দেখানো বন্ধ।
- **P1-4:** সনদের data query ব্যর্থ হলে ভুল ০ বা ‘নিবন্ধন করুন’ না দেখিয়ে retry দেখানো হয়।
- **P1-3:** chatbot আর third-party TTS URL-এ লেখার অংশ পাঠায় না; ব্রাউজার local বলে শনাক্ত করা একই ভাষার voice ব্যবহার করে, অনুপস্থিত থাকলে পাঠ্য পড়ার নির্দেশ দেয়। Voice input-এর জন্য same-origin microphone policy, পরিষ্কার disclosure ও error handling আছে; browser/provider আচরণ বাস্তবে যাচাই বাকি।
- **জরুরি ডিরেক্টরি:** প্রতিষ্ঠানের তথ্য ফোনে নিশ্চিত করতে সতর্কবার্তা, এবং দ্রুত সাড়া/ঘণ্টা/ভাড়ার অযাচাইকৃত সাধারণ দাবিগুলো নরম করা হয়েছে। ওসমানী হাসপাতালের নিজস্ব সাইটে প্রকাশিত জরুরি নম্বর `02996631213` ব্যবহার করা হয়েছে; পুরোনো দুটি নম্বর বাদ। সুনামগঞ্জের `0871-62250` সরকারি তালিকায় **হাসপাতাল সমাজসেবা** নম্বর; জরুরি বিভাগের নিশ্চিত নম্বর হিসেবে দাবি করা হয়নি। উৎস: [ওসমানী হাসপাতালের যোগাযোগ পৃষ্ঠা](https://www.somch.gov.bd/hospital/index/bn/) এবং [জেলা সমাজসেবার হাসপাতাল তালিকা](https://dss.sunamganj.gov.bd/pages/static-pages/696cb426c4774958d7ba38f9)। সূত্র পড়া মানে নম্বরে কল করে কার্যক্ষমতা বা বর্তমান পরিষেবা যাচাই নয়।
- **বাকি:** অন্য জরুরি নম্বরে প্রতিষ্ঠানের সঙ্গে সরাসরি যোগাযোগ করে যাচাই, ডেটার সম্ভাব্য ডুপ্লিকেট অনুমোদিত ব্যক্তির হাতে পর্যালোচনা, চিকিৎসক কর্তৃক পূর্ণ চিকিৎসা-নীতি অনুমোদন, role-based browser E2E এবং বড় UI modernization।

## ১. নির্বাহী সারাংশ

সাইটে রক্তের অনুরোধ, দাতা নিবন্ধন, পরিচয় ও সম্মতি, স্বচ্ছতা, সদস্য-চাঁদা ও প্রশাসনের একটি বিস্তৃত ভিত্তি আছে। তবে এখন সবচেয়ে দরকার নতুন সাজসজ্জা বা নতুন AI ফিচার নয়: **জরুরি তথ্যের নির্ভরযোগ্যতা, সঠিক স্বাস্থ্যসংক্রান্ত বক্তব্য, রক্তদাতার নিরাপদ নিবন্ধন এবং মোবাইল-ব্যবহারযোগ্যতা।**

সবচেয়ে জরুরি প্রমাণিত সমস্যা:
1. ছবি দিয়ে সাধারণ দাতার নিবন্ধন ব্যর্থ হয়: পাবলিক ফর্ম staff-only upload API ব্যবহার করে।
2. AI সহকারীর পুরোনো তথ্য দাতাকে সরাসরি কল করা যায় বলে এবং রক্তদানের ওজন/ব্যবধান বিষয়ে সাইটের যোগ্যতা যাচাইয়ের সঙ্গে সাংঘর্ষিক পরামর্শ দেয়।
3. লাইভ তালিকা ৪৫ সেকেন্ডে পোল করে; কিন্তু সেই তালিকার নতুন আইটেম highlight/count করার কোড কার্যত সংযুক্ত নয়। পৃথক global alert আছে, যা safe view ৩০ সেকেন্ডে পোল করে; সেটি তালিকার highlight-এর বিকল্প নয়।
4. হোমপেজে কিছু ডেটা-উৎস ব্যর্থ হলে প্রকৃত অবস্থা অজানা হলেও ০ দেখাতে পারে; এ ছাড়া সদ্য-পোস্ট করা cached অনুরোধ দিয়ে ফিডের error আড়াল হতে পারে।
5. ভয়েস ইনপুটের কোড আছে, কিন্তু security header মাইক্রোফোন বন্ধ করে। বাংলা TTS চালালে পড়া লেখার অংশ তৃতীয় পক্ষের কাছে যায়; এতে সংবেদনশীল তথ্যের ঝুঁকি আছে।

## ২. বিদ্যমান সব পেজ ও প্রধান ফিচারের ইনভেন্টরি

গণনা: `frontend/src/app`-এ **৭০টি `page.tsx`**: ৩৯টি পাবলিক/অ্যাকাউন্ট/বিশেষ রুট, ১১টি ড্যাশবোর্ড, ২০টি অ্যাডমিন। Dynamic route একটি রুট-প্যাটার্ন, প্রতিটি ডেটা আইটেম আলাদা পেজ হিসেবে গণনা নয়। API, manifest, metadata route এই ৭০-এর বাইরে। উপস্থিতি মানেই লাইভে কাজের নিশ্চয়তা নয়।

### ২.১ রক্তসেবা ও তথ্য

| রুট | উদ্দেশ্য |
|---|---|
| `/` | হোম, হিরো, জরুরি CTA, পরিসংখ্যান, দাতা, অনুরোধ, সেবা, FAQ ও অন্যান্য হাইলাইট |
| `/donors`, `/donor/[id]` | দাতা তালিকা/ফিল্টার ও নির্দিষ্ট দাতার পাবলিক পেজ |
| `/become-donor` | দাতা নিবন্ধন, ছবি ও দৃশ্যমানতার পছন্দ |
| `/request-blood` | বহু-ধাপে রক্তের অনুরোধ, follow-up সুবিধা |
| `/requests`, `/blood-seekers`, `/requests/[id]` | অনুরোধের তালিকা/লাইভ ভিউ এবং নির্দিষ্ট অনুরোধ |
| `/track`, `/sos`, `/match` | অনুরোধ খোঁজা, শেয়ার বার্তা, সেবা বাছাই উইজার্ড |
| `/emergency` | জরুরি হটলাইন, হাসপাতাল ও অ্যাম্বুলেন্স-সংক্রান্ত তথ্য |
| `/compatibility`, `/eligibility`, `/guide` | রক্তের সামঞ্জস্য, দান-যোগ্যতা ও দানের গাইড |
| `/services`, `/certificate`, `/volunteer` | সেবা-সূচি, প্রিন্টযোগ্য সম্মাননা, স্বেচ্ছাসেবক ফর্ম |

### ২.২ সংগঠন, বিষয়বস্তু ও স্বচ্ছতা

| রুট | উদ্দেশ্য |
|---|---|
| `/about`, `/impact` | পরিচয়, কার্যক্রম ও প্রভাব |
| `/events`, `/gallery`, `/media` | কর্মসূচি, ছবির গ্যালারি, মিডিয়া কভারেজ |
| `/blog`, `/blog/[slug]`, `/faq` | লেখা, বিস্তারিত লেখা ও সাধারণ প্রশ্ন |
| `/organizations`, `/organizations/[slug]` | সহযোগী সংগঠনের তালিকা ও বিস্তারিত |
| `/donate`, `/transparency` | আর্থিক সহায়তার পদ্ধতি ও প্রকাশযোগ্য হিসাব |
| `/contact`, `/privacy`, `/terms` | যোগাযোগ, গোপনীয়তা ও শর্তাবলি |

### ২.৩ অ্যাকাউন্ট ও সদস্য

`/login`, `/register`, `/forgot-password`, `/reset-password`, `/invite/[token]`, `/notifications` — প্রবেশ, নিবন্ধন, পাসওয়ার্ড পুনরুদ্ধার, আমন্ত্রণ গ্রহণ ও বিজ্ঞপ্তি। Auth callback: `/auth/callback`।

ড্যাশবোর্ডের ১১টি রুট: `/dashboard`, `/dashboard/approvals`, `/dashboard/donors`, `/dashboard/donors/consent`, `/dashboard/dues`, `/dashboard/dues/receipts`, `/dashboard/dues/receipts/[id]`, `/dashboard/finance`, `/dashboard/invitations`, `/dashboard/members`, `/dashboard/settings`। এখানে রোল অনুযায়ী প্রোফাইল, দাতা/সম্মতি, আমন্ত্রণ/অনুমোদন, চাঁদা/রসিদ, ফাইন্যান্স, সদস্য ও সেটিংসের ব্যবস্থা আছে। প্রতিটি role-এর প্রকৃত অ্যাক্সেস আলাদাভাবে পরীক্ষা জরুরি।

### ২.৪ প্রশাসন: ২০টি রুট

`/admin` overview-সহ: `/admin/activity`, `/admin/blog`, `/admin/broadcast`, `/admin/committee`, `/admin/donation-methods`, `/admin/donations`, `/admin/events`, `/admin/faq`, `/admin/import`, `/admin/media`, `/admin/media-coverage`, `/admin/partners`, `/admin/reports`, `/admin/seo`, `/admin/settings`, `/admin/testimonials`, `/admin/trash`, `/admin/users`, `/admin/volunteers`। এর মধ্যে ডোনেশন রেকর্ড, যোগাযোগ inbox ও অনুরোধ পরিচালনার অংশ overview/উপাদানেও আছে। **রক্তদান রেকর্ড (`admin/donations`) এবং অর্থের অনুদান (`donate`/finance) এক জিনিস নয়**—নাম ও নেভিগেশনে পরিষ্কার করা দরকার।

### ২.৫ শেয়ার করা উপাদান ও অবকাঠামো

- ন্যাভবার, ফুটার, মোবাইল bottom navigation, বাংলা/ইংরেজি ও থিম নির্বাচন; কমান্ড প্যালেট, toast, cookie banner, AI সহকারী ও voice controls।
- অনুরোধ তালিকা ও follow-up, রক্তের ব্যাজ, সার্চ/ফিল্টার, শেয়ার বাটন, loading/error state, UI components, লোকাল ফন্ট।
- API: `/api/chat`, `/api/upload`, `/api/donors/[id]/contact`, `/api/requests/[id]/contact`; নিরাপদ ডেটা ভিউ/RPC-এর মাধ্যমে ফ্রন্টএন্ড Supabase-এ যায়।
- SEO metadata, sitemap, robots, Open Graph image, manifest ও icons আছে। **Manifest থাকাই পূর্ণ offline PWA নয়**: service worker ফাইল পাওয়া যায়নি।
- SQL-এ RLS, public projection, contact audit, role/capability, finance/dues, consent, invitation ও partner boundary-এর migration ও SQL test আছে। লাইভ প্রকল্পে সীমিত privilege ও function-definition চিহ্ন যাচাই করা হয়েছে (§১০), কিন্তু সম্পূর্ণ আচরণ স্বাধীনভাবে পরীক্ষা করা হয়নি।

## ৩. নিশ্চিত সমস্যা — আগে সমাধান

### P0-1: ছবি বেছে নিলে সাধারণ দাতা নিবন্ধন আটকে যায়

- **প্রমাণ:** `frontend/src/app/become-donor/DonorFormFields.tsx:129` ছবিকে optional দেখায়। `BecomeDonorClient.tsx:122-133` ছবি থাকলে নিবন্ধনের আগেই `/api/upload`-এ পাঠায়; `frontend/src/app/api/upload/route.ts:55-59` শুধু লগইন করা staff-কে অনুমতি দেয়। ফলে anonymous বা সাধারণ সদস্যের ছবি থাকলে 401, তারপর পুরো নিবন্ধন বন্ধ। ছবি ছাড়া নিবন্ধনের বাস্তব DB ফল এই অডিটে যাচাই হয়নি।
- **সমাধান:** আপাতত পাবলিক ফর্ম থেকে ছবি অপশন সরিয়ে/স্পষ্টভাবে বন্ধ করে নিবন্ধন নিশ্চিত করা; অথবা পৃথক, সীমিত, অপব্যবহার-প্রতিরোধী নিরাপদ আপলোড ডিজাইন করা। Staff endpoint সবার জন্য খুলবেন না। ছবি আসলে প্রয়োজন কি না এবং consent/retention নির্ধারণ করুন।
- **গ্রহণযোগ্যতা:** anon/member ছবিবিহীন সফলভাবে নিবন্ধন; ছবি দিলে স্পষ্ট ও বাস্তবসম্মত অভিজ্ঞতা; staff upload ও security negative tests অপরিবর্তিত।

### P0-2: AI সহকারীর ভুল ও পরস্পরবিরোধী রক্তদান নির্দেশনা

- **প্রমাণ:** `frontend/src/app/api/chat/chat-core.ts`-এর system prompt ও `frontend/src/components/ai/knowledge.ts:116-132` সরাসরি দাতার ফোন/WhatsApp, ব্যক্তি-প্রস্তুততা ও অবিলম্বে পাবলিক দৃশ্যমানতার দাবি করে; consent-scoped public directory/contact restriction-এর নথির সঙ্গে তা মেলে না। একই prompt ৪৫ কেজি ও সবার ৯০ দিন বলে; `frontend/src/components/EligibilityChecker.tsx:142-160,190` ৫০ কেজি এবং নারী ১২০/অন্যান্য ৯০ দিনের নিয়ম ব্যবহার করে। কোন চিকিৎসা-নিয়ম সঠিক তা এ অডিটে নির্ধারণ করা হয়নি।
- **ঝুঁকি:** জরুরি অবস্থায় ভুল পথে পরিচালনা, ব্যক্তিগত যোগাযোগ নিয়ে ভুল প্রত্যাশা ও অসামঞ্জস্যপূর্ণ স্বাস্থ্যতথ্য।
- **সমাধান:** প্রশিক্ষিত চিকিৎসক/স্থানীয় রক্তব্যাংকের অনুমোদিত, উৎস ও সংশোধনের তারিখসহ একটি কেন্দ্রীয় চিকিৎসা-নীতি; AI এবং offline knowledge base-এ একই নীতি। পরিষ্কার করুন এটি চিকিৎসকের বিকল্প নয়; সামঞ্জস্য চূড়ান্তভাবে রক্তব্যাংকের পরীক্ষা ও চিকিৎসক নির্ধারণ করবেন। প্রমাণিত নয় এমন ২৪/৭, তাৎক্ষণিক ফল, সকল জেলায় সেবা ইত্যাদি দাবিও যাচাই করুন।
- **গ্রহণযোগ্যতা:** বাংলা/ইংরেজিতে common প্রশ্নের AI, fallback, eligibility, guide, FAQ একই অনুমোদিত উত্তর ও privacy flow দেয়; জরুরি ও অনিশ্চিত পরিস্থিতির পরীক্ষাও পাস।

### P1-1: তালিকার নতুন অনুরোধ highlight/count সংযুক্ত নয়

- **প্রমাণ:** `frontend/src/lib/useLiveRequests.ts:91-100,116-130,141-197,218-227`-এ ৪৫ সেকেন্ডে safe-view polling আছে। `markFresh` সংজ্ঞায়িত কিন্তু ডাকা হয় না; `live` শুরুতে false এবং সেট হয় না; `newCount` শুধু ০ করা হয়। `BloodSeekersClient.tsx:50,389` fresh/live ব্যবহার করে। Hook-এর শুরুর realtime মন্তব্য বর্তমান বাস্তবতার সঙ্গে মেলে না। **সংশোধন:** আলাদা `components/LiveRequestAlert.tsx` global popup-এর জন্য ৩০ সেকেন্ডে safe view পোল করে এবং `DeferredGlobalTools.tsx` থেকে লোড হয়; তাই সাইটে কোনো alert নেই বলা সঠিক নয়। ওই alert-এর ব্রাউজার-আচরণ এই অডিটে পরীক্ষা করা হয়নি।
- **সমাধান:** privacy-safe polling-এর আগের ও নতুন ID তুলনা করে fresh/count ঠিক করুন, অথবা ফিচার সরিয়ে দাবি বদলান। প্রকৃত polling বিলম্ব ও শেষ সফল refresh দেখান; raw table Realtime চালু করবেন না। প্রথম load, filter change, tab ফিরে আসা ও network failure-এর automated test যোগ করুন।

### P1-2: ব্যর্থতাকে শূন্য বা সম্পূর্ণ তালিকা মনে হওয়ার ঝুঁকি

- **প্রমাণ:** `frontend/src/app/page.tsx:100-118,120-130`-এ request count ব্যর্থ হলে `0`, impact ব্যর্থ হলে `0`; `ok` কেবল দুটি query দেখে, প্রতিটি পরিসংখ্যানের অবস্থা আলাদা নয়। `useLiveRequests.ts:173-177`-এ সাম্প্রতিক স্থানীয় অনুরোধ থাকলে remote list ব্যর্থতার error লুকানো হয়।
- **প্রভাব:** প্রকৃত সংখ্যা অজানা থাকলেও ০; বা মাত্র নিজের cached অনুরোধকে পুরো তালিকা মনে হতে পারে।
- **সমাধান:** প্রতিটি উৎসের success/error আলাদা রাখুন; অজানা সংখ্যা `—`, সঙ্গে পুনরায় চেষ্টা/সর্বশেষ হালনাগাদ। cached অনুরোধ দেখালেও স্পষ্ট করুন যে বাকি তালিকা লোড হয়নি। প্রকৃত ০ ও ব্যর্থতা আলাদা পরীক্ষা করুন।

### P1-3: মাইক্রোফোন নিষিদ্ধ; ভয়েসে তৃতীয় পক্ষের ডেটা প্রবাহ

- **প্রমাণ:** `frontend/next.config.mjs`-এ `Permissions-Policy: ... microphone=()`; `frontend/src/components/AIAssistant.tsx:261-287` speech recognition চালায়। সমর্থিত ব্রাউজারেও নীতি মাইক্রোফোন ব্যবহারে বাধা দিতে পারে; ব্রাউজারভিত্তিক পরীক্ষা বাকি। `AIAssistant.tsx:311-321`-এ বাংলা speech চালালে পড়া টেক্সট URL query-তে Google Translate-এ পাঠানো হয়। চ্যাট উত্তর ব্যক্তিগত/স্বাস্থ্যতথ্য ধারণ করতে পারে।
- **সমাধান:** voice সত্যিই দরকার হলে same-origin policy ও browser permission/error UX পরীক্ষা; না হলে নিয়ন্ত্রণটি বাদ দিন। TTS-এর আগে স্পষ্ট privacy disclosure ও সচেতন পছন্দ; সম্ভব হলে on-device speech, sensitive data minimization, নির্ভরযোগ্য fallback। Google/provider-এর বর্তমান সেবা/শর্ত যাচাই করুন।

### P1-4: সার্টিফিকেটে ডেটা-পড়ার ত্রুটি ও বাস্তব শূন্য একরকম

- **প্রমাণ:** `frontend/src/app/certificate/page.tsx` donor query এবং donations query-এর `error` পড়ে না; ফলে query ব্যর্থ হলে ‘দাতা নিবন্ধন করুন’ বা ০ দান/ইউনিট দেখাতে পারে। একই পেজ বর্তমান তারিখে browser-printable সনদ বানায়; এটি নিজে সনদের সত্যতা যাচাইয়ের ব্যবস্থা প্রমাণ করে না।
- **সমাধান:** permission/network error আলাদা দেখান, retry দিন; verified donation count সংজ্ঞায়িত করুন। আনুষ্ঠানিক প্রমাণ হিসেবে ব্যবহারের আগে পৃথক নিরপেক্ষ verification ID, জালিয়াতি প্রতিরোধ ও নীতিগত অনুমোদন বিবেচনা করুন।

### P1-5: ডেভেলপার পরীক্ষার একটি অঘোষিত পূর্বশর্ত

- **প্রমাণ:** fresh `npm ci`-এর পর `npm test`-এ `touch-targets.test.ts` generated `.next/static/css` না থাকায় ব্যর্থ; build-এর পরে পাস। `package.json`-এর `test` আগে build করে না, তবে `vercel-build` ক্রম সঠিকভাবে build-এর পরে test করে।
- **সমাধান:** README/CI-তে ক্রম স্পষ্ট করুন, অথবা সহজ পৃথক `test:unit`/`test:after-build` এবং single release command দিন। generated CSS নির্ভর পরীক্ষা যেন silently skip না হয়।

## ৪. পুনরাবৃত্তি, সম্ভাব্য অপ্রয়োজনীয়তা ও সামঞ্জস্য

| ক্ষেত্র | কী পাওয়া গেছে | সুপারিশ |
|---|---|---|
| অনুরোধ তালিকা | `/requests` ও `/blood-seekers` একই safe request source-নির্ভর, আলাদা client ও route; দুটিতে shared `RequestsTabs` আছে। উদ্দেশ্য অনেকটা এক হলেও ভিউ কিছুটা আলাদা। | ব্যবহারকারীর গবেষণায় সিদ্ধান্ত: একটি প্রধান তালিকা ও প্রয়োজনে filter/view switch। পুরোনো URL redirect/canonical রেখে লিংক ভাঙবেন না; দুই রুট একসঙ্গে মুছে ফেলবেন না। |
| হোম বনাম বিস্তারিত | হোমে CTA/FAQ/সেবা/দাতা/অনুরোধ, আবার পূর্ণ পেজে একই বিষয়। | পরিচিতির ছোট preview ও স্পষ্ট বিস্তারিত লিংক গ্রহণযোগ্য; আসল তথ্য এক উৎস থেকে আসতে হবে। শুধু একাধিক স্থানে দেখা মানেই ক্ষতিকর duplicate নয়। |
| AI জ্ঞান | `chat-core.ts` ও `components/ai/knowledge.ts`, eligibility/guide-এ নিয়ম একাধিক জায়গায়, এবং তথ্য বাস্তবেই অসামঞ্জস্যপূর্ণ। | অনুমোদিত কেন্দ্রীয় fact sheet এবং automated consistency tests। মেডিক্যাল কনটেন্ট আলাদা বিশেষজ্ঞ review। |
| আবেদন/অ্যাকাউন্ট | `/become-donor`, `/register`, `/volunteer` আলাদা কাজ; নতুন ব্যবহারকারীর কাছে তিনটি নিবন্ধন বিভ্রান্তিকর হতে পারে। | প্রতিটির উদ্দেশ্য, login আবশ্যক কি না, পাবলিক দৃশ্যমানতা ও পরবর্তী ধাপ স্পষ্ট করুন; তথ্য না হারিয়ে ধাপে ধাপে guided onboarding। |
| অর্থ বনাম রক্তদান | `admin/donations` ও `/donate`, `/dashboard/finance`-এ donation শব্দ ব্যবহারে অর্থ বিভ্রান্তি। | “রক্তদান রেকর্ড” বনাম “আর্থিক সহযোগিতা/হিসাব” নাম স্থির করুন। এগুলো আলাদা তথ্য, একত্রে মুছবেন না। |
| ডকুমেন্ট | `docs/AUDIT-2026-12-07.md`-এ পুরোনো সমস্যা যেমন transparency page, shared admin shell, invite UI না থাকা—বর্তমান কোডে উপস্থিত। README-তে voice/alert/ছবি নিয়ে অসামঞ্জস্য আছে। `MASTER-PLAN.md`-এ বিভিন্ন তারিখের অবস্থা পাশাপাশি আছে। | পুরোনো অডিট ঐতিহাসিক রাখুন, উপরে নতুন রিপোর্ট লিংক ও status/date দিন; একটিমাত্র current-status checklist রাখুন। |
| ডেটার পুনরাবৃত্তি | পরবর্তী read-only aggregate পরীক্ষায় একই normalized phone-এ দাতার ৩টি সম্ভাব্য গ্রুপে ৭টি রেকর্ড; একই phone ও নামের ২ গ্রুপে ৪টি রেকর্ড। অন্যান্য নির্দিষ্ট পরীক্ষায় ০ গ্রুপ (§১০)। কোনো ব্যক্তিগত বিবরণ ফেরানো হয়নি। | এগুলো নিশ্চিত duplicate নয়; একই ফোন শেয়ার বা বাস্তব পৃথক রেকর্ড হতে পারে। অনুমোদিত ব্যক্তি গোপনীয়ভাবে যাচাই করবেন; স্বয়ংক্রিয় merge/delete নয়। |

## ৫. আরও যাচাই ও ঘাটতি

1. **জরুরি নম্বর ও নির্দেশনা:** `frontend/src/data/emergency.ts`-এ হার্ডকোডেড নম্বর ও ২৪ ঘণ্টা/অ্যাম্বুলেন্স/ব্লাডব্যাংক সংক্রান্ত দাবি আছে, নিজস্ব মন্তব্যেও পর্যায়ক্রমে যাচাই করতে বলা হয়েছে। এই অডিটে নম্বরের সত্যতা যাচাই করা হয়নি। প্রতিষ্ঠানের মাধ্যমে ফোন করে যাচাই, source, last verified, owner, নির্দিষ্ট review date এবং ভুল নম্বর জানানোর উপায় দিন; নিশ্চয়তা ছাড়া “সবচেয়ে দ্রুত” ধরনের দাবি মুছুন।
2. **নিউজলেটার:** `Newsletter.tsx` subscribe RPC ডাকে; `supabase/schema.sql:801-837` subscriber সংরক্ষণের ব্যবস্থা দেখায়। এই রিভিউতে পাঠানোর pipeline ও user-facing unsubscribe flow পাওয়া যায়নি—বাইরের সেবায় আছে কি না যাচাই বাকি। পাঠানো না হলে inbox-এ খবর পাওয়ার প্রতিশ্রুতি সীমিত করুন; consent, unsubscribe ও delivery process যুক্ত করুন।
3. **অনুরোধ follow-up:** ব্রাউজার-ভিত্তিক ownership ব্যবহার করলে অন্য ডিভাইস/স্টোরেজ মুছে গেলে follow-up হারানোর আশঙ্কা। `supabase/requester-followup.sql`, `RequestBloodClient.tsx`, `RequesterFollowUp.tsx`-এর পুরো আচরণ বাস্তব ব্রাউজারে যাচাই; পুনরুদ্ধারের পথ যোগ করার আগে পরিচয় যাচাই ও গোপনীয়তা নকশা করুন।
4. **নিরাপত্তা ও অপব্যবহার:** `api/upload/route.ts`-এর in-memory rate limit instance-ভিত্তিক; serverless-এ বৈশ্বিক limit নয়। `api/chat/chat-core.ts`-এর অনুরূপ memory-based control ও public write endpoints-এর abuse protection যাচাই করুন। shared rate limiting, request-size সীমা, monitoring, alerts ও privacy-safe logging বিবেচনা করুন। Upload-এ magic-byte check ও staff gate আছে—সেগুলো ধরে রাখুন।
5. **AI privacy:** provider কনফিগার থাকলে chat history বাহ্যিক provider-এ যেতে পারে; নীতি/consent, data retention, সংবেদনশীল তথ্য না দিতে বলা, medical escalation ও provider fallback পরীক্ষা করুন। API key না থাকলে client-side fallback আছে—লাইভ কনফিগারেশন যাচাই করা হয়নি।
6. **সার্চ/ফিড স্কেল:** `useLiveRequests` ডিফল্টে ৬০টি ফল সীমাবদ্ধ করে; জরুরি ফল বাদ পড়ছে কি না, প্রয়োজনীয় date/status অনুযায়ী সঠিক ordering, pagination ও stale request expiry নীতির বাস্তব পরীক্ষা দরকার। আগে লোড করা তালিকায় হঠাৎ ৬০-এর সীমা আসার UX স্পষ্ট করুন।
7. **SEO:** `frontend/src/app/sitemap.ts` static route ও static blog থেকে sitemap বানায়, প্রতিবার static pages-এর `lastModified` বর্তমান তারিখ সেট করে; ডেটাবেস blog ও organization detail এতে অন্তর্ভুক্ত কি না যাচাই ও সঠিক উৎস-সময় ব্যবহার দরকার। robots block নিরাপত্তার বিকল্প নয়।
8. **পারফরম্যান্স:** local build-এ home first-load JS 272 kB এবং request-blood 266 kB রিপোর্ট করেছে; এগুলো build estimate, বাস্তব মোবাইল/নেটওয়ার্ক latency বা Core Web Vitals নয়। বাজেট, বাস্তব ডিভাইসের LCP/INP/CLS, ছবি ও unused JS পরিমাপের পরে সিদ্ধান্ত নিন।
9. **অ্যাক্সেসিবিলিটি/ভিজ্যুয়াল:** automated label, focus, contrast ও touch checks আছে, তবুও screen reader, keyboard, 320/360px, zoom 200%, বাংলা, dark mode এবং overlapping floating controls বাস্তবে পরীক্ষা হয়নি। শারীরিক জরুরি অবস্থায় প্রাথমিক action আড়াল হবে না।
10. **ডেপ্লয়মেন্ট ও ডেটাবেস:** `supabase/MIGRATIONS.md`, `docs/RELEASE-CHECKLIST.md` পূর্ববর্তী live checks ও সীমাবদ্ধতা নথিবদ্ধ করেছে। এগুলো ঐতিহাসিক রিপোর্ট; আজ পুনরায় চালানো হয়নি। বিচ্ছিন্ন staging-এ প্রতিটি role/org ও UI action পরীক্ষা, current migration inventory, GRANT/RLS audit, backup এবং **আলাদা পরিবেশে প্রকৃত restore drill** জরুরি। SQL transaction-এর rollback drill পূর্ণ production restore-এর সমতুল্য নয়। Production-এ `schema.sql` পুনরায় চালাবেন না।
11. **ব্রাউজার fallback কনফিগারেশন:** `src/lib/supabase/{client,server,middleware}.ts`-এ missing env-এ placeholder URL/key fallback আছে। Build সফল হলেও সংযোগ সঠিক প্রমাণ হয় না। Production readiness check-এ ভুল বা অনুপস্থিত config স্পষ্টভাবে ধরুন; secret কখনো log বা client-এ দেবেন না।
12. **সার্চ ইঞ্জিন/প্রাইভেসি:** পাবলিক অনুরোধে patient name, hospital ও message-এর উদ্দেশ্য, retention, স্বেচ্ছা সম্মতি ও sensitive data minimization পর্যালোচনা করুন; লগ ও analytics-এ ব্যক্তিগত তথ্য এড়ান।

## ৬. আধুনিক, পেশাদার UI/UX পরিকল্পনা

**ডিজাইনের নীতি:** দ্রুত, বিশ্বাসযোগ্য, পরিষ্কার ও সহজ বাংলা; অ্যানিমেশনের চেয়ে জরুরি কাজ ও accessibility অগ্রাধিকার।

- **হোম:** প্রথম স্ক্রিনে “রক্তের প্রয়োজন”, “দাতা খুঁজুন”, “রক্তদাতা হোন”; যাচাইকৃত জরুরি যোগাযোগ ও data freshness। সীমিত গুরুত্বপূর্ণ পরিসংখ্যান, ছোট recent requests, বিশ্বাস/গোপনীয়তা, এরপর বিষয়ভিত্তিক বিস্তারিত লিংক। লম্বা/পুনরাবৃত্ত সেকশন ব্যবহারকারী পরীক্ষা করে সংক্ষিপ্ত করুন।
- **নেভিগেশন:** ৪–৫টি কাজভিত্তিক প্রধান গ্রুপ—রক্তসেবা, দাতা, সংগঠন/স্বচ্ছতা, সাহায্য, অ্যাকাউন্ট। মোবাইলে অল্প সংখ্যক স্পষ্ট action; keyboard shortcut একটি বিকল্প, একমাত্র পথ নয়। একাধিক floating control যেন জরুরি বাটন না ঢাকে।
- **অনুরোধের যাত্রা:** ধাপে ধাপে ফর্ম, প্রয়োজনীয় ঘর কমানো, progress/back, ইনপুট যাচাই ও submit-এর পর reference/share/follow-up ব্যাখ্যা। Draft রাখতে চাইলে গোপনীয় তথ্য localStorage-এ না রেখে explicit consent/expiry সহ নিরাপদ নকশা।
- **দাতা ও অনুরোধ তালিকা:** গ্রুপ/এলাকা ফিল্টার, বাস্তব result count, স্পষ্ট empty/error/loading, শেষ আপডেট ও নিরাপদ যোগাযোগের সীমা। কেবল “প্রস্তুত” প্রমাণিত হলে সে দাবি; বাস্তব ব্যক্তিগত availability প্রকাশের consent policy মানুন।
- **ড্যাশবোর্ড:** সদস্য/সমন্বয়কারী/ক্যাশিয়ার/সহযোগী সংগঠন অনুযায়ী প্রধান কাজগুলো সামনে; বাকি মেনু বিভাগভিত্তিক। UI লুকানো নিরাপত্তা নয়—RLS/RPC চূড়ান্ত। অর্থের এন্ট্রি ও ধ্বংসাত্মক কাজে নিশ্চিতকরণ/অডিট।
- **ডিজাইন সিস্টেম:** বিদ্যমান semantic tokens ও `components/ui`-কে ভিত্তি করে রং, টাইপ, spacing, button, form, status, table, dialog-এর রাষ্ট্রীয়/প্রতিক্রিয়াশীল variant; বাংলা/ইংরেজি, light/dark ও reduced-motion বাস্তবে যাচাই। Emoji বাদ দেওয়া বাধ্যতামূলক নয়, কিন্তু আইকন একা যেন অর্থ না বহন করে।
- **দুর্বল নেটওয়ার্ক:** দ্রুত প্রথম স্ক্রিন, স্পষ্ট offline/error, retry ও last-success time; গুরুত্বপূর্ণ ডেটা পুরোনো থাকলে বর্তমান বলে দেখানো নয়। Offline PWA ভবিষ্যৎ বিকল্প, জরুরি অনুরোধ জমা হয়েছে বলে মিথ্যা ধারণা সৃষ্টি করা যাবে না।

## ৭. অগ্রাধিকারভিত্তিক বাস্তবায়ন পরিকল্পনা

সময় প্রকল্পের জনবল, ডেটাবেস প্রবেশাধিকার, চিকিৎসক ও সংগঠনের সিদ্ধান্তের ওপর নির্ভরশীল; নিচের ধাপগুলো ক্রম, নিশ্চয়তা বা নির্দিষ্ট ডেডলাইন নয়।

| ধাপ | কাজ | সমাপ্তির শর্ত |
|---|---|---|
| ০. জরুরি স্থিতিশীলতা | P0-1 নিবন্ধন-ছবি; P0-2 AI fact correction/প্রয়োজনে সীমিত করা; P1-2 সঠিক error state; জরুরি নম্বর যাচাইয়ের প্রক্রিয়া | anon/member flow test; নিরাপদ AI উত্তর ও error injection test; যাচাইকৃত যোগাযোগ তালিকা |
| ১. বিশ্বাসযোগ্য জরুরি ফ্লো | live highlight/count বা সৎ polling copy; voice policy/privacy; certificate error; stale request ও follow-up পরীক্ষা | browser E2E, offline/network failure, সর্বশেষ update ও privacy negative test |
| ২. তথ্য স্থাপত্য ও UI | তালিকার একীকরণ সিদ্ধান্ত, রক্তদান/আর্থিক পরিভাষা, home ও role-based dashboard, design tokens | 320–1440px, বাংলা/ইংরেজি, keyboard/screen-reader ও task-based usability review |
| ৩. গোপনীয়তা ও অপারেশন | role/org E2E, shared rate limits, consent ও retention, duplicate-data review, backup/restore rehearsal | পৃথক staging-এ প্রতিটি রোলের positive/negative test ও বাস্তব restore প্রমাণ |
| ৪. নির্ভরযোগ্য রিলিজ | CI-তে build-এর পর tests, lint/typecheck, visual regression, accessibility ও smoke tests; observability | repeatable release checklist, rollback plan, incident owner, production smoke |
| ৫. উন্নত সুবিধা | বিশ্বস্ত reminder, verified certificate, তথ্যভিত্তিক search, সীমিত offline shell—শুধু প্রয়োজন প্রমাণিত হলে | ব্যবহারকারীর সম্মতি, নিরাপত্তা review, পরিমাপযোগ্য উপকার, graceful fallback |

**মাপার প্রস্তাব:** অনুরোধ জমা সফলতার হার, জরুরি কাজ সম্পন্ন করতে লাগা সময়, error/retry হার, stale request সংখ্যা, দাতার সম্মতি প্রত্যাহারের সফলতা, মোবাইল accessibility ও বাস্তব Core Web Vitals। ব্যক্তিগত স্বাস্থ্য বা ফোন তথ্য analytics-এ পাঠাবেন না। মেট্রিকের baseline আগে নির্ধারণ করুন।

## ৮. আজকের পরীক্ষার ফল ও সীমা

| পরীক্ষা | ফল |
|---|---|
| `npm ci` | সফল; npm audit: ০ পরিচিত vulnerability (ওই সময়ে registry অনুযায়ী); ESLint সংস্করণ unsupported সতর্কতা |
| `npm run typecheck` | পাস |
| `npm run lint` | পাস, warning/error নেই; `next lint` deprecated |
| `npm run check:suite` | `release suite: structure OK`; এটি SQL suite চালানো নয় |
| `npm run build` | পাস, ৭৬ static-generation ধাপ; placeholder env অবস্থায় compile হওয়া live DB পরীক্ষার সমান নয় |
| `npm test` প্রথমে | fresh checkout-এ generated CSS অনুপস্থিত থাকায় ১ ব্যর্থ, ২৩৭ পাস, ১ skipped |
| build-এর পরে `npm test` | ২৩৮ পাস, ১ skipped; ৩০ ফাইল পাস, ১ skipped |

**পরীক্ষা করা হয়নি:** পূর্ণ production site browser E2E, সব ধরনের ডেটা duplicate, সব migration-এর code equivalence, পূর্ণ production RLS/role behavior, বাস্তব ইমেইল/OTP/Cloudinary/provider delivery, ফোন নম্বরের সত্যতা, screen reader/ভিজ্যুয়াল বা performance field measurement। পরবর্তী সীমিত live aggregate ও metadata পরীক্ষার ফল §১০-এ আছে। সীমাবদ্ধতার কারণে কোনো নির্দিষ্ট ত্রুটি নেই বা সাইট সম্পূর্ণ নিরাপদ—এমন দাবি করা হচ্ছে না। `docs/RELEASE-CHECKLIST.md`-এর ঐতিহাসিক পরীক্ষাগুলো আজকের পূর্ণ পুনঃযাচাই নয়।

## ৯. কাজ শুরুর আগে সংগঠনের সিদ্ধান্ত

1. সাধারণ দাতার ছবি সত্যিই দরকার কি? দরকার হলে কারা দেখতে পারবে ও কত দিন রাখা হবে?
2. যোগাযোগের নিরাপদ ধাপ: পাবলিক দর্শক, সমন্বয়কারী ও partner-এর জন্য ঠিক কী অনুমতি? দাতার স্পষ্ট সম্মতি ও প্রত্যাহারের প্রক্রিয়া কী?
3. `/requests` ও `/blood-seekers` কি একটি অভিন্ন ভিউ হবে? পুরোনো URL সংরক্ষণ আবশ্যক।
4. জরুরি ডিরেক্টরির দায়িত্বশীল ব্যক্তি, যাচাইয়ের বিরতি এবং চিকিৎসা কনটেন্ট অনুমোদনকারী বিশেষজ্ঞ কে?
5. Newsletter-এর আসল পাঠানোর ব্যবস্থা, unsubscribe, AI provider/voice privacy policy ও রক্তদানের সনদের আনুষ্ঠানিকতা কী হবে?

## ১০. পরবর্তী ধাপ: লাইভ ডেটাবেস ও ডেপ্লয়মেন্টের সীমিত read-only যাচাই

**তারিখ:** ১১ ডিসেম্বর ২০২৬। Supabase connector দিয়ে শুধু `SELECT`/metadata ও সমষ্টিগত সংখ্যা দেখা হয়েছে। Vercel থেকে প্রকল্প, production deployment ও domain metadata দেখা হয়েছে। কোনো নাম, ফোন, ইমেইল, রোগীর তথ্য বা স্বতন্ত্র রেকর্ড রিপোর্টে নেওয়া হয়নি; কোনো রেকর্ড/সেটিং পরিবর্তন করা হয়নি। নিচের সংখ্যা সময়ের সঙ্গে বদলাতে পারে।

### ১০.১ সম্ভাব্য ডেটা পুনরাবৃত্তি

| পরীক্ষার সংজ্ঞা | সম্ভাব্য গ্রুপ | গ্রুপের মোট সারি |
|---|---:|---:|
| soft-delete নয় এমন দাতা: ফোনের শুধু অঙ্ক রেখে শেষ ১১ অঙ্ক সমান | ৩ | ৭ |
| উপরোক্ত ফোন **এবং** trim/lowercase করা পুরো নাম সমান | ২ | ৪ |
| soft-delete নয় এমন অনুরোধ: patient name + hospital (trim/lowercase), blood group ও needed date সমান | ০ | ০ |
| soft-delete নয় এমন চাঁদা: member + year + month সমান | ০ | ০ |
| soft-delete নয় এমন finance entry: ফাঁকা নয় এমন voucher number trim/lowercase করলে সমান | ০ | ০ |
| newsletter: ফাঁকা নয় এমন ইমেইল trim/lowercase করলে সমান | ০ | ০ |

ফোনের পরীক্ষায় কমপক্ষে ১১টি ASCII অঙ্ক থাকা নম্বর অন্তর্ভুক্ত; বাংলা অঙ্ক, অন্য ফোন-ফরম্যাট, বানান-ফারাক বা একই ব্যক্তির ভিন্ন ফোন এতে ধরা নাও পড়তে পারে। অনুরোধ পরীক্ষায় নাম/হাসপাতাল ফাঁকা থাকলে বাদ দেওয়া হয়েছে। **একই নম্বর বা একই নাম-নম্বর মানেই নিশ্চিত duplicate নয়:** পরিবার, পূর্বের আমদানি বা অন্য কারণে বৈধ মিল হতে পারে। Request-এর একই নাম/হাসপাতাল/তারিখও একাধিক বাস্তব অনুরোধ হতে পারে। অন্যদিকে ০ অর্থ শুধু ওই নিয়মে কোনো গ্রুপ পাওয়া যায়নি, সম্পূর্ণ ডেটায় ডুপ্লিকেট নেই তার প্রমাণ নয়।

**নিরাপদ পরবর্তী প্রক্রিয়া:** অনুমোদিত দায়িত্বশীল ব্যক্তি সীমিত প্রশাসনিক পরিবেশে সম্ভাব্য জোড়া যাচাই করবেন; সংগঠন, নাম, সম্মতি, দান-ইতিহাস, অ্যাকাউন্ট ও audit trail মিলিয়ে দেখবেন। প্রয়োজনে দাতার সঙ্গে নিশ্চিত করবেন। আগে backup ও পরীক্ষিত merge/rollback পরিকল্পনা; কোনো স্বয়ংক্রিয় delete বা ফোনে uniqueness constraint নয়। সম্মতি বা ইতিহাস ভুলভাবে অন্য দাতার রেকর্ডে স্থানান্তর করবেন না।

### ১০.২ অনুরোধের অবস্থা

`blood_requests`-এ soft-delete নয় এবং status `pending`/`approved` এমন সক্রিয় অনুরোধের সংখ্যা **০**; একই সেটে `needed_date < current_date` এমন সংখ্যাও **০**। ফলে এখন পুরোনো active অনুরোধ পাওয়া যায়নি, কিন্তু এই শূন্য ফল দিয়ে expiry ব্যবস্থা ঠিকমতো কাজ করছে প্রমাণ হয় না। পুরোনো তারিখের test data দিয়ে isolated staging-এ lifecycle পরীক্ষা দরকার।

### ১০.৩ লাইভ পরিষেবা, deployment ও নিরাপত্তার সীমিত লক্ষণ

- Supabase-এর DB, Auth ও REST health API পরীক্ষার মুহূর্তে `ACTIVE_HEALTHY` জানিয়েছে। এটি পূর্ণ কার্যক্ষমতা বা privacy test নয়।
- Vercel-এর সর্বশেষ production deployment `READY`/`PROMOTED`, এবং তার Git commit `8c7d7f28734f078d91c15bb5f54f58ef7cdec9a4`—এই অডিট ব্রাঞ্চের base-এর সঙ্গে মেলে। প্রকল্পের custom domain metadata-তে `verified: true`; `configured` মান null, তাই সেটি দিয়ে DNS/HTTPS বাস্তবে ঠিক আছে বলে নিশ্চিত করা যায় না।
- `has_table_privilege` metadata-তে anon-এর raw `donors` ও `blood_requests` SELECT নেই; `public_donors` SELECT আছে, UPDATE নেই; anon-এর `donations` ও `site_settings`-এ TRUNCATE নেই। এগুলো কেবল ওই ছয়টি নির্দিষ্ট table-level privilege পরীক্ষা; সব column privilege, RLS, API ও role boundary পরীক্ষা নয়।
- লাইভ `accept_invitation` function definition-এ `general_secretary` ও advisory-lock শব্দ, এবং `update_organization_profile`-এ active-status শর্ত পাওয়া গেছে। এটি কেবল সংজ্ঞার অংশবিশেষ উপস্থিতির পরীক্ষা, পূর্ণ আচরণ/সমান্তরাল race বা role-by-role পরীক্ষার বিকল্প নয়।
- Migration history তালিকায় সর্বশেষ নামযুক্ত ধাপ `phase6_9_fix_get_dues_arrears`; রিপোতে থাকা `phase6-11` ও `phase6-12` নাম আলাদা migration entry হিসেবে দেখা যায়নি। উপরোক্ত function-definition-এ তাদের সঙ্গে সম্পর্কিত কিছু শর্ত দেখা যায়—হাতে বা অন্য নামে প্রয়োগ হয়ে থাকতে পারে। শুধু history না দেখে অনুপস্থিত ঘোষণা করবেন না বা পুনরায় SQL চালাবেন না। আগে সম্পূর্ণ function fingerprint, অন্যান্য object, প্রয়োগ-পদ্ধতি ও migration history মিলিয়ে রিলিজ রেকর্ড পরিষ্কার করুন।

### ১০.৪ এখনও বাকি

প্রকৃত ব্রাউজারে জরুরি তালিকার alert, নিবন্ধন, voice, মোবাইল দৃশ্য ও keyboard; live anonymous/member/staff/partner-এর পূর্ণ permission flow; SMTP/OTP/Cloudinary; সব ডুপ্লিকেট রূপ; বাস্তব backup থেকে বিচ্ছিন্ন restore—এসব যাচাই করা হয়নি। Production-এ test data তৈরি বা security boundary ভাঙার চেষ্টা করা হয়নি।
