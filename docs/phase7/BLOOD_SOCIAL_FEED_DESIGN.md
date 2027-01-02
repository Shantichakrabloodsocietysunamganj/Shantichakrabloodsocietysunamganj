# Phase 7 — Blood Social Feed Design

**Purpose:** One unified, Facebook-familiar feed where blood-donation
activity — not personal social noise — is the content. Built entirely on
existing data (no new post types invented, no existing types dropped).
**Status key:** `LIVE` = in production · `SPEC` = blueprint target.

---

## 1. Feed philosophy

The feed answers one question: *"Is there a life I can help right now, and
what good happened recently?"* Ordering principle: **open blood requests
first (urgency + recency), then community life, then organizational
updates.** Everything is a card in one column; the type is expressed by a
small category chip + icon, never by a separate page.

## 2. Feed items (all `LIVE` data sources)

| # | Item type | Source | Chip/icon | Primary action |
|---|---|---|---|---|
| 1 | Blood request (open) | `public_blood_requests` → `RequestCard` (F-02) | Group · red/escalates if emergency | বিস্তারিত → `/requests/[id]` |
| 2 | Donation completion digest | System auto-post from verified `donations` (F-40) | 🏅 via Lucide `Award` | View donor profile |
| 3 | Campaign announcement | `public_blood_campaigns` (F-20) | `CalendarPlus` | Register (F-21) |
| 4 | Organization announcement | `community_posts` category=announcement (F-37) | `Megaphone` | Read / react |
| 5 | Volunteer activity | Campaign participation / org posts (F-21/75) | `Users` | View campaign |
| 6 | Awareness post | `community_posts` category=awareness + `/awareness` (F-26) | `HeartHandshake` | Read |
| 7 | Member story / need post | `community_posts` (F-37) | `MessageCircle` | Comment / react (F-38) |
| 8 | Emergency blood appeal | `community_posts` category=emergency (F-37) | `Siren` | Open request |
| 9 | Fulfilled request update | Request stage tracker (F-05) | `CheckCircle2` | View detail timeline |

Anonymous/system items (2) render with the society identity — never a fake
person. No item type is ever rendered without its data source existing.

## 3. Where the feed lives

| Surface | Composition | Status |
|---|---|---|
| Home `/` feed zone | Composer → live requests → community preview, one `--surface-2` band | `LIVE` (30b) |
| `/requests` Blood Feed | Requests only + filters (canonical request list) | `LIVE` |
| `/community` | Community posts only + category chips + composer | `LIVE` |
| Desktop right rail | Top-3 urgent requests widget (summary → canonical page) | `SPEC` (Desktop Blueprint §1.3) |

The home feed **previews**; canonical pages **complete**. No workflow
exists only inside the home preview.

## 4. Post/card anatomy (shared spec)

```
┌────────────────────────────────────────────┐
│ [avatar] Name ............ [chip: type]  ⋯ │
│          role/area · ২ ঘণ্টা আগে           │
│ ────────────────────────────────────────── │
│ Title / question (title-sm, semibold)      │
│ Body text (ui-base, clamped 3–4 lines)     │
│ ┌──────── media (optional, 16:9) ────────┐ │
│ └────────────────────────────────────────┘ │
│ Facts row: group chip · units · hospital  │
│            · upazila · needed-by · progress│
│ ────────────────────────────────────────── │
│ [বিস্তারিত] [শেয়ার]        [প্রতিক্রিয়া]  │
└────────────────────────────────────────────┘
```

Rules:

- **Header:** avatar (photo or initials fallback), display name or society
  name, role/area line, relative timestamp (with exact date on hover/tap),
  category chip, overflow menu (save, report, block — F-38/43).
- **Facts row (requests only):** blood group chip is the visual anchor;
  units, hospital, upazila, needed-by date, fulfillment progress bar.
- **Actions row:** exactly 2–3 text+icon actions; primary action filled on
  requests (respond/view), ghost elsewhere. Reaction counts use the
  existing reaction set (F-38); shares open the OS share sheet + SOS
  builder for requests (F-15).
- **Media:** `SmartImage`, fixed aspect, lazy; community photo posts keep
  original aspect up to 4:5 crop.

## 5. Privacy rules `PROTECTED` (non-negotiable)

1. **Phone numbers never appear in any feed card** or preview — contact
   happens only through F-16 (officer-verified one-time reveal) or the
   request's own protected contact path.
2. Request cards render `public_blood_requests` view columns only
   (patient name is a public-view field by existing design decision; the
   blueprint changes no field exposure).
3. Matching-donor notifications (Phase 32) carry group/units/upazila/
   hospital only — never patient name/phone.
4. Donor digest posts (F-40) show name + milestone only; health details
   stay in `/donor/[id]` verified history (F-08).
5. Private profiles: members see only the public subset defined by the
   donor's consent (F-53) — the feed respects the same projection as the
   profile page.

## 6. Ordering & freshness `SPEC`

- Home feed zone: open requests pinned by urgency tier
  (emergency → needed-soonest → newest), then community newest-first.
  Fulfilled/expired requests animate out to the detail timeline instead of
  vanishing silently.
- `/requests`: filter + sort (urgency, needed-by, newest) — existing
  filters preserved (group/area/status).
- `/community`: newest-first with category chips; emergency category
  floats to top for 24h (matches alert semantics, F-91/Phase 32).
- Relative timestamps everywhere ("৩ ঘণ্টা আগে"); poll refresh (60s
  pattern, F-42) inserts a "নতুন পোস্ট" pill instead of jumping scroll.

## 7. Composer spec (F-39) `LIVE`

Avatar + "শান্তিচক্রে লিখুন…" placeholder → expands to text area, category
picker, photo attach (`/api/community-upload`), visibility note. Post
button disabled until text or photo present; success scrolls to the new
post. Stays in-flow at feed top on mobile (Phase 31 decision — keyboard
safety over sticky novelty).

## 8. Empty / loading / end states `SPEC`

| State | Treatment |
|---|---|
| No open requests | "এখন কোনো জরুরি অনুরোধ নেই" + button "রক্তের অনুরোধ করুন" + link to `/donors` — never a blank card graveyard |
| No community posts | Society welcome post + composer emphasis |
| Loading | 3 skeleton cards matching anatomy (§4) |
| End of feed | "সব দেখা হয়েছে" + org links (campaigns, transparency) |
| Offline | Cached last view + offline banner (F-97) |

## 9. What the feed is NOT

- Not a friends/social graph — there is no follow system and none is
  proposed; relevance comes from blood group, area, and recency.
- Not a chat replacement — conversations stay in `/messages` (F-41).
- Not engagement bait — no autoplay video, no infinite novelty machine;
  counts exist (reactions, responses) because they signal help, not metrics.
