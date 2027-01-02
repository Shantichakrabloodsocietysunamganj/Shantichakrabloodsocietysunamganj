# Phase 7 — Mobile Layout Blueprint

**Scope:** <1024px. This is the **priority** surface: most society members
reach the platform from a phone, often one-handed, sometimes on slow
networks. Desktop is specified in `DESKTOP_LAYOUT_BLUEPRINT.md`; shared
tokens in `UI_UX_DESIGN_SYSTEM.md`.
**Status key:** `LIVE` = in production today · `SPEC` = blueprint target ·
`PROTECTED` = must not be restructured.

---

## 1. Mobile frame

```
┌───────────────────────────────┐
│ HEADER (sticky)               │
│ [logo] শান্তিচক্র   [🔍] [▾]  │
├───────────────────────────────┤
│                               │
│  content: full-width cards,   │
│  16px gutters, single column  │
│                               │
│        ┌─────────────┐        │
│  FAB-ish AI assistant (float) │
├───────────────────────────────┤
│ BOTTOM TAB BAR (fixed)        │
│  হোম  দাতা  [＋ রক্ত লাগবে?]  │
│         বিজ্ঞপ্তি³  প্রোফাইল  │
└───────────────────────────────┘
```

### 1.1 Compact header `LIVE`

Society logo + name (tap → home) · search button (command palette, F-36) ·
hamburger opening the grouped `MobileMenu` directory (রক্ত সহায়তা · দাতার
জন্য · সংগঠন — every service, F-24). Slimmer than desktop bar; title text
uses `ui-base` semibold; header height 56px; safe-area padding on notched
phones.

### 1.2 Bottom tab bar `LIVE` — the primary mobile navigation

Five destinations, exactly as shipped:

| Slot | Tab | Target | Notes |
|---|---|---|---|
| 1 | হোম Home | `/` | `exact` match only |
| 2 | দাতা খুঁজুন Donors | `/donors` | Droplets icon |
| 3 | **রক্ত লাগবে?** (raised) | `/request-blood` | Blood-red raised center button — the emergency action, always thumb-reachable (F-01) |
| 4 | বিজ্ঞপ্তি Alerts | `/notifications` | Unread badge, 60s poll (F-89) |
| 5 | প্রোফাইল Profile | `/profile` → `/login` if signed out | Avatar/account (F-44/48) |

Active tab: brand color + top indicator + `aria-current`. The bar is
hidden on `/admin/*` (public chrome suppressed, `PublicChrome`) so admin
forms are never covered — this exception is `PROTECTED` behavior.

### 1.3 Content column rules `SPEC`

- Single column, 16px gutters; cards full-width with radius-lg.
- Feed column uncapped (screen width); no rails on mobile — right-rail
  widgets (Desktop §1.3) become inline cards interleaved in the home feed
  **after** the feed zone, never before critical content.
- Sticky elements limited to: header, filter bars on list pages, and the
  composer on `/community` (keyboard-safe: composer docks above the tab
  bar only while focused `SPEC` — Phase 31 finding: a permanently sticky
  composer risks keyboard overlap, so it stays in-flow at feed top).
- Minimum tap target 44px everywhere; bottom-nav labels always visible
  (never icon-only).

### 1.4 Emergency access `LIVE` (acceptance-critical)

From any public screen, ≤2 taps to help: raised center tab → request form;
header menu → `/emergency` numbers and `/sos` builder. The emergency
banner (F-68) renders under the header site-wide when activated by an
admin. AI assistant floating button (F-95) stays clear of the tab bar
(72px bottom offset).

### 1.5 Forms & dialogs on mobile `LIVE + SPEC`

- Forms: single column, 16px inputs (no iOS zoom), label-above fields,
  sticky footer action row where the form exceeds one screen (submit stays
  thumb-reachable) `SPEC` for long forms only (request-blood, become-donor).
- Dialogs become **bottom sheets** (radius top 22px, drag handle, Esc/back
  closes, focus trapped) — command palette, share sheets, confirmations.
- Camera/photo flows (certificate, uploads) use native capture via
  `/api/community-upload`, `/api/upload` (F-39/82).
- QR check-in (`/meetings/checkin`, F-67) is mobile-native by design:
  full-screen scanner affordance, large result state.

---

## 2. Page-by-page mobile layouts

### 2.1 Home `/` (F-23) `LIVE`

