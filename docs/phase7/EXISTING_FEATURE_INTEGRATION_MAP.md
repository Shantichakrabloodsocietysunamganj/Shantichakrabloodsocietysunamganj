# Phase 7 — Existing Feature Integration Map

**Purpose:** The preservation contract for the Facebook-inspired redesign.
Every one of the 105 inventoried features (Phase 6,
`EXISTING_FEATURE_INVENTORY.md`) is mapped to its location in the new
interface with an explicit verdict on workflow/backend impact.
**Acceptance rule:** a feature with `Workflow change = None` and
`Backend change = None` must survive implementation untouched in behavior;
any row marked otherwise needs its own separately-approved slice.

**Status key:** `LIVE` = already in production at this location ·
`SPEC` = blueprint position (implementation pending approval) ·
`PROTECTED` = must not be restructured (dedicated plan required) ·
`BLOCKED` = complete in code, waiting on user-side input (device opt-in or
credentials) — the **position** is still specified here.

**Route rule (standing):** no route is removed or renamed. If a future
slice ever moves one, it uses the `/blood-seekers` → `/requests` 308
pattern with query preservation.

---

## A. Blood donation services (F-01–F-22)

| ID | Feature | Route(s) | Blueprint location | Workflow Δ | Backend Δ | Status |
|---|---|---|---|---|---|---|
| F-01 | Request submission | `/request-blood` | Red CTA (top bar) + raised mobile center tab | None | None | LIVE |
| F-02 | Blood Feed list | `/requests` | Desktop primary "রক্ত ফিড" + home feed zone preview + right-rail widget | None | None | LIVE (rail SPEC) |
| F-03 | Request detail & timeline | `/requests/[id]` | Feed-post detail w/ breadcrumbs + stage tracker | None | None | LIVE |
| F-04 | Donor response loop | on F-03 | Detail sticky action bar (mobile) / action row (desktop) | None | None | LIVE |
| F-05 | Status updates | F-03, dashboard | Detail header controls | None | None | LIVE |
| F-06 | Donor directory | `/donors` | Primary "রক্তদাতা" / mobile দাতা tab | None | None | LIVE |
| F-07 | Donor roster | `/donors-roster` | Directory sibling (full listing) | None | None | LIVE |
| F-08 | Public donor profile | `/donor/[id]` | Unified profile shell (Profile Blueprint §1) | None | None | LIVE |
| F-09 | Donor registration | `/become-donor` | CTA + services donor category | None | None | LIVE |
| F-10 | Group availability | Home, `/donors` | Availability chips + right-rail widget | None | None | LIVE (rail SPEC) |
| F-11 | Compatibility chart | `/compatibility` | Services → donor tools | None | None | LIVE |
| F-12 | Donation guide | `/guide` | Services → donor tools | None | None | LIVE |
| F-13 | Eligibility checker | `/eligibility` | Services → smart tools | None | None | LIVE |
| F-14 | Emergency contacts | `/emergency` | Right-rail widget + menu emergency group | None | None | LIVE (rail SPEC) |
| F-15 | SOS share builder | `/sos` | Request share action + services emergency | None | None | LIVE |
| F-16 | Phone reveal (privacy) | `/donor-contact`, `/reveal/[token]`, APIs | Donor profile primary button (entry only) | **Must not change flow** | None | PROTECTED |
| F-17 | Request tracking | `/track`, `/api/track` | Services + request confirmation links | None | None | LIVE |
| F-18 | Certificates | `/certificate`, `/verify/[token]` | Donor profile + dashboard surfaces | None | None | LIVE |
| F-19 | Achievements | F-08, leaderboard | Profile badges row | None | None | LIVE |
| F-20 | Campaigns | `/campaigns` | Primary tab + rail widget + home band | None | None | LIVE (rail SPEC) |
| F-21 | Campaign participation | `/campaigns`, community | Card register action | None | None | LIVE |
| F-22 | Donor matching | F-03 | Detail matching card (+ Phase 32 auto-alerts) | None | None | LIVE |

