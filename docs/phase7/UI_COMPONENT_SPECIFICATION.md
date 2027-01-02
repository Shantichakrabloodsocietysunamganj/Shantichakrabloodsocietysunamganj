# Phase 7 — UI Component Specification

**Purpose:** The build contract for shared components. Each entry gives
anatomy, variants, states, responsive behavior and accessibility rules,
and maps to the existing production component where one exists.
**Status key:** `LIVE` = component exists in production · `SPEC` = to be
built/standardized in an approved slice · `PROTECTED` = behavior fixed.

Tokens referenced below are defined in `UI_UX_DESIGN_SYSTEM.md`.

---

## 1. Primitives `LIVE`

### 1.1 Button
Variants: primary (brand-600) · emergency (blood-500) · secondary
(surface-2+border) · ghost · destructive (blood tint). Heights: sm 36 /
md 44 / lg 48 (emergency actions lg only). Radius-md. States: hover lift
(desktop), active press, `focus-visible` ring, disabled 40%,
loading = spinner + frozen label. Icon+label gap 8px; icon 20px.
Rule: one primary/emergency button per view region.

### 1.2 Input / Select / Textarea / Switch / Checkbox
Label above (`ui-sm` semibold) → control → helper/error line. Control:
surface bg, 1px line, radius-md, 16px text, h-11+. Focus: brand ring +
line-strong. Error: blood border + message (`aria-describedby`,
`aria-invalid`). Switch used for toggles (availability, consent F-53,
notification prefs F-49) with label text always visible.

### 1.3 Chip / Badge
Group chip: display font bold, tint bg — blood groups always this
component. Status chips: success/warning tint + icon + text (never color
alone). Count badge: blood-500 circle on bell/tab icons, capped "৯৯+".

### 1.4 Avatar
Sizes 32/44/64/96. Photo via `SmartImage`; fallback = tint tile + initials
(display font, first letters of name words). Verified tick overlays
bottom-right when `is_verified`. Never stretch — `object-cover` center.

### 1.5 Skeleton
Geometry-matching placeholders (card, row, avatar-circle) in surface-2
with pulse; respects `prefers-reduced-motion` (static). Every async list
ships one: feed, donors, requests, notifications, dashboard cards.

### 1.6 Toast `LIVE`
Bottom-center (above mobile tab bar), surface bg, icon by type
(success/error/info), 4s auto-dismiss, action slot (Undo/View) used for
post/navigate confirmations. Errors persist until dismissed.

### 1.7 Dialog / Bottom sheet `LIVE + SPEC`
Desktop: centered modal, radius-lg, shadow-sheet, overlay blur-2.
Mobile: bottom sheet variant (top radius 22px, drag handle) — **all**
mobile dialogs use the sheet form `SPEC`. Focus trap, Esc close, return
focus to trigger, labelled by title.

### 1.8 Empty state `SPEC` (pattern LIVE in part)
Centered stack: Lucide icon 32px ink-3 → `ui-base` message (BN) → optional
single action button. One per list surface; copy lives in the i18n dict
(both directions — BN literal + EN entry required by coverage tests).

### 1.9 Segmented tabs / filter chips
Scroll-x chip row (mobile) / inline chips (desktop). Active = brand fill
or underline + `aria-pressed`/`aria-current`. Used by: feed categories,
donor filters, admin module bar.

---

## 2. Navigation components

### 2.1 TopBar (`Navbar`) `LIVE`
Anatomy §1.1 Desktop Blueprint. Mega-menu: 46rem panel, 4 category
columns of service links, closes on Esc/outside click, arrow-key navigable.
Sticky with hairline border; gains shadow on scroll.

### 2.2 BottomNav `LIVE`
5 slots (§1.2 Mobile Blueprint). Raised center = emergency button
(blood-500, 56px circle, -mt lift, label under). Badge on alerts slot.
Hidden on `/admin/*` (PublicChrome) `PROTECTED`.

### 2.3 MobileMenu `LIVE`
Full-height sheet from right; grouped directory (রক্ত সহায়তা · দাতার জন্য ·
সংগঠন); footer = language/theme/account. Max content width 85vw.

### 2.4 CommandPalette `LIVE`
Centered dialog (sheet on mobile), input authed-focus, fuzzy list over
pages+services (F-24/96), keyboard ↑↓/Enter/Esc, recent-first ordering.

### 2.5 BreadcrumbList `LIVE` (30d)
Sync core component: visible trail + JSON-LD from one `items` array.
Async `Breadcrumbs` wrapper kept for server pages. Rule: trail items are
real links; current page is `aria-current`, not a link.

### 2.6 DashboardShell `LIVE`
Desktop: sidebar (profile card + quick-action grid Phase 31 + nav list).
Mobile: summary card + stacked module cards. Permission-filtered nav
(never renders forbidden items); guards live server-side.

