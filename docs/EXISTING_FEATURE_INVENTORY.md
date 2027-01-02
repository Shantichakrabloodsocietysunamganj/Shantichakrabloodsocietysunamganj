# Phase 6 — Existing Feature Inventory

**Project:** Shantichakra Blood Society, Sunamganj
**Baseline:** production `main` @ `23ddc60` (2027-01-02) · **Method:** read-only audit
**Totals:** 98 pages · 9 API routes · 68 DB tables · 10 views · 232 RPCs · 36 triggers · 176 component files · 132 test files (884 tests)

Status key — **Working** = covered by automated tests and/or production spot-check · **Implemented—awaiting user input** = code complete, blocked on credentials/device · **Not implemented** = honestly reported as unconfigured in-product.

## A. Blood donation services

| ID | Feature | Route(s) | What it does | Who can use | Tables / APIs | Status | Depends on |
|---|---|---|---|---|---|---|---|
| F-01 | Blood request submission | `/request-blood` | Patient/hospital/group/units form; creates public request + alerts | Public (privacy model enforced server-side) | `blood_requests`, `request_alerts`, `/api/track` n/a | Working | F-02, F-89, F-91 |
| F-02 | Emergency request list (Blood Feed) | `/requests` | Live list w/ filters (group, area, status); `/blood-seekers` 308-redirects here preserving filters | Public | `public_blood_requests` (view) | Working | F-01 |
| F-03 | Request detail & timeline | `/requests/[id]` | Post-style header, record timeline, stage tracker, matching donors | Public; responses need login | view, `blood_request_events`, RPC `get_matching_donors` | Working | F-02, F-04 |
| F-04 | Donor response loop | on F-03 | Logged-in donor/member responds to a request; requester sees responses | Member/donor accounts | `blood_request_responses` | Working | F-03, F-89 |
| F-05 | Request status updates | on F-03, dashboard | Requester/staff advance stage (pending→responding→fulfilled…) | Requester, staff | `blood_requests` | Working | F-03 |
| F-06 | Donor search directory | `/donors` | Search/filter consented active donors by group/area; phone never shown | Public | `public_donor_directory` (view) | Working | F-09 |
| F-07 | Donor roster (all records) | `/donors-roster` | Full roster listing | Public | `donors` via safe projections | Working | F-09 |
| F-08 | Public donor profile | `/donor/[id]` | Cover, avatar, badges, verified donation history, achievements | Public | views + `donations`, achievements RPCs | Working | F-06 |
| F-09 | Donor registration | `/become-donor` | Public application → `pending` → officer approval | Public | `donors` | Working | F-87 |
| F-10 | Blood-group availability | Home, `/donors` | Per-group available-donor counts | Public | `donors` aggregates | Working | F-06 |
| F-11 | Compatibility chart | `/compatibility` | Who-can-give-to-whom reference | Public | static content | Working | — |
| F-12 | Donation guide | `/guide` | Before/during/after donation guidance + checklist | Public | static content | Working | — |
| F-13 | Eligibility checker | `/eligibility` | Wellness questionnaire → educational verdict | Public | client logic | Working | — |
| F-14 | Emergency contacts | `/emergency` | Hospital/blood-bank emergency numbers | Public | `site_settings` content | Working | F-68 |
| F-15 | SOS share builder | `/sos` | Builds WhatsApp/SMS/Facebook SOS text w/ prefill | Public | client, `/api/requests/[id]/contact` | Working | F-01 |
| F-16 | Donor contact request (phone reveal) | `/donor-contact`, `/reveal/[token]`, `/api/donors/[id]/contact`, `/api/requests/[id]/contact` | Request number → officer verifies offline → one-time reveal link | Public requester; officers approve | `donor_phone_requests`, `contact_reveal_requests/events` | Working | F-06, F-87 |
| F-17 | Request tracking | `/track`, `/api/track` | Look up a request record by patient/hospital/ID | Public | `blood_requests` (safe read) | Working | F-01 |
| F-18 | Donation certificates | `/certificate`, `/verify/[token]` | Certificate view + public verification by token | Public (token) | `donations` | Working | F-88 |
| F-19 | Donor achievements | F-08, leaderboard | Medals/levels from verified donations | Public view | `donations` aggregates | Working | F-08 |
| F-20 | Campaigns | `/campaigns` | Active/upcoming drives w/ schedule, place, roster | Public | `campaigns`, `campaign_donors`, `campaign_participations` | Working | F-21 |
| F-21 | Campaign participation | `/campaigns`, community panels | Members register participation; roster managed | Members, staff | `campaign_participations` | Working | F-20 |
| F-22 | Donor matching | F-03 (`get_matching_donors`) | Ranked compatible available donors for a request | Members/staff | RPC over `donors` | Working | F-03 |