## B. Discovery & content (F-23–F-36)

| ID | Feature | Route(s) | Blueprint location | Workflow Δ | Backend Δ | Status |
|---|---|---|---|---|---|---|
| F-23 | Home | `/` | Feed-first center column; rails flank (wide) | Presentation only | None | LIVE |
| F-24 | Services hub | `/services` | Mega-menu "সব সেবা" + hub page | None | None | LIVE |
| F-25 | Quick assistance | `/match` | Services smart-tools + AI quick replies | None | None | LIVE |
| F-26 | Awareness | `/awareness` | Feed awareness items + page | None | None | LIVE |
| F-27 | Blog | `/blog`, `/blog/[slug]` | Content shell w/ breadcrumbs | None | None | LIVE |
| F-28 | FAQ | `/faq` | Accordion article shell | None | None | LIVE |
| F-29 | Events | `/events` | Campaigns-adjacent listing + home section | None | None | LIVE |
| F-30 | Gallery | `/gallery` | Media library public view (F-82) | None | None | LIVE |
| F-31 | Media coverage | `/media` | Content shell | None | None | LIVE |
| F-32 | Impact | `/impact` | Stats band reuse on home | None | None | LIVE |
| F-33 | Newsletter | Footer/home | Footer bottom row | None | None | LIVE |
| F-34 | Contact form | `/contact` | Footer + org links | None | None | LIVE |
| F-35 | Privacy & Terms | `/privacy`, `/terms` | Footer legal | None | None | LIVE |
| F-36 | Search + palette | Navbar, ⌘K | Header search (both chromes) | None | None | LIVE |

## C. Community & social (F-37–F-44)

| ID | Feature | Route(s) | Blueprint location | Workflow Δ | Backend Δ | Status |
|---|---|---|---|---|---|---|
| F-37 | Community feed | `/community` | Primary "রক্ত সম্প্রদায়" + home preview | None | None | LIVE |
| F-38 | Post detail thread | `/community/[id]` | Post page: comments/reactions/share/save/report | None | None | LIVE |
| F-39 | Composer | Home + `/community` | Feed-top card (in-flow mobile) | None | None | LIVE |
| F-40 | Donor digest auto-post | Feed (system) | Feed item type 2 (Feed Blueprint §2) | None | None | LIVE |
| F-41 | Direct messages | `/messages`, `/messages/[id]` | Header icon+badges; mobile via menu/profile | None | None | LIVE |
| F-42 | Unread badges/live alerts | Navbar, floating | Bell/tab badges + incoming alert cards | None | None | LIVE |
| F-43 | Block/report/moderation | Profile/feed actions | Overflow menus → F-80/81 queues | None | None | LIVE |
| F-44 | Social profile edit | `/profile` | Own-profile mode of unified shell | None | None | LIVE |

## D. Accounts, roles & dashboard (F-45–F-59)

| ID | Feature | Route(s) | Blueprint location | Workflow Δ | Backend Δ | Status |
|---|---|---|---|---|---|---|
| F-45 | Auth + 2FA | `/login`, `/register`, settings | Chrome account menu; step-up dialogs | None | None | LIVE |
| F-46 | Password reset | `/forgot-password`, `/reset-password` | Auth shell | None | None | LIVE |
| F-47 | Invitations & seats | `/invite/[token]`, dashboard | Dashboard invitations module | None | None | LIVE |
| F-48 | Member profile | `/profile` | Unified shell, own mode | None | None | LIVE |
| F-49 | Notification prefs | `/dashboard/settings` | Settings card | None | None | LIVE |
| F-50 | Push opt-in | settings `PushToggle` | Settings security card | None | None | BLOCKED (device opt-in) |
| F-51 | Permission center | `/dashboard` | Dashboard module | None | None | LIVE |
| F-52 | Dashboard home | `/dashboard` | Shell + digest + quick actions (31) | None | None | LIVE |
| F-53 | My donors & consent | `/dashboard/donors…/consent` | Dashboard module | None | None | LIVE |
| F-54 | My campaigns | `/dashboard/campaigns` | Dashboard module | None | None | LIVE |
| F-55 | Approvals queue | `/dashboard/approvals` | Dashboard module | None | None | LIVE |
| F-56 | Dues & receipts | `/dashboard/dues…` | Dashboard module | None | None | LIVE |
| F-57 | Finance (member) | `/dashboard/finance` | Perm-gated module | None | None | LIVE |
| F-58 | Members directory | `/dashboard/members` | Dashboard module | None | None | LIVE |
| F-59 | My donation records | `/profile` section | Profile donations tab | None | None | LIVE |

