# Phase 6 — Routes & Navigation Map

**Baseline:** production `main` @ `23ddc60` · **98 page routes** (65 public/member + 33 admin) · **9 API routes** (see DB audit §6)
Access key — 🌐 public · 👤 member (signed-in) · 🛡 staff (`is_staff()`) · 👑 admin-tier (`is_admin()`: admin/founder/president) · 🎫 token link

## 1. Public & member routes (65)

| Route | Access | Navigation placement |
|---|---|---|
| `/` | 🌐 | Logo, "হোম" primary link, bottom-nav tab 1 |
| `/requests` | 🌐 | Primary "রক্ত ফিড", home feed, Services (emergency) |
| `/requests/[id]` | 🌐 | From feed/cards; breadcrumb: হোম → জরুরি অনুরোধ তালিকা → record |
| `/request-blood` | 🌐 | Red CTA (desktop), raised center bottom-nav button, Services |
| `/donors` | 🌐 | Primary "রক্তদাতা", bottom-nav tab 2, Services |
| `/donor/[id]` | 🌐 | From donor cards; breadcrumb: হোম → রক্তদাতা খুঁজুন → donor |
| `/donors-roster` | 🌐 | Services (donor category), MobileMenu |
| `/become-donor` | 🌐 | Navbar CTA (signed-out), Services |
| `/compatibility` | 🌐 | Services (donor) |
| `/guide` | 🌐 | Services (donor), home links |
| `/eligibility` | 🌐 | Services (tools) |
| `/emergency` | 🌐 | Services (emergency), hero secondary CTA |
| `/sos` | 🌐 | Services (emergency), floating actions |
| `/donor-contact` | 🌐 | From donor profiles (F-16 flow) |
| `/track` | 🌐 | Services (tools) |
| `/certificate` | 🌐 | Donor surfaces |
| `/verify/[token]` | 🎫 | Certificate QR/links |
| `/reveal/[token]` | 🎫 | After officer approval (F-16) |
| `/campaigns` | 🌐 | Primary "ক্যাম্পেইন", home band, Services |
| `/events` | 🌐 | Services (org), home events section |
| `/community` | 🌐 view · 👤 post | Primary "রক্ত সম্প্রদায়", home preview |
| `/community/[id]` | 🌐 view · 👤 interact | From feed; breadcrumbs present |
| `/messages` · `/messages/[id]` | 👤 | Navbar badge, MobileMenu, live alerts |
| `/notifications` | 👤 | Navbar bell, bottom-nav tab 4 (badge) |
| `/services` | 🌐 | "সেবা" dropdown header link + "সব সেবা দেখুন →" |
| `/match` | 🌐 | Services dropdown footer CTA ("দ্রুত সহায়তা শুরু করুন →"), home preview |
| `/awareness` | 🌐 | Services (donor) |
| `/about` | 🌐 | Primary "আমাদের সম্পর্কে" |
| `/committee` | 🌐 | Services (org), home section, footer |
| `/transparency` | 🌐 | Services (org), footer |
| `/donate` | 🌐 | Services (org), footer |
| `/impact` | 🌐 | Services (org), stats tile |
| `/organizations` · `/organizations/[slug]` | 🌐 | Services (org) |
| `/volunteer` | 🌐 apply · 🛡 manage | Services (org), MobileMenu |
| `/meetings` | 🌐 | Org surfaces, footer |
| `/meetings/checkin` | 🌐 (token in QR) | Meeting notices/QR |
| `/blog` · `/blog/[slug]` | 🌐 | Services (org), footer |
| `/faq` | 🌐 | Services (org), footer |
| `/gallery` | 🌐 | Services (org) |
| `/media` | 🌐 | Services (org) |
| `/contact` | 🌐 | Services (org), footer |
| `/privacy` · `/terms` | 🌐 | Footer legal |
| `/login` · `/register` | 🌐 (👤 redirects per flow) | Navbar, bottom-nav profile tab (signed-out) |
| `/forgot-password` · `/reset-password` | 🌐/🎫 | Login links, email |
| `/invite/[token]` | 🎫 | Invitation emails/messages |
| `/profile` | 👤 (else → `/login?next=/profile`) | Bottom-nav profile tab (signed-in) |
| `/dashboard` | 👤 | Navbar account, MobileMenu |
| `/dashboard/settings` | 👤 | Dashboard shell; MFA + notification prefs + push opt-in |
| `/dashboard/donors` · `/dashboard/donors/consent` | 👤 | Dashboard shell |
| `/dashboard/campaigns` | 👤 | Dashboard shell |
| `/dashboard/approvals` | 👤 (approvers) | Dashboard shell |
| `/dashboard/dues` · `/dashboard/dues/receipts` · `/dashboard/dues/receipts/[id]` | 👤 | Dashboard shell |
| `/dashboard/finance` | 👤 finance.read | Dashboard shell (hidden w/o permission) |
| `/dashboard/invitations` | 👤 officers | Dashboard shell |
| `/dashboard/members` | 👤 | Dashboard shell |