Emergency banner (if active) → feed-zone band: composer card → live
request cards → community preview → stats strip (2×2) → availability chips
(scroll-x) → urgent-requests inline card → services preview → featured
donors → campaigns → events → committee strip. Order mirrors desktop;
rails' content folds in *below* the feed zone.

### 2.2 Blood Feed `/requests` (F-02) `LIVE`

Title + filter button opening a bottom-sheet filter (group/area/status
chips, apply/clear) → `RequestCard` stack. Card anatomy compressed: header
row (group chip + urgency + time), patient context lines, hospital/area,
progress bar, action row (বিস্তারিত · শেয়ার). Identical card component to
home (Phase 31).

### 2.3 Request detail `/requests/[id]` (F-03/04/22) `LIVE`

Breadcrumb (compact, Phase 30d) → header card with stage tracker → sticky
action bar above tab bar: respond / call-via-flow / share. Timeline and
matching donors stacked below. Long pages keep the action bar visible —
responding is the point of the page.

### 2.4 Donors `/donors` (F-06) + roster (F-07) `LIVE`

Search field pinned under header, filter chips scroll-x, `DonorCard` list
rows (44px avatar w/ photo Phase 31, name, group chip, area, chevron).
Roster: same list, denser rows, export hidden behind admin only.

### 2.5 Donor profile `/donor/[id]` (F-08) `LIVE`

Cover (120px) → overlapping avatar → facts chips → primary button
যোগাযোগের অনুরোধ (full-width, sticky bottom above tab bar) `PROTECTED`
flow F-16 → history/achievements sections.

### 2.6 Community `/community` (F-37) + post (F-38) `LIVE`

Composer card at top → category chips → post cards (Feed Blueprint).
Post page: comments stack, reaction bar sticky at bottom of the *content*
(not above tab bar), comment input docked above tab bar while focused.

### 2.7 Campaigns `/campaigns` (F-20/21) `LIVE`

Card stack: date badge, title, venue, roster count, register button
(full-width when action available). Past campaigns in collapsed archive.

### 2.8 Content & org pages (F-24–35, F-60–68) `LIVE`

Article shell, single column; `/services` jump-nav becomes horizontal
chip scroll; `/committee` cards stack 1-up with photo-first layout
`PROTECTED` data.

### 2.9 Profile `/profile` (F-44/48/59) `LIVE`

Cover (30c) → avatar/name/role → blood-group + availability editor cards →
quick-action grid (Profile/Notifications/Messages/Request Blood parity
with dashboard, Phase 31) → donation history → privacy toggles.

### 2.10 Dashboard `/dashboard/*` (F-51–59) `LIVE`

`DashboardShell` collapses: profile summary card on top, section cards
stack (today's tasks, my requests, dues, campaigns, approvals), settings
grouped list. No horizontal scroll; tables (finance, members) become
labelled row-cards with key fields only, full detail on tap.

### 2.11 Admin `/admin/*` (F-69–88) `LIVE`

Public chrome (navbar/footer/bottom-nav/floating) suppressed. `AdminShell`
shows a sticky module bar (scroll-x chips of the 8 groups, Phase 30e) +
content cards. Tables → row-cards as §2.10. This is a **working shell**,
not a redesign: permissions and routes identical to desktop.

### 2.12 Auth & application forms (F-01/09/45/46/65) `LIVE`

Centered card, society mark, large inputs, single primary button;
`/request-blood` keeps the emergency phone link visible mid-form.

---

## 3. Mobile interaction flows

1. **Emergency request (≤2 taps):** center raised button → form (prefilled
   signed-in details) → confirm → tracking link + SOS share sheet.
2. **Find donor → contact:** দাতা tab → filter chips → card → profile →
   sticky contact button → F-16 flow `PROTECTED`.
3. **Respond to a feed request:** card → detail → sticky respond bar →
   confirmation toast (F-04) + matching-donor auto-alerts already fired
   server-side (Phase 32).
4. **Post:** composer → photo → category → publish → appears at top (F-39).
5. **Check notification:** badge → `/notifications` → deep link to the
   request/post/conversation (F-89).
6. **Meeting check-in:** `/meetings` → QR token scan → success state (F-67).

## 4. Mobile performance & resilience rules `SPEC`

- Images lazy-loaded with fixed aspect ratios (no layout shift); avatars
  via `SmartImage` fallbacks.
- Lists paginate/`load-more`; never infinite-scroll without a visible
  end state on slow networks.
- Offline banner (F-97) + cached last feed view (service worker) so a
  donor can still read a request during a network drop.
- All polling pauses on hidden tabs (existing pattern) to save battery/data.
