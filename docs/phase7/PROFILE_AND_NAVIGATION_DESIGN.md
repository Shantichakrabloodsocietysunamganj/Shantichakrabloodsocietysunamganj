# Phase 7 — Profile & Navigation Design

**Purpose:** One profile pattern that serves every kind of person in the
society, and one navigation model with exactly three chromes (public
desktop, public mobile, admin) — no fourth, hidden pattern.
**Status key:** `LIVE` = in production · `SPEC` = blueprint target ·
`PROTECTED` = must not be restructured.

---

## 1. Unified profile pattern

Facebook's lesson applied here: **cover + avatar + facts + tabs**, with the
content changing by person-type, never the skeleton.

```
┌──────────────────────────────────────────────┐
│ cover band (optional photo)                  │
│ (avatar overlapping) Name ✓verified [role]   │
│ blood group chip · area · member since       │
│ availability · donation count · badges       │
│ [প্রোফাইল] [দান] [অর্জন] [ক্যাম্পেইন] […]    │
├──────────────────────────────────────────────┤
│ tab content (cards)                          │
└──────────────────────────────────────────────┘
```

### 1.1 Header block (all person types) `LIVE`

Cover photo when present (`profile.cover_url`, Phase 30c) → avatar (photo
or initials) → name → verified badge when `donors.is_verified` → role chip
(member/staff/committee) → fact chips: blood group (donors), district/
upazila, joined date, availability status. BreadcrumbList above the cover
on public profiles (Phase 30d).

### 1.2 Person-type modules

| Module | Donor (F-08) | Volunteer (F-65/75) | Member (F-48) | Committee (F-60) `PROTECTED` | Admin/staff |
|---|---|---|---|---|---|
| Header facts | group, area, availability | area, team | role, joined | committee role (verbatim Bangla), photo | role + permissions summary |
| Verified history | donations list, achievements (F-18/19) | campaign participations | own donation records (F-59) | — (showcase only) | activity (F-69) |
| Primary action | যোগাযোগের অনুরোধ → F-16 `PROTECTED` | join team / campaigns | edit profile (F-44) | none (display) | admin link |
| Privacy | consent-gated fields (F-53) | officer-visible | public subset only | data preserved verbatim | role-gated |

The **own-profile** view (`/profile`, F-44/48) adds edit affordances:
cover/avatar upload, bio, blood-group visibility, contact preferences,
consent toggles (F-53), notification preferences shortcut (F-49), push
toggle (F-50). The **public** view (`/donor/[id]`) is the same shell with
editing removed — one component family, two audience modes.

### 1.3 Privacy guarantees `PROTECTED`

- Phone number is **never** a profile field displayed anywhere; it exists
  only behind F-16.
- Visibility follows existing consent columns; the blueprint invents no
  new exposure.
- Committee members (22 rows, photos, Bangla role titles) render verbatim;
  admin editing stays on the legacy-preserved page (F-74, Q-6 open).
- Block/report entry points live in the header overflow menu (F-43).

## 2. Navigation model

### 2.1 Public desktop `LIVE` (30a)

Top bar primary row — হোম · রক্ত ফিড · রক্তদাতা · রক্ত সম্প্রদায় ·
ক্যাম্পেইন · আমাদের সম্পর্কে — plus search ⌘K (F-36), সেবা mega-menu
(F-24), bell (F-89), messages (F-41), account menu, red CTA. Left/right
rails per Desktop Blueprint are shortcuts layered onto this bar, never
replacements for it.

### 2.2 Public mobile `LIVE`

Bottom tab bar (5 slots, raised emergency center) + grouped hamburger
directory + compact header. Full spec: Mobile Blueprint §1.1–1.2.

### 2.3 Member dashboard `LIVE`

`DashboardShell` sidebar on desktop / stacked cards on mobile. Modules:
home digest + quick actions (Phase 31), profile, donors & consent,
campaigns, dues & receipts, finance (perm-gated), members, approvals,
invitations, settings (notification prefs, push, permission center,
2FA). Every F-51–59 feature keeps its current route.

### 2.4 Admin `PROTECTED shell, SPEC polish`

`AdminShell` sidebar, 8 groups (সারসংক্ষেপ · রক্ত সেবা · ক্যাম্পেইন ·
সংগঠন · ক্যাম্পেইন… full list in Routes Map §2), sticky mobile module bar
(30e). Blueprint adds only a consistent page-header pattern; routes,
guards and permissions are untouched. Public chrome is suppressed on
`/admin/*` — exception preserved.

### 2.5 Breadcrumbs `LIVE` (30d)

`BreadcrumbList` (visible trail + JSON-LD from one array) on detail pages:
donor, request, blog, organization. Depth ≤3 levels; always links to real
ancestor routes (no dead crumbs).

### 2.6 Footer directory `LIVE`

Footer columns mirror the services mega-menu categories so deep pages are
reachable three ways (top chrome, menu, footer). Search (⌘K) is the fourth
way. No feature depends on a single door.

## 3. Role-based visibility matrix

| Surface | Visitor | Member | Donor member | Officer/staff | Admin tier |
|---|---|---|---|---|---|
| Feed, donors, campaigns | view | view + post/respond | + available toggle | manage | manage |
| Phone reveal (F-16) | request | request | subject | approve | approve |
| Dashboard | — | own modules | + donors/consent | + approvals | + invitations/seats |
| Admin shell | — | — | — | perm-gated groups | all groups |
| Finance | transparency view | dues own | — | finance.read | all |
| Committee data | view | view | view | — | edit (legacy page F-74) |

Rules: hidden ≠ removed — perm-gated nav items simply don't render (current
behavior); direct URL access is denied server-side by existing guards
(`PAGE_GUARD`, RLS, RPC checks). The blueprint changes no guard.

## 4. Search & wayfinding (F-36/96)

Command palette (⌘K / header search) fuzzy-matches pages + 26 services —
the universal escape hatch for non-technical users who can't find a buried
link. Services hub (`/services`) remains the visual directory. Both index
the same `data/services.ts` source; blueprint rule: **if it exists, it is
in the palette and in the hub.**

## 5. Interaction flows

### 5.1 New visitor → donor (F-09)
Landing → "রক্তদাতা হোন" → `/become-donor` → pending → officer approves
(F-71) → appears in directory with consent defaults → profile live (F-08).

### 5.2 Member daily loop (F-42/52/89)
Badge → notifications (matching alerts Phase 32 first) → respond (F-04) →
dashboard digest shows today's tasks → messages (F-41).

### 5.3 Officer loop (F-69–88)
Admin overview → triage counts (requests, phone reveals F-86, donations
F-87, reports F-80) → work queues → activity log entry.

### 5.4 Committee showcase (F-60)
`/committee` → member card → public detail as-is. No interaction flow is
added to committee data in this blueprint `PROTECTED`.
