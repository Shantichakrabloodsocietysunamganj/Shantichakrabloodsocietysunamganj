# সম্পূর্ণ UI/UX Redesign — পরিকল্পনা

**অবস্থা:** প্রস্তাবিত redesign plan; UI implementation এখন শুরু হয়েছে।

**বাস্তবায়ন অগ্রগতি:** Phase 1-এর প্রথম slice-এ semantic surface/color tokens, homepage hero, blood-group quick search, desktop/mobile navigation ও mobile account destination করা হয়েছে। Public flow-এ `/donors`-এ responsive filters, নিরাপদ name/area search, ২৪-result pagination ও permission-based phone hiding; `/request-blood`-এ তিন ধাপ, validation, review ও privacy note; `/requests` এবং `/blood-seekers`-এ bilingual live lists, blood-group/location filters, urgent/status cues, search, pagination ও loading/empty/error/retry states যোগ হয়েছে। Shared request cards-এ নাম mask, ৪৪px action targets এবং contact-এর বিদ্যমান rate-limited API বজায় আছে। `/become-donor`-এ mobile-first registration layout, accessible field errors, eligibility feedback ও স্পষ্ট public-list opt-in যোগ হয়েছে; bilingual district value canonical রাখা হয়েছে। Existing URLs, Supabase schema/RLS/auth policy, request-create RPC/fallback ও donor registration service behavior অপরিবর্তিত। এই pass-এর typecheck, ৭৮টি test, lint এবং তিনটি নতুন route-এর HTTP/content smoke check pass করেছে; lint-এ আগের admin image warnings রয়েছে। Production build ও বাংলা/English core-route smoke pass করেছে; browser-based visual/responsive QA (৩২০px সহ) এখনও বাকি।

**লক্ষ্য:** বর্তমান সাইটের visual system, navigation ও প্রধান user journey নতুন করে সাজানো—কিন্তু নিরাপত্তা, URL, ভাষা ও বিদ্যমান service behavior অক্ষত রাখা।

## ১. প্রস্তাবিত design direction

**“উষ্ণ, বিশ্বাসযোগ্য community health service”** — পরিচ্ছন্ন, মানবিক এবং জরুরি সময়ে দ্রুত বোঝা যায় এমন অভিজ্ঞতা। হাসপাতালের sterile corporate look, রক্তের অতিরিক্ত graphic ব্যবহার, অতিরিক্ত gradient/glass blur ও অবিরাম animation এড়ানো হবে।

- গাঢ় নীল হবে পরিচয়/নেভিগেশনের রং; **লাল শুধু জরুরি কাজের সংকেত ও প্রধান emergency CTA-তে**। সাদা/উষ্ণ neutral পৃষ্ঠায় আরামদায়ক পড়া, আর status-এর জন্য আলাদা semantic color।
- সুনামগঞ্জের বাস্তব কার্যক্রমের ছবি থাকলে অনুমতি-নেওয়া ছবি ব্যবহার; stock/AI imagery দিয়ে বাস্তব কার্যক্রমের ভান নয়।
- বাংলা হবে primary reading experience; English mode-ও একই layout-এ ঠিকমতো বসবে। `Hind Siliguri` ও Latin font-এর line-height, wrapping এবং number rendering আলাদাভাবে যাচাই হবে।
- Motion হবে সংক্ষিপ্ত ও অর্থবহ; `prefers-reduced-motion` মানতে হবে। ছোট স্ক্রিনে heavy blur/particle animation এড়ানো হবে।

## ২. বর্তমান UI থেকে যে বিষয়গুলো redesign-এ ধরতে হবে