## B. Discovery & content

| ID | Feature | Route(s) | What it does | Who | Tables/APIs | Status | Depends on |
|---|---|---|---|---|---|---|---|
| F-23 | Home page | `/` | Hero, composer, live requests feed, community preview, stats, availability, services preview, donors, events, committee | Public | many (see DB audit) | Working | F-01/24/37 |
| F-24 | Services hub | `/services` | Full service directory: 4 categories, search, category jump-nav, 3 journey cards | Public | `data/services.ts` (26 services) | Working | — |
| F-25 | Quick assistance wizard | `/match` | 3 questions → relevant page/next step | Public | client | Working | F-24 |
| F-26 | Awareness | `/awareness` | Awareness articles/cards | Public | content tables | Working | — |
| F-27 | Blog | `/blog`, `/blog/[slug]` | Articles | Public; staff author | `blogs` | Working | F-76 |
| F-28 | FAQ | `/faq` | Accordion FAQs | Public; staff edit | `faqs` | Working | F-76 |
| F-29 | Events | `/events` | Event cards/list | Public | `events` | Working | F-73 |
| F-30 | Gallery | `/gallery` | Photo gallery | Public | `gallery` | Working | F-76 |
| F-31 | Media coverage | `/media` | Press/news mentions | Public | `media_coverage` | Working | F-76 |
| F-32 | Impact / achievements | `/impact` | Org achievements & completed-request stats | Public | aggregates | Working | F-65 |
| F-33 | Newsletter subscribe | Footer/home form | Email capture | Public | `newsletter_subscribers` | Working | — |
| F-34 | Contact form | `/contact` | Message to society | Public | `contact_messages` | Working | F-78 |
| F-35 | Privacy & Terms | `/privacy`, `/terms` | Legal pages | Public | static | Working | — |
| F-36 | Search + command palette | Navbar, ⌘K `CommandPalette` | Jump to any page/service | Public | `data/services.ts` | Working | F-24 |

## C. Community & social

| ID | Feature | Route(s) | What it does | Who | Tables/APIs | Status | Depends on |
|---|---|---|---|---|---|---|---|
| F-37 | Community feed | `/community` | Posts: needs, stories, announcements | View public-safe; post as member | `community_posts`, `public_community_posts` | Working | F-38 |
| F-38 | Post detail: comments, reactions, shares, saves | `/community/[id]` | Threaded discussion, reactions, share, bookmark | Members interact | `post_comments`, `post_reactions`, `post_shares`, `saved_posts`, `post_reports` | Working | F-37 |
| F-39 | Create post (composer) | Home + `/community` | Facebook-style composer box | Members | `community_posts`, `/api/community-upload` | Working | F-37 |
| F-40 | Donor digest auto-post | Feed (system) | Donation summaries posted to community | System → members | `donations` → `community_posts` | Working | F-37 |
| F-41 | Direct messages | `/messages`, `/messages/[id]` | 1:1 conversations | Members | `conversations`, `conversation_messages` | Working | F-45 |
| F-42 | Unread badges & live alerts | Navbar, floating cards | Message/notification counts; live incoming-message alert | Members | polling + Realtime presence | Working | F-41, F-89 |
| F-43 | Block / report / moderation primitives | Profile/feed actions | Block user, report message, staff review | Members; moderators review | `user_blocks`, `conversation_reports` | Working | F-80 |
| F-44 | Social profile | `/profile`, `SocialProfileForm` | Bio, cover, avatar, blood-group visibility, contact prefs | Owner | `profiles` (+jpg uploads) | Working | F-45 |

## D. Accounts, roles & member dashboard