**Redirects (backward compatibility):** `/blood-seekers` → **308** `/requests` (filters preserved via query string). No other route renames exist; any future rename must follow this pattern.

## 2. Admin routes (33) — sidebar groups (`lib/adminNav.ts`)

| Group | Routes | Typical access |
|---|---|---|
| সারসংক্ষেপ Overview | `/admin`, `/admin/control-center`, `/admin/analytics`, `/admin/activity` | 🛡 staff |
| রক্ত সেবা Blood services | `/admin/donor-requests`, `/admin/contact-requests` (inbox), donor-request approvals | 🛡 staff / officers for approvals |
| ক্যাম্পেইন Campaigns | `/admin/campaigns`, `/admin/events` (legacy, preserved) | 🛡 staff |
| সংগঠন Organization | `/admin/organization`, `/admin/areas`, `/admin/teams`, `/admin/meetings`, `/admin/attendance`, `/admin/volunteers`, `/admin/partners`, `/admin/committee` (legacy, preserved) | Officers (5 org perms); team_leader → teams+attendance |
| কনটেন্ট Content | `/admin/blog`, `/admin/faq`, `/admin/testimonials`, `/admin/media`, `/admin/media-coverage` | 🛡 staff (perm-gated) |
| মানুষ People | `/admin/users`, `/admin/roster`, `/admin/import`, `/admin/community` | 👑 users; 🛡 roster/import; moderators community |
| আর্থিক Finance | `/admin/donations`, `/admin/donation-methods` | finance.read |
| সিস্টেম System | `/admin/settings`, `/admin/seo`, `/admin/trash`, `/admin/broadcast`, `/admin/trust`, `/admin/reports` | Mixed 🛡/👑 per module |

**Entry rules (Phase 28):** navbar `/admin` link appears for staff roles **and**
for `teams.manage`/`attendance.manage` holders; `/admin` root redirects
signed-in non-staff perm-holders to `/admin/teams`; everyone else without
access sees the explicit access notice (never a blank page). Final authority
is always RLS/RPC — hidden menu items are UX only.
**Mobile:** AdminShell drawer + sticky module bar; public chrome suppressed
on all `/admin/*` routes.

## 3. Navigation surfaces (one feature, many doors — all preserved)

| Surface | Contents |
|---|---|
| Desktop top nav | Logo(home) · হোম · রক্ত ফিড · রক্তদাতা · রক্ত সম্প্রদায় · ক্যাম্পেইন · আমাদের সম্পর্কে · সেবা ▾ (26 services/4 categories + `/services` + `/match` footers) · search · bell · messages · admin (role-dependent) · account/dashboard or login + become-donor · red রক্ত লাগবে? CTA |
| Mobile bottom tabs | হোম · দাতা খুঁজুন · ＋ রক্ত লাগবে? (raised) · বিজ্ঞপ্তি (badge) · প্রোফাইল |
| MobileMenu (hamburger) | 3 groups: রক্ত সহায়তা (9) · দাতার জন্য (7) · সংগঠন (11) + messages/dashboard/login/become-donor |
| Footer | Organization, services, legal, contact clusters (full reachability) |
| DashboardShell | Member section doors incl. all org-module admin entries for perm holders |
| AdminShell sidebar | 8 groups above, role-filtered |
| Floating tools | SOS/chat/AI/back-to-top per route rules (`floating-routes.ts`, test-pinned) |
| Command palette ⌘K | Every service/page by search |

**Reachability invariant:** every public/member route above is reachable from
at least one global surface (nav, services, footer, mobile menu, or bottom
tabs) without knowing the URL. Admin routes are reachable via AdminShell for
their perm holders.