- Navbar-এ বহু public link ও service menu আছে; মোবাইলে অতিরিক্ত link দীর্ঘ হয়ে যায়। IA কম স্তরের ও কাজভিত্তিক করতে হবে।
- Header, bottom navigation, emergency banner, floating actions, live alert, AI assistant, cookie notice ও back-to-top—অনেক persistent/overlay element আছে। এগুলোর priority ও z-index এক জায়গায় নির্ধারণ করতে হবে; একই সময়ে একাধিক overlay জরুরি CTA ঢেকে রাখতে পারবে না।
- Global stylesheet-এ dark-mode overrides অনেক utility class-এর ওপর ছড়ানো। Redesign-এ semantic color tokens ব্যবহার করে light/dark states একসঙ্গে সংজ্ঞায়িত করতে হবে।
- Public, auth, member dashboard ও admin—চার ধরনের কাজের অভিজ্ঞতা এক shell-এ গুঁজে না দিয়ে পরিষ্কারভাবে আলাদা করতে হবে।
- Public donor/request data privacy-safe view/RPC দিয়েই আসবে। ফোন, medical data, private dues/finance কোনো public card, search result, screenshot বা browser payload-এ যোগ করা যাবে না।

## ৩. Scope ও non-goals

### এই redesign-এর মধ্যে

- Visual identity, typography, color/spacing tokens, responsive shell ও reusable components।
- Public navigation এবং public pages; donor search, emergency request ও live request browsing-এর মূল journey।
- Login/register/forgot-password shell এবং role-ভিত্তিক member/admin dashboard-এর navigation ও surface patterns।
- Empty/loading/error/success states, bilingual copy layout, accessibility, reduced-motion এবং performance polish।

### আলাদা অনুমোদন ছাড়া এই redesign-এর মধ্যে নয়

- Supabase schema, RLS, RPC, auth policy, donor-contact permission বা retention policy পরিবর্তন।
- Route/URL সরানো, নাম বদলানো বা SEO canonical/metadata ভাঙা।
- Raw `donors`/`blood_requests` table-এ Realtime পুনরায় চালু করা। Public seeker feed privacy-safe projection ও polling-ই ব্যবহার করবে।
- Donation eligibility, request lifecycle, privacy consent বা finance behavior বদলানো।

## ৪. প্রস্তাবিত information architecture

### Public desktop navigation

`Logo` · `রক্তদাতা খুঁজুন` · `রক্তের অনুরোধ` · `চলমান অনুরোধ` · `সেবাসমূহ` · `আমাদের সম্পর্কে` · `আর্থিক সহযোগিতা` · ভাষা/থিম/অ্যাকাউন্ট

“রক্তের অনুরোধ” হবে এক নজরে বোঝা যায় এমন প্রধান CTA। “সেবাসমূহ” dropdown-এ টুলস ও তথ্য থাকবে—primary navigation-এ প্রতিটি route আলাদা link হিসেবে নয়। Search/command palette থাকবে, কিন্তু মূল navigation-এর বিকল্প হবে না।

### Public mobile navigation

বর্তমান ৫-slot bottom-nav ধারণা রাখা যেতে পারে: `হোম`, `দাতা`, মাঝখানে `রক্ত লাগবে?`, `অনুরোধ`, `অ্যাকাউন্ট`। অন্য public service-গুলো একটি সুসংগঠিত “সেবাসমূহ” hub-এ যাবে। Login ছাড়া “অ্যাকাউন্ট” চাপলে স্পষ্ট login/registration choice দেখাবে। Safe-area ও keyboard-open state যাচাই করতে হবে।

### Service hub

- **জরুরি:** রক্তদাতা খোঁজা, রক্তের অনুরোধ, চলমান অনুরোধ, রক্তপ্রার্থী feed, জরুরি directory, quick-help wizard।
- **দাতা:** donor registration, eligibility, donation guide, compatibility, certificate।
- **তথ্য ও সংগঠন:** impact, events, gallery, media, blog, FAQ, about, contact, donate, volunteer, privacy, terms।

## ৫. প্রধান page/flow redesign

