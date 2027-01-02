# Phase 6 — Facebook-Style UI/UX Mapping

**Baseline:** production `main` @ `23ddc60`. This document maps every existing
feature to the proposed Facebook-inspired interface. **Phase 30a–30e already
implemented most of this map** (see status column); items marked *Proposal*
require explicit approval before any implementation. Nothing here removes a
page — mapping changes placement/presentation only.

## 1. Proposed primary navigation vs current state

| Proposed destination | Target route | Current implementation | Status |
|---|---|---|---|
| Home / Blood Feed | `/` (feed zone) + `/requests` (full feed) | Desktop primary row: হোম · রক্ত ফিড · রক্তদাতা · রক্ত সম্প্রদায় · ক্যাম্পেইন · আমাদের সম্পর্কে; mobile bottom tab হোম | ✅ Live (30a/30b) |
| Find Blood Donors | `/donors` | Primary row "রক্তদাতা" + bottom-nav tab "দাতা খুঁজুন" | ✅ Live |
| Blood Requests | `/request-blood` (action) · `/requests` (list) | Red CTA "রক্ত লাগবে?" (desktop) + raised center bottom-nav button; list = Blood Feed | ✅ Live |
| Campaigns & Events | `/campaigns`, `/events` | Campaigns in primary row; Events in Services dropdown + MobileMenu + home section | ✅ Live |
| Services | `/services` + dropdown | "সেবা" dropdown (26 services, 4 categories) + `/services` hub w/ search & jump-nav | ✅ Live |
| Notifications | `/notifications` | Navbar bell + bottom-nav badge (unread count, 60s poll) | ✅ Live |
| Messages | `/messages` | Navbar badge + MobileMenu link + live incoming alert cards | ✅ Live (already existed) |
| My Profile | `/profile`, `/dashboard` | Bottom-nav profile tab (→`/login` signed-out), navbar account/dashboard | ✅ Live |
| Organization / Community | `/community`, `/about`, `/committee`, `/transparency`… | Community in primary row; org pages grouped in Services "সংগঠন" category, MobileMenu "সংগঠন" group, footer | ✅ Live |
| Admin Dashboard | `/admin/*` | Navbar admin link for staff + teams/attendance perm holders; AdminShell sidebar (8 groups) + mobile drawer | ✅ Live (30e polish) |

## 2. Feature → new location map (preservation contract)