### 2.7 AdminShell `LIVE` (+ header pattern `SPEC`)
8-group sidebar / sticky mobile module bar (30e). Spec addition: standard
page header inside content (title + one primary action + meta line) —
pages adopt it incrementally; no route/guard changes.

---

## 3. Domain cards

### 3.1 RequestCard `LIVE`
Anatomy: Feed Blueprint §4 (rich variant). Compact variant (rail widget
`SPEC`): group chip + units + area + time, tap → detail; no action row.
Progress bar = fulfilled/requested units. Emergency tier adds Siren icon +
blood tint border-left.

### 3.2 DonorCard `LIVE` (31)
Avatar photo-or-initials (44px) + name + verified tick + group chip +
area + availability dot. Whole card is the link to `/donor/[id]`. Phone
field **does not exist** in props `PROTECTED`.

### 3.3 Community post card `LIVE` (in `CommunityFeed`)
Header (avatar, name, category chip, time, overflow) → text (clamp) →
media → action row (react counts, comment count, share, save). System/
digest variant swaps avatar+name for society identity (F-40).

### 3.4 Composer `LIVE` (in `CommunityFeed`)
Collapsed: avatar + placeholder bar. Expanded: textarea, category chips,
photo attach, post/cancel. Mobile: expands in-flow (never sticky over
keyboard — Phase 31 decision).

### 3.5 CampaignCard `LIVE`
Date badge + title + venue/time + roster progress + register/registered
state button (F-21). Past variant = muted, no button.

### 3.6 ProfileHeader `LIVE`
Cover (optional, h-32/h-40) + avatar overlap + name/verified/role + fact
chips + primary action slot. Own mode adds edit buttons (F-44); public
mode adds contact button (F-16 entry) for donors.

### 3.7 NotificationRow `LIVE`
Icon by type + unread dot + title + body clamp + time; tap → deep link +
mark read. Matching-alert types (Phase 32) render with blood-group chip.

### 3.8 StatCard / AvailabilityChip `LIVE`
Big display numeral (Latin font) + BN label; group chip shows count,
zero-state muted (still tappable → filtered donors).

### 3.9 RailWidget `SPEC`
Desktop right-rail container: surface card, title-sm header + "সব দেখুন"
ghost link, 2–3 summary rows, auto-collapse when empty. Rows reuse
§3.1-compact/§3.5-mini anatomies; no actions duplicate canonical pages.

### 3.10 RequesterCard `LIVE`
Requester identity block on detail pages: avatar/initials, role, area —
no phone rendering (`PROTECTED`, same rule as §3.2).

---

## 4. Feedback & system components

| Component | Spec | Status |
|---|---|---|
| `PushToggle` | Settings card row: device name, subscribe/unsubscribe switch, honest "not supported" state | LIVE (F-50) |
| EmergencyBanner | Blood-tint strip under header, admin-controlled text (F-68), dismiss per session | LIVE |
| OfflineBanner | Appears on `offline` event; cached feed note (F-97) | LIVE |
| AiAssistant widget | Floating button (above tab bar offset), panel w/ quick replies + voice (F-95) | LIVE |
| CookieConsent | Bottom card, granular toggles, footer re-open (F-100) | LIVE |
| StageTracker | Horizontal steps on request detail (F-05): done=success check, current=pulse dot, future=muted | LIVE |
| QrCheckin | Full-screen scanner/result states, big type (F-67) | LIVE |
| CertificateView | Printable A4-styled card + verify state (F-18) | LIVE |

---

## 5. Accessibility contract (every component) `LIVE`

- Interactive ≥44px; visible focus ring; keyboard operable (menus/dialogs
  arrow+Esc patterns).
- Icon-only controls carry BN+EN accessible labels (i18n-coverage gated).
- Status conveyed by icon+text, never color alone.
- Images: meaningful alt or `alt=""` decorative; avatars get name label.
- Motion respects `prefers-reduced-motion`; no autoplay media.
- New literals must exist in **both** dictionaries — enforced by the
  i18n-coverage + migration test suites that gate every PR.

## 6. Component → feature traceability (abridged)

| Component | Serves features |
|---|---|
| RequestCard / StageTracker | F-01–05, F-15, F-22 |
| DonorCard / ProfileHeader | F-06–10, F-16 entry, F-18/19 |
| Composer / post card | F-37–40, F-43 |
| NotificationRow / PushToggle | F-42, F-49/50, F-89–94 |
| RailWidget | F-02, F-10, F-14, F-20 summaries |
| DashboardShell/AdminShell | F-51–59 / F-69–88 |
| CommandPalette | F-24, F-36, F-96 |
| AiAssistant / OfflineBanner | F-95, F-97 |