1. **Homepage:** একটিমাত্র স্পষ্ট hero message, দুইটি প্রধান action—“রক্তদাতা খুঁজুন” ও “জরুরি রক্তের অনুরোধ”; এরপর live aggregate stats, কীভাবে সাহায্য পাবেন, privacy/trust note, সাম্প্রতিক activity এবং সংগঠনের কাজ। Hero-তে অনেক CTA/animation একসঙ্গে নয়।
2. **Donor directory (`/donors`):** mobile-এ আগে blood group ও location filter; clear filter, result count, no-result এবং loading/error state। Public cards-এ কেবল অনুমোদিত public projection-এর তথ্য; কোনো public call/WhatsApp/phone reveal নয়।
3. **Emergency request (`/request-blood`):** ধাপে ধাপে form—প্রয়োজনীয় রোগী/হাসপাতাল তথ্য, যোগাযোগ ও সম্মতি, review/submit, confirmation ও tracking নির্দেশনা। Inline validation, draft হারালে সুরক্ষা এবং post-submit next step থাকতে হবে। Medical/contact data অপ্রয়োজনীয় জায়গায় পুনরায় দেখানো যাবে না।
4. **Requests ও blood seekers (`/requests`, `/blood-seekers`):** তালিকা, status, group/location filter এবং detail hierarchy একরকম। “জরুরি”, “নতুন”, “সম্পন্ন” badge স্পষ্ট। Safe view/polling বজায় থাকবে; sensitive fields client state বা sessionStorage-এ নয়।
5. **Become donor (`/become-donor`):** ছোট ধাপে profile/contact, blood/location, eligibility/consent; public listing consent আলাদা ও স্পষ্ট। Success state-এ profile status এবং পরবর্তী পদক্ষেপ জানাবে।
6. **Service/content pages:** `/services` হবে index; eligibility, guide, compatibility, emergency, track, SOS ইত্যাদি shared page template ব্যবহার করবে—title, short summary, primary action, content sections, related services।
7. **Auth ও dashboard:** Login/register/forgot-password একই visual language-এ। Member landing-এ নিজের profile ও dues; finance roles-এ ledger/dues; staff/partner-এর জন্য অনুমতি-সীমাবদ্ধ nav। Admin tables mobile-এ readable cards বা controlled horizontal overflow-এ দেখাবে। UI permission hide করলেও server/RLS-ই চূড়ান্ত boundary থাকবে।

## ৬. Design system ও component inventory

প্রথমে design token set স্থির করতে হবে—তারপর page-by-page arbitrary color/spacing না বসিয়ে সেটি ব্যবহার করতে হবে:

- **Tokens:** semantic surface/text/border, brand/emergency/success/warning/error colors, focus ring, spacing, radius, elevation, content widths এবং overlay levels। Light ও dark mode একই semantic token থেকে হবে।
- **Typography:** বাংলা/English heading-body scale, readable line-height, long Bengali labels/number wrapping, form help/error styles।
- **Core components:** Button/link variants; Header, BottomNav ও dashboard shell; PageHeader/Breadcrumb; Search/Filter; DonorCard/RequestCard; StatusBadge; FormField/Consent; Table/DataCard; Modal/Drawer; Toast; Skeleton/Empty/Error/Retry; Pagination; accessible Tabs/Accordion.
- **Overlay policy:** modal/drawer, mobile nav, AI assistant, live alert ও cookie notice-এর priority map; Escape/focus management; focus trap; background scroll lock; screen reader announcement। Emergency action অন্য overlay-এর নিচে পড়বে না।
- **Content rules:** একই action-এর Bengali ও English label হবে একই intent-এর; truncation, long names, empty data ও plural counts-এর জন্য explicit behavior থাকবে।

## ৭. বাস্তবায়নের পর্যায় ও gate

### Phase 0 — Inventory ও baseline

- সব route-কে public/service/auth/member/admin template-এ ভাগ করা; বর্তমান behavior, metadata, forms, role gates ও privacy projection নথিভুক্ত।
- Homepage, donor search, emergency form, requests, mobile nav ও dashboard-এর before screenshots; key journey-এর বর্তমান completion baseline।
- Figma/low-fi wireframe বা coded prototype—আগে ৫টি screen: homepage, donor search, emergency form, seeker list, member dashboard।
- **Gate:** visual direction ও route/navigation map অনুমোদন না পাওয়া পর্যন্ত bulk implementation নয়।

### Phase 1 — Foundation ও shell