| Feature (Inventory ID) | Current route | Facebook-style location | Workflow change? | Backend change? | Status |
|---|---|---|---|---|---|
| Blood request form (F-01) | `/request-blood` | Red CTA everywhere + bottom-nav center button | None | None | ✅ Done |
| Request feed (F-02) | `/requests` | "Blood Feed" primary tab; home feed zone preview | None (label only) | None | ✅ Done |
| Request detail (F-03) | `/requests/[id]` | Feed post detail w/ breadcrumb trail | Presentation: breadcrumbs added | None | ✅ Done (30d) |
| Donor search (F-06) | `/donors` | "Find Donors" tab | None | None | ✅ Live before |
| Donor profile (F-08) | `/donor/[id]` | Member profile header (cover/avatar/badges) + breadcrumbs | Presentation | None | ✅ Done (30d) |
| Donor registration (F-09) | `/become-donor` | Navbar CTA + Services → donor services | None | None | ✅ Live |
| Compatibility / Guide / Eligibility (F-11–13) | same | Services → "রক্তদাতা সেবা" + "স্মার্ট টুলস" | Grouping only | None | ✅ Live |
| SOS (F-15) | `/sos` | Services → emergency + floating actions | None | None | ✅ Live |
| Phone reveal (F-16) | `/donor-contact`, `/reveal/[token]` | Donor profile action (privacy flow unchanged) | **Must not change flow** | None | 🔒 Protected |
| Certificates (F-18) | `/certificate`, `/verify/[token]` | Donor profile + dashboard surfaces | None | None | ✅ Live |
| Campaigns (F-20/21) | `/campaigns` | Primary tab + home campaign band | Elevation only | None | ✅ Done (30a) |
| Home (F-23) | `/` | Feed-first: composer → live requests → community → stats → services/donors/events/committee | Ordering already feed-first; 30b band grouping | None | ✅ Done (30b) |
| Services hub (F-24) | `/services` | "All Services" directory w/ categories, search, jump-nav | None needed | None | ✅ Verified (30e) |
| Community (F-37–40) | `/community` | Primary tab + home preview cards | None | None | ✅ Live |
| Messages (F-41/42) | `/messages` | Navbar/MobileMenu entry + live alert cards | None | None | ✅ Live |
| Member profile (F-44/48) | `/profile` | FB-style profile header w/ cover band | Presentation | None | ✅ Done (30c) |
| Dashboard (F-52–59) | `/dashboard/*` | "My Profile" ecosystem (shell + cards) | None | None | ✅ Live |
| Committee (F-60) | `/committee` | Organization group + home section | None | None | 🔒 Protected (photos/data) |
| Transparency (F-62) | `/transparency` | Organization group | None | None | ✅ Live |
| Volunteer (F-65) | `/volunteer` | Services → সংগঠন; MobileMenu org group | None | None | ✅ Live |
| Meetings/check-in (F-66/67) | `/meetings` | Organization surfaces | None | None | ✅ Live |
| Admin (F-69–88) | `/admin/*` (33) | AdminShell sidebar groups; mobile sticky module bar | Visual polish only | None | ✅ Done (30e) |
| Notifications (F-89/92) | `/notifications`, settings push card | Bell + bottom-nav badge; settings opt-in | None | None | ✅ Live; device opt-in pending user |
| AI assistant (F-95) | Floating widget | Floating tool (unchanged) | None | None | ✅ Live |

🔒 = special-protection features (see `REDESIGN_RISK_REPORT.md`): phone-reveal
privacy flow and committee people/photos must not be restructured without a
dedicated, separately-approved plan.

## 3. Mobile navigation audit

Current mobile pattern (already Facebook-aligned, verified live):

- **Bottom tab bar (5):** হোম · দাতা খুঁজুন · raised red "রক্ত লাগবে?" (center,
  opens `/request-blood`) · বিজ্ঞপ্তি w/ unread badge · প্রোফাইল (→`/login` when
  signed out). Active = brand color + top indicator bar + `aria-current`.
- **Hamburger `MobileMenu`:** grouped directory — রক্ত সহায়তা (blood support) ·
  দাতার জন্য (for donors) · সংগঠন (the society) — every service reachable.
- **Admin exception:** public chrome (navbar/footer/bottom-nav/floating) is
  suppressed on `/admin/*` (`PublicChrome`) so forms are never covered.
- Every bottom-nav and menu destination is an existing route — no dead ends.

## 4. Remaining polish proposals (require approval — NOT implemented)

| # | Proposal | Value | Risk |
|---|---|---|---|
| P-1 | Unify `/requests` list cards with home `RequestCard` density | Visual consistency of the Blood Feed | Low (presentation) |
| P-2 | Donor card → profile-page visual parity (cover strip on directory cards) | Members feel like people, not rows | Low |
| P-3 | `/dashboard` header quick-actions mirror bottom-nav profile tab | One-tap coherence mobile↔desktop | Low |
| P-4 | Community composer also on `/community` sticky top | Posting closer to feed context | Low–Med (already exists in feed header area — verify before building) |
| P-5 | Real-device push confirmation (user phone opt-in) | Completes F-50/F-92 proof | None (user action) |
| P-6 | Email/SMS delivery when credentials arrive | Completes F-93/F-94 | Medium (new integration; flags already honest) |

## 5. Non-goals (explicit)

- No route removals, renames without 308 redirects, or "simplified social
  clone" replacements.
- No schema/RPC/auth changes as part of mapping.
- No dummy data, placeholder pages, or unfinished buttons.