## E. Organization (F-60–F-68)

| ID | Feature | Route(s) | Blueprint location | Workflow Δ | Backend Δ | Status |
|---|---|---|---|---|---|---|
| F-60 | Committee showcase | `/committee`, home | Org group + home strip; people/photos verbatim | **Must not restructure** | None | PROTECTED |
| F-61 | About | `/about` | Primary link + rail info widget | None | None | LIVE |
| F-62 | Transparency | `/transparency` | Org group + rail link | None | None | LIVE |
| F-63 | Donate/support | `/donate` | Services → finance category | None | None | LIVE |
| F-64 | Partners | `/organizations…` | Org group content shell | None | None | LIVE |
| F-65 | Volunteer registration | `/volunteer` | Services org category | None | None | LIVE |
| F-66 | Public meetings | `/meetings` | Org surfaces | None | None | LIVE |
| F-67 | QR check-in | `/meetings/checkin` | Mobile-native full-screen flow | None | None | LIVE |
| F-68 | Site settings/banner | global, `/admin/settings` | Sub-header banner slot (both chromes) | None | None | LIVE |

## F. Administration (F-69–F-88) — shell fixed, only header pattern SPEC

All 33 routes, 8 sidebar groups, guards and permissions unchanged
(`AdminShell`, PAGE_GUARD). Public chrome stays suppressed on `/admin/*`.

| ID | Feature | Route(s) | Blueprint location | Workflow Δ | Backend Δ | Status |
|---|---|---|---|---|---|---|
| F-69 | Overview/control center | `/admin`, `/admin/control-center`, `/admin/analytics`, `/admin/activity` | Admin sidebar "সারসংক্ষেপ" | None | None | LIVE |
| F-70 | Users & roles | `/admin/users` | "মানুষ" group | None | None | LIVE |
| F-71 | Donor mgmt & import | `/admin/donor-requests`, `/admin/import`, `/admin/roster` | "রক্ত সেবা" group | None | None | LIVE |
| F-72 | Request operations | `/admin/donor-requests` + overview table | "রক্ত সেবা" | None | None | LIVE |
| F-73 | Campaign/event mgmt | `/admin/campaigns`, `/admin/events` (legacy) | "ক্যাম্পেইন" group; legacy page preserved (Q-6 open) | None | None | LIVE |
| F-74 | Committee mgmt (legacy) | `/admin/committee` | "সংগঠন" group; page untouched | **Must not restructure** | None | PROTECTED |
| F-75 | Organization mgmt | `/admin/organization`, `/admin/areas`, `/admin/teams`, `/admin/meetings`, `/admin/attendance`, `/admin/volunteers` | "সংগঠন" | None | None | LIVE |
| F-76 | Content mgmt | `/admin/blog`, `/admin/faq`, `/admin/testimonials`, `/admin/media`, `/admin/media-coverage` | "কনটেন্ট" | None | None | LIVE |
| F-77 | Finance mgmt | `/admin/donations`, `/admin/donation-methods` | "আর্থিক" (finance.read) | None | None | LIVE |
| F-78 | Contact inbox | `/admin/contact-requests` | "রক্ত সেবা"/inbox | None | None | LIVE |
| F-79 | Broadcast center | `/admin/broadcast` | "সিস্টেম" | None | None | LIVE |
| F-80 | Trust & safety | `/admin/trust`, `/admin/reports` | Mod queues | None | None | LIVE |
| F-81 | Community moderation | `/admin/community` | "কনটেন্ট" | None | None | LIVE |
| F-82 | Media library | `/admin/media` | "কনটেন্ট" | None | None | LIVE |
| F-83 | SEO tools | `/admin/seo` | "সিস্টেম" | None | None | LIVE |
| F-84 | Site settings | `/admin/settings` | "সিস্টেম" | None | None | LIVE |
| F-85 | Trash/restore | `/admin/trash` | "সিস্টেম" | None | None | LIVE |
| F-86 | Phone-reveal approvals | `/admin/donor-requests` | Officer queue | **Must not change flow** | None | PROTECTED |
| F-87 | Donation verification | `/admin/donations` | "আর্থিক" | None | None | LIVE |
| F-88 | Donation methods admin | `/admin/donation-methods` | "আর্থিক" | None | None | LIVE |