- Design tokens, typography, focus states, buttons/forms/cards, light/dark palette তৈরি।
- Public header, mobile bottom-nav, footer, service hub এবং dashboard shell redesign।
- Overlay manager/z-index policy ঠিক করা; current global tools-এর অবস্থান/কখন দেখাবে নির্ধারণ।
- **Gate:** 320–390px mobile এবং desktop-এ shell review; locale/theme switch, keyboard nav ও emergency CTA pass।

### Phase 2 — High-priority public journeys

- Homepage, donor search, request form, requests/blood-seekers, donor registration।
- Form states ও server responses অপরিবর্তিত রেখে presentational UI migrate; privacy allow-list regression test।
- **Gate:** route-by-route acceptance test, no phone/medical leakage, no horizontal overflow।

### Phase 3 — Services ও organization pages

- Service hub, eligibility, guide, compatibility, emergency, track, SOS, volunteer, donate, events, about, impact, gallery, blog, FAQ, contact ইত্যাদি shared templates-এ migrate।
- SEO metadata, structured data, internal links এবং bilingual content বজায় রাখা।
- **Gate:** old internal links, canonical URL, forms, empty states ও search discoverability pass।

### Phase 4 — Auth, member, dashboard ও admin

- Auth screens; role-specific dashboard shell; dues, finance, members, approvals, donors এবং admin modules।
- Table, filter, confirmation, export/print ও destructive action-এ accessible confirmation।
- **Gate:** member/staff/partner test accounts দিয়ে route/action matrix; forbidden action সরাসরি URL/API দিয়েও server-side blocked।

### Phase 5 — Regression, accessibility ও rollout

- 320/360/390/768/1024/1440px viewport; keyboard-only, screen reader smoke test, contrast, reduced-motion, zoom/reflow।
- Bengali/English text overflow; loading/slow network/error; overlay overlap; mobile touch target পরীক্ষা।
- Unit/type/lint/build এবং route/critical-flow smoke tests; privacy-safe test data দিয়ে preview review।
- Preview approval-এর পর ছোট release slices-এ production rollout; deploy-এর পর homepage ও core flows smoke test এবং rollback প্রস্তুত।
- **Release gate:** Cloudinary secret rotation আগের আলাদা security follow-up হিসেবে deferred আছে; redesigned frontend production rollout-এর আগে সেটি সম্পন্ন ও Vercel variables update করতে হবে। Secret কোনো design file/repo/chat-এ রাখা যাবে না।

## ৮. Definition of Done

- Public, auth, member ও admin route-গুলোর URL এবং core behavior বজায় থাকে; route inventory-তে কোনো page বাদ পড়ে না বা 404 হয় না।
- Primary emergency journeys mobile-এ কম ধাপ, স্পষ্ট CTA ও প্রত্যাশিত success/error feedback-সহ সম্পন্ন হয়।
- 320px থেকে বড় screen-এ horizontal overflow/overlap নেই; primary touch target অন্তত 44×44 CSS px।
- Keyboard focus দৃশ্যমান; form label/error accessible; contrast WCAG 2.2 AA লক্ষ্য পূরণ; reduced-motion কাজ করে।
- বাংলা ও English দুই mode-এ headings/forms/buttons fit করে; hardcoded untranslated text নেই।
- Raw donor/request phone/medical fields বা private dues/finance public response-এ যোগ হয়নি; Realtime-এ raw table প্রকাশ হয়নি।
- Build/test checks pass; design assets/photography ব্যবহারে অনুমতি ও performance যাচাই করা হয়েছে।

## ৯. পরবর্তী বাস্তবায়ন

এখন live preview-তে বাংলা/English, dark mode, ৩২০px viewport, keyboard navigation ও card/action wrapping যাচাই করতে হবে। Production build এবং বাংলা/English core-route smoke test pass করেছে; browser-based visual review এখনও বাকি। বর্তমান public-flow pass স্থিতিশীল হলে পরের ধাপে service/content pages-এর shared templates, তারপর auth ও role-specific dashboards-এ একই design system নেওয়া হবে। প্রতিটি ধাপে URL, server behavior, role checks ও privacy projections অপরিবর্তিত থাকবে; backend, database ও security policy আলাদা অনুমোদন ছাড়া scope-এর বাইরে থাকবে।
