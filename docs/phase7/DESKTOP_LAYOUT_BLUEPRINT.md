# Phase 7 — Desktop Layout Blueprint

**Scope:** ≥1024px. Mobile is specified in `MOBILE_LAYOUT_BLUEPRINT.md`;
shared tokens in `UI_UX_DESIGN_SYSTEM.md`; feature preservation in
`EXISTING_FEATURE_INTEGRATION_MAP.md`.
**Status key:** `LIVE` = in production today · `SPEC` = blueprint target ·
`PROTECTED` = must not be restructured.

---

## 1. The desktop frame (wide, ≥1280px)

```
┌──────────────────────────────────────────────────────────────────────┐
│ TOP BAR (sticky, surface, hairline bottom border)                    │
│ [Logo শান্তিচক্র]  হোম রক্ত ফিড রক্তদাতা সম্প্রদায় ক্যাম্পেইন সম্পর্কে │
│        [🔍 Search ⌘K] [সেবা ▾] [🔔³] [✉] [avatar ▾] [রক্ত লাগবে?]   │
├────────────┬──────────────────────────────────┬──────────────────────┤
│ LEFT RAIL  │ CENTER COLUMN (≤680px)           │ RIGHT RAIL (320px)   │
│ 260px      │                                  │                      │
│            │  ┌────────────────────────────┐  │ ┌──────────────────┐ │
│ profile    │  │ Composer / page header     │  │ │ জরুরি অনুরোধ      │ │
│ mini-card  │  └────────────────────────────┘  │ │ (top 3 urgent)   │ │
│            │  ┌────────────────────────────┐  │ └──────────────────┘ │
│ my nav     │  │ Feed cards / page body     │  │ ┌──────────────────┐ │
│ shortcuts  │  │                            │  │ │ ক্যাম্পেইন        │ │
│            │  └────────────────────────────┘  │ └──────────────────┘ │
│ quick      │  ┌────────────────────────────┐  │ ┌──────────────────┐ │
│ actions    │  │ …                          │  │ │ গ্রুপ প্রাপ্যতা   │ │
│            │  └────────────────────────────┘  │ └──────────────────┘ │
│ org links  │                                  │ ┌──────────────────┐ │
│            │                                  │ │ জরুরি যোগাযোগ    │ │
│            │                                  │ └──────────────────┘ │
├────────────┴──────────────────────────────────┴──────────────────────┤
│ FOOTER (org info · link columns · newsletter · legal · lang/theme)   │
└──────────────────────────────────────────────────────────────────────┘
Floating: AI assistant button (bottom-right) · emergency banner slot under top bar
```

### 1.1 Top bar `LIVE`

Left→right, in order: society logo+name → **primary links** (হোম `/` ·
রক্ত ফিড `/requests` · রক্তদাতা `/donors` · রক্ত সম্প্রদায় `/community` ·
ক্যাম্পেইন `/campaigns` · আমাদের সম্পর্কে `/about`, Phase 30a) → search
button opening the command palette (F-36, ⌘K) → **সেবা mega-menu**
(26 services, 4 categories, F-24) → notification bell w/ unread badge
(F-89) → messages shortcut w/ badge (F-41/42) → account avatar menu
(profile, dashboard, settings, admin if staff, logout) → red CTA
**রক্ত লাগবে?** → `/request-blood` (F-01). Language toggle (BN/EN, F-98)
and theme toggle (F-99) sit in the account row's utility cluster.

Registration CTA for signed-out visitors replaces the avatar menu:
`লগইন` ghost + `যোগ দিন` primary.

### 1.2 Left rail `SPEC` (dashboard version `LIVE`)

- **Signed-in profile mini-card:** avatar/cover thumb, name, role chip,
  blood group; click → `/profile`.
- **My shortcuts:** প্রোফাইল · বিজ্ঞপ্তি · বার্তা · রক্তের অনুরোধ করুন ·
  আমার ড্যাশবোর্ড — the same quick actions shipped in the dashboard shell
  (Phase 31, F-52) generalized to every public page.
- **Organization quick links:** কমিটি · স্বচ্ছতা · সভা · যোগাযোগ (F-60/62/66/34).
- Signed-out state: mini-card becomes "আপনিও রক্তদাতা হোন" → `/become-donor`,
  `/register`.

Data: `profiles` + `donors` for the signed-in user only. No new queries for
signed-out visitors.

### 1.3 Right rail `SPEC` (all data sources already exist)

Stacked widget cards, each linking to its full page:

| Widget | Content | Source | Full page |
|---|---|---|---|
| জরুরি রক্তের অনুরোধ | Top 3 open urgent requests: group chip, units, hospital, upazila, needed-by | `public_blood_requests` view (F-02) | `/requests` |
| আসন্ন ক্যাম্পেইন | Next 2 campaigns: date, venue, register CTA | `public_blood_campaigns` (F-20) | `/campaigns` |
| গ্রুপ অনুযায়ী প্রাপ্যতা | 8 blood-group chips with available counts | `donors` aggregates (F-10) | `/donors` |
| জরুরি যোগাযোগ | 2–3 emergency numbers + SOS builder link | `site_settings` (F-14/68) | `/emergency`, `/sos` |
| সংস্থা তথ্য | Short about + transparency link | static + `site_settings` (F-61/62) | `/about` |

Widgets are **read-only summaries** — every action leads to the canonical
page so no workflow forks. When a source is empty the widget collapses
entirely (no placeholder boxes).

### 1.4 Footer `LIVE`

Four columns: society identity + emergency banner echo; রক্ত সেবা links
(request, feed, donors, compatibility, eligibility, guide); সংগঠন links
(about, committee, transparency, meetings, organizations, contact);
সেবা/legal (services, privacy, terms, FAQ). Bottom row: newsletter form
(F-33), language/theme toggles, copyright. Every public route is reachable
from footer or top chrome — nothing exists only in a dropdown graveyard.