## G. Notifications & delivery (F-89–F-94)

| ID | Feature | Route(s) | Blueprint location | Workflow Δ | Backend Δ | Status |
|---|---|---|---|---|---|---|
| F-89 | In-app notifications | `/notifications`, bell | Bell + mobile tab badge; matching alerts (Phase 32) | None | None | LIVE |
| F-90 | Delivery stats | `/admin/trust` | Trust stats cards (honest flags) | None | None | LIVE |
| F-91 | Telegram alerts | Background cron | System (no UI surface change) | None | None | LIVE |
| F-92 | Web Push dispatch | Background trigger | Delivers F-89 to opted-in devices | None | None | BLOCKED (first opt-in) |
| F-93 | Email delivery | — | Settings card shows "not configured" until SMTP lands | None (future slice) | Future | BLOCKED (credentials) |
| F-94 | SMS delivery | — | Same honest placeholder until gateway lands | None (future slice) | Future | BLOCKED (credentials) |

## H. Platform (F-95–F-105)

| ID | Feature | Route(s) | Blueprint location | Workflow Δ | Backend Δ | Status |
|---|---|---|---|---|---|---|
| F-95 | AI assistant | Floating, `/api/chat` | Floating button offset above mobile tab bar | None | None | LIVE |
| F-96 | Command palette | ⌘K | Header search both chromes | None | None | LIVE |
| F-97 | PWA/offline | `/sw.js`, install | System + offline banner | None | None | LIVE |
| F-98 | Bilingual UI | Global toggle | Header utility (both chromes) | None | None | LIVE |
| F-99 | Theme | Toggle | Header utility | None | None | LIVE |
| F-100 | Analytics/consent | GA + TrafficPing | Cookie banner + footer prefs | None | None | LIVE |
| F-101 | CSV import/export | `/admin/import`, reports | Admin groups | None | None | LIVE |
| F-102 | Health check | `/api/health` | System (no UI) | None | None | LIVE |
| F-103 | SEO foundations | All pages | BreadcrumbList parity rule (§2.5 Profile doc) | None | None | LIVE |
| F-104 | Sitemap/robots | `/sitemap.xml`, `/robots.txt` | System; verified live Phase 31 (Q-5 resolved) | None | None | LIVE |
| F-105 | Accessibility | Global | Design-system floor (§13) + test gates | None | None | LIVE |

---

## Summary counts

| Verdict | Count | IDs |
|---|---|---|
| LIVE (already at blueprint location) | 97 | all except below |
| SPEC-only additions (desktop rails; admin header pattern) | 0 features — presentation layers over LIVE features (F-02/10/14/20 widgets; F-69 header) | — |
| PROTECTED (restructure forbidden) | 4 | F-16, F-60, F-74, F-86 |
| BLOCKED on user input | 4 | F-50, F-92 (device), F-93, F-94 (credentials) |

**Verification protocol per implementation slice** (from
`REGRESSION_TEST_PLAN.md`): full vitest + tsc + lint + build green,
targeted suites for the touched surface, production spot-check of every
route in the affected table section, zero-residue data checks. No slice
ships on visual judgment alone.