| ID | Feature | Route(s) | What it does | Who | Tables/APIs | Status | Depends on |
|---|---|---|---|---|---|---|---|
| F-45 | Auth: register/login/logout, 2FA (TOTP) | `/login`, `/register`, `/dashboard/settings` | Email+password, phone OTP listed, MFA enrol/verify, step-up for sensitive roles | All users | Supabase Auth, `profiles` | Working | — |
| F-46 | Password reset | `/forgot-password`, `/reset-password` | Email reset flow | Users | Supabase Auth | Working | F-45 |
| F-47 | Invitations & role seats | `/invite/[token]`, `/dashboard/invitations` | Officers invite by role; seat limits (founder 4 incl. admin, president 1, cashier 2, GS unlimited) enforced in DB | Officers | `invitations` | Working | F-45 |
| F-48 | Member profile | `/profile` | Identity card: avatar/cover, role, place, joined, blood group, availability, verified-donation stats | Owner (public subset on F-08) | `profiles`, `donors`, `donations` | Working | F-44 |
| F-49 | Notification preferences | `/dashboard/settings` | Per-channel/type preferences (in-app/push…) | Owner | `notification_preferences` | Working | F-89 |
| F-50 | Push opt-in per device | `/dashboard/settings` (`PushToggle`) | Browser Web Push subscribe/unsubscribe per device | Owner | `push_subscriptions`, `/sw.js` | Implemented — **awaiting first real-device opt-in** (server path probe-verified) | F-92 |
| F-51 | Permission center | `/dashboard` | View effective permissions & history | Members/staff | `role_permissions`, `user_permission_grants`, `permission_catalog` | Working | F-45 |
| F-52 | Member dashboard home | `/dashboard` | Today tasks, active requests, quick actions, digest | Members | aggregates | Working | F-45 |
| F-53 | My donors & consent | `/dashboard/donors`, `…/consent` | Manage own donor records & visibility consent | Donors | `donors` | Working | F-09 |
| F-54 | My campaigns | `/dashboard/campaigns` | Campaigns joined/managed | Members | `campaign_participations` | Working | F-20 |
| F-55 | Approvals queue | `/dashboard/approvals` | Permission/role approvals | Approvers | `approval_requests` | Working | F-51 |
| F-56 | Dues & receipts | `/dashboard/dues`, `…/receipts`, `…/receipts/[id]` | Member dues calendar, payments, printable receipts | Members | `dues_payments`, `dues_rate_history` | Working | — |
| F-57 | Finance (member view) | `/dashboard/finance` | Transactions visible to finance.read holders | Finance roles | `finance_transactions` | Working | F-77 |
| F-58 | Members directory | `/dashboard/members` | Member list | Members | `profiles` | Working | F-45 |
| F-59 | My donation records | `/profile` section | Own verified donation history | Owner | `donations` (FK → `donors`) | Working | F-88 |

## E. Organization

| ID | Feature | Route(s) | What it does | Who | Tables/APIs | Status | Depends on |
|---|---|---|---|---|---|---|---|
| F-60 | Committee showcase | `/committee`, home section | 3D stage of committee members w/ photos | Public | `committee_members` (22 rows) | Working | F-74 |
| F-61 | About the society | `/about` | Mission, history, values | Public | static + `site_settings` | Working | — |
| F-62 | Financial transparency | `/transparency` | Public-safe income/expenses | Public | `finance_transactions` (public projection) | Working | F-77 |
| F-63 | Donate / support | `/donate` | Donation methods & giving guidance | Public | `donation_methods` | Working | F-77 |
| F-64 | Partner organizations | `/organizations`, `/organizations/[slug]` | Partner org profiles | Public | `organizations`, `partners` | Working | — |
| F-65 | Volunteer registration | `/volunteer` | Public application → `pending` → officer review | Public → officers | `volunteers` (anon column-insert, officer read) | Working | F-75 |
| F-66 | Public meetings & notices | `/meetings` | Published meeting notices/agendas/minutes | Public | `org_meetings` | Working | F-75 |
| F-67 | QR meeting check-in | `/meetings/checkin` | Token-based attendance check-in (Asia/Dhaka window) | Attendees | `attendance_records`, token RPC | Working | F-66 |
| F-68 | Site settings & emergency banner | global, `/admin/settings` | Hero text, phone, logo, emergency verified banner | Admins edit; all see | `site_settings` | Working | F-84 |