### 1.5 Between 1024–1279px `SPEC`

Top bar unchanged; left rail hidden (its shortcuts remain in the account
menu); right rail hidden; center column widens to ≤820px. No content is
lost — rails are shortcuts, never sole holders of a feature.

---

## 2. Page-by-page desktop layouts

### 2.1 Home `/` (F-23) `LIVE`

Center column: feed-zone band (composer → live request cards → community
preview cards, Phase 30b) → stats strip → blood-group availability →
services preview → featured donors (photo cards, Phase 31) → campaigns →
events → committee strip. Hero/emergency banner (F-68) renders above the
feed only when an admin banner is active.

### 2.2 Blood Feed `/requests` (F-02) `LIVE`

Header + filter bar (group · area · status) → `RequestCard` stack (same
card as home, Phase 31 verification). `/blood-seekers` 308-redirects here
preserving query filters. Right rail (wide) shows availability widget.

### 2.3 Request detail `/requests/[id]` (F-03) `LIVE`

BreadcrumbList trail (Phase 30d) → post-style header card (group, units,
hospital, needed-by, progress stage tracker) → action row (respond,
share/SOS, track) → timeline of `blood_request_events` → matching donors
card (`get_matching_donors`, F-22, members/staff see ranked list) →
requester card. Actions are the same components as the live page.

### 2.4 Donors `/donors` (F-06) + roster `/donors-roster` (F-07) `LIVE`

Search + filters (group, district/upazila, availability) → `DonorCard`
grid (photo/initials avatar, group chip, area, "প্রোফাইল দেখুন"; phone
never rendered). Roster keeps its full-listing form for bulk browsing.

### 2.5 Public donor profile `/donor/[id]` (F-08) `LIVE`

Cover band (30d breadcrumbs above) → avatar + name + verified badge →
group/area/availability chips → verified donation history + achievements
(F-18/19) → primary action **যোগাযোগের অনুরোধ** opening the protected
phone-reveal flow (F-16) `PROTECTED` — the flow itself is never redesigned,
only its entry button placement.

### 2.6 Community `/community` (F-37) + post `/community/[id]` (F-38) `LIVE`

Composer at feed top, category filter chips (needs/stories/announcements/
emergency), post cards (see Feed Blueprint). Post page: comments,
reactions, share, save, report menu.

### 2.7 Campaigns `/campaigns` (F-20) `LIVE`

Active/upcoming cards with schedule, venue map-link, roster count,
register button (F-21). Past campaigns collapse into an archive section —
data preserved, visually subordinate.

### 2.8 Content pages (F-24–35) `LIVE`

`/services` directory (search + category jump-nav + 26 service cards) is
the canonical "all services" page; `/match` wizard, `/blog`, `/faq`
(accordion), `/awareness`, `/events`, `/gallery`, `/media`, `/impact`,
`/contact`, `/privacy`, `/terms` all use the standard article shell:
breadcrumb → title → body → related-service cards → footer. No layout
experimentation needed; consistency is the feature.

### 2.9 Organization (F-60–68) `LIVE`

`/committee` showcase (22 members, photos) `PROTECTED` presentation —
people/photos/data verbatim. `/transparency` public finance tables,
`/organizations` partner profiles, `/meetings` + `/meetings/checkin` QR
flow, `/about`, `/emergency`, `/compatibility`, `/guide`, `/eligibility`
use the article shell with service cross-links.

### 2.10 Member dashboard `/dashboard/*` (F-51–59) `LIVE`

`DashboardShell` sidebar (profile card + quick actions Phase 31 + nav) +
content area. Sections: home digest, approvals, donors & consent,
campaigns, billing/dues + receipts, finance view, members directory,
invitations, settings (notification prefs F-49, push toggle F-50,
permission center F-51). Mobile becomes top-summary + card stack (Mobile
Blueprint §3.5).

### 2.11 Admin `/admin/*` (F-69–88, 33 pages) `PROTECTED presentation-light`

`AdminShell`: left icon+label sidebar in the 8 existing groups
(Overview · Blood services · Campaigns · Organization · Content · People ·
Finance · System), sticky mobile module bar (Phase 30e). **No route,
permission or workflow changes** — blueprint adds only: consistent page
header pattern (title + primary action + last-updated) and the summary
cards already used on `/admin`. Legacy pages `/admin/committee`,
`/admin/events` keep working exactly as-is (Q-6 decision still open).

### 2.12 Forms & auth (F-01/09/45/46/47/65) `LIVE`

Centered single column ≤640px, society header, error summary region,
emergency help link pinned in footer of the form card. `/request-blood`,
`/become-donor`, `/volunteer`, `/donor-contact`, `/login`, `/register`,
`/forgot-password`, `/reset-password`, `/invite/[token]`.

---

## 3. Key interaction flows (desktop)

1. **Find a donor:** donors tab → filter → card → profile → যোগাযোগের
   অনুরোধ → F-16 flow (officer verifies → one-time reveal link). Phone
   number never appears in any layout.
2. **Respond to a request:** feed card → detail → "আমি রক্ত দিতে পারব"
   (member) → response recorded → requester notified (F-04/F-89).
3. **Create a request:** red CTA → form → confirmation with track link +
   SOS share (F-15/17); matching donors auto-notified (Phase 32).
4. **Post to community:** composer (photo attach) → post appears at feed
   top with `public_community_posts` projection (F-37/39).
5. **Join a campaign:** card → register (F-21) → appears in
   `/dashboard/campaigns`.
6. **Verify a certificate:** `/certificate` token input or `/verify/[token]`
   deep link → verified/expired state (F-18).