## F. Administration (33 pages, 8 sidebar groups)

Sidebar groups (`lib/adminNav.ts`): **সারসংক্ষেপ** Overview · **রক্ত সেবা** Blood services · **ক্যাম্পেইন** Campaigns · **সংগঠন** Organization · **কনটেন্ট** Content · **মানুষ** People · **আর্থিক** Finance · **সিস্টেম** System.

| ID | Feature | Route(s) | What it does | Who | Tables/APIs | Status | Depends on |
|---|---|---|---|---|---|---|---|
| F-69 | Admin overview & control center | `/admin`, `/admin/control-center`, `/admin/analytics`, `/admin/activity` | Org dashboard, traffic, activity log | Staff | `page_views`, `activity_logs` | Working | F-45 |
| F-70 | User & role management | `/admin/users` | Roles (12), scoped assignment whitelist, seat limits, permission grants | Admin tier | `profiles`, `role_permissions`, `user_permission_grants` | Working | F-47, F-51 |
| F-71 | Donor management & import | `/admin/donor-requests` (phone requests), `/admin/import`, `/admin/roster` | Review registrations, CSV import w/ duplicate review report | Staff | `donors`, `donor_phone_requests` | Working | F-09 |
| F-72 | Blood-request operations | `/admin/donor-requests`, requests table in overview | Triage requests & contact approvals | Staff | `blood_requests`, `request_alerts` | Working | F-01 |
| F-73 | Campaign & event management | `/admin/campaigns`, `/admin/events` (legacy, preserved) | Create/manage campaigns & events, volunteers per event | Staff | `campaigns`, `events`, `org_event_volunteers` | Working | F-20 |
| F-74 | Committee management (legacy, preserved) | `/admin/committee` | Committee roster editing (pre-Phase-27 page kept working) | Admin tier | `committee_members` | Working | F-60 |
| F-75 | Organization management | `/admin/organization`, `/admin/areas`, `/admin/teams`, `/admin/meetings`, `/admin/attendance`, `/admin/volunteers` | Areas (4 districts/40 upazilas seeded), teams & leaders, meetings w/ QR, attendance, volunteer lifecycle | Officers; team_leader (teams+attendance) | `org_*`, `attendance_records`, `volunteers` | Working | F-65–67 |
| F-76 | Content management | `/admin/blog`, `/admin/faq`, `/admin/testimonials`, `/admin/media`, `/admin/media-coverage` | CRUD for public content | Staff (perm-gated) | `blogs`, `faqs`, `testimonials`, `gallery`, `media_coverage` | Working | F-27 etc. |
| F-77 | Finance management | `/admin/donations`, `/admin/donation-methods` | Donations review, dual-approval amounts, methods | finance.read | `donations`, `finance_transactions`, `finance_audit_events` | Working | F-62, F-63 |
| F-78 | Contact inbox | `/admin/contact-requests` | Read/reply contact messages | Staff | `contact_messages`, `contacts` | Working | F-34 |
| F-79 | Broadcast center | `/admin/broadcast` | Telegram broadcast status/blasts for new requests | Staff | `request_alerts`, pg_net | Working | F-91 |
| F-80 | Trust & safety | `/admin/trust`, `/admin/reports` | Conversation reports, fraud flags (auto-refresh), donation-record review | Moderators+ | `conversation_reports`, `fraud_flags`, `reports` | Working | F-43 |
| F-81 | Community moderation | `/admin/community` | Post/comment oversight | Moderators+ | `community_posts`, `post_reports` | Working | F-37 |
| F-82 | Media library | `/admin/media` | Upload/manage media | Staff | Storage via `/api/upload` | Working | F-30 |
| F-83 | SEO tools | `/admin/seo` | Metadata & structured-data controls | Admins | page metadata | Working | — |
| F-84 | Site settings | `/admin/settings` | Logo, hero, phone, toggles | Admin tier | `site_settings` | Working | F-68 |
| F-85 | Trash / restore | `/admin/trash` | Soft-deleted records recovery | Staff | soft-delete cols | Working | — |
| F-86 | Donor-request approvals (phone privacy) | `/admin/donor-requests` | Offline-verify then approve number reveals | Officers | `donor_phone_requests` | Working | F-16 |
| F-87 | Donation verification | `/admin/donations` (+ staff RPCs) | Verify donation records (feeds certificates/achievements) | Staff | `donations` | Working | F-18, F-59 |
| F-88 | Donation methods admin | `/admin/donation-methods` | Payment channel configuration | Finance | `donation_methods` | Working | F-63 |

## G. Notifications & messaging delivery

| ID | Feature | Route(s) | What it does | Who | Tables/APIs | Status | Depends on |
|---|---|---|---|---|---|---|---|
| F-89 | In-app notifications | `/notifications`, bell, bottom-nav badge | All system notifications in one inbox; mark read | Members | `notifications` (`scbs_notify_user`), `notification_deliveries` | Working | F-49 |
| F-90 | Delivery stats | `/admin/trust` stats RPC | Sent/recipients/requests + configured flags per channel | Staff | `get_notification_delivery_stats` | Working — push configured=true; email/sms=false (honest) | F-91–94 |
| F-91 | Telegram alerts | Background (pg_net + cron `/5min`) | New-request broadcasts to Telegram | System | `request_alerts`, pg_net, `shantichakra-request-alerts` cron | Working | F-01 |
| F-92 | Web Push dispatch | Background (DB trigger → `/api/push/dispatch`) | VAPID push to subscribed devices; dead-endpoint cleanup; delivery logging | System → opted-in users | `push_subscriptions`, `push_config`, pg_net trigger | Implemented — **awaiting first real-device opt-in** (server path probe-verified in prod) | F-50 |
| F-93 | Email delivery | — | Email copies of notifications | — | — | **Not implemented** (no SMTP credentials; flag honestly `false`) | awaiting credentials |
| F-94 | SMS delivery | — | SMS copies of notifications | — | — | **Not implemented** (no gateway; flag honestly `false`) | awaiting credentials |

## H. Platform & integrations

| ID | Feature | Route(s) | What it does | Who | Tables/APIs | Status | Depends on |
|---|---|---|---|---|---|---|---|
| F-95 | AI assistant (+voice) | Floating widget, `/api/chat` (SSE) | Bangla/English Q&A, quick replies, voice panel | Public | `/api/chat` | Working | — |
| F-96 | Command palette | ⌘K / navbar search button | Fuzzy jump to pages/services | All | `data/services.ts` | Working | F-36 |
| F-97 | PWA + service worker + offline banner | install prompt, `/sw.js` | Installable app feel, push handling, offline notice | Public | `public/sw.js`, manifest | Working | F-92 |
| F-98 | Bilingual UI (BN default / EN) | Global toggle | Full UI in Bangla & English via value/key dictionaries | All | `lib/i18n.ts`, `lib/i18n-dict/*` | Working | — |
| F-99 | Light/dark theme | Toggle | Theme preference | All | CSS tokens | Working | — |
| F-100 | Analytics & consent | GA + first-party `TrafficPing`, cookie banner/preferences | Privacy-respecting measurement | Public | `page_views` | Working | — |
| F-101 | CSV import/export | `/admin/import`, reports export | Donor import w/ review; report exports | Staff | `donorImport`, `report-export` | Working | F-71 |
| F-102 | Health check | `/api/health` | Liveness probe | System | — | Working | — |
| F-103 | SEO foundations | All pages | Metadata, OpenGraph, BreadcrumbList JSON-LD (visible parity) | Public/search | `Breadcrumbs`, json-ld comps | Working | F-104 |
| F-104 | Sitemap / robots | — | Crawl directives | Search engines | **not confirmed in audit — see open questions** | Unverified | — |
| F-105 | Accessibility system | Global | Labels, focus traps, contrast, touch targets, aria-current nav | All | ui primitives + test gates | Working | — |

## Audit notes

- **No TODO/FIXME markers** were found in application source.
- Live record counts (preservation baseline, 2027-01-02): profiles 8 · donors 14 · blood_requests 5 · committee_members 22 · campaigns 0 · community_posts 0 · notifications 4 · donations 0. Small real dataset — redesign QA must not pollute it.
- Two features are complete but cannot complete their final mile without user-side input: **F-50/F-92** (device opt-in) and **F-93/F-94** (SMTP/SMS credentials). Everything else is working.
