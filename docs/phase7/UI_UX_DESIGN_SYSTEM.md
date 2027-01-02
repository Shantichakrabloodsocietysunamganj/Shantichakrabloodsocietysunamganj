# Phase 7 — UI/UX Design System

**Project:** Shantichakra Blood Society, Sunamganj
**Purpose:** The single design-language reference for the Facebook-inspired
redesign. Every color, type size, spacing value and component state used in
the desktop, mobile, feed and profile blueprints traces back to this file.
**Status key:** `LIVE` = already in production code (tokens verified in
`frontend/src/app/globals.css` + `frontend/tailwind.config.ts`, 2027-01) ·
`SPEC` = blueprint target that implementation must match when a slice ships
· `PROTECTED` = fixed by user non-negotiables (blood-red identity,
Bengali-first, ≥44px targets, light surfaces).

> **Design-only phase.** This document changes no code. Implementation
> slices ship only after user approval, one at a time.

---

## 1. Design principles (Facebook principles, adapted — never copied)

| # | Principle | What it means here |
|---|---|---|
| P1 | Familiar structure, own identity | Feed + rails + bottom tabs feel instantly learnable; colors, logo and copy are purely Shantichakra. No Facebook branding, assets, or pixel-copying. |
| P2 | Mobile-first | Every layout is designed at 360px wide first, then enhanced upward. |
| P3 | One primary action per view | The red "রক্ত লাগবে?" (Need blood?) CTA is always the loudest element; everything else steps down. |
| P4 | People, not rows | Donors/members render as profile cards (photo/initials, group, badges) — never as bare table rows. |
| P5 | Calm density | Generous whitespace, 16px radii, soft shadows. No glassmorphism overload, no motion for decoration. |
| P6 | Bengali-first, English supported | Bangla is the default UI language; English is a full parallel dictionary, not a translation afterthought. |
| P7 | Emergency is never buried | SOS/emergency actions reachable in ≤2 taps from every public screen. |
| P8 | Honest states | Loading skeletons, empty states and error messages always exist; unconfigured channels (email/SMS) are labelled unavailable, never faked. |

## 2. Color system `LIVE`

One semantic token layer (`globals.css`) drives light **and** dark mode —
components never hard-code hex in class overrides.

### 2.1 Brand — trust blue `#0b4f9c` (600)

| Token | Value | Use |
|---|---|---|
| brand-50 → brand-950 | `#eef5fc` → `#041a36` (full ramp in config) | Tints, gradients, hover washes |
| brand-600 | `#0b4f9c` | Primary buttons, links, active nav |
| brand-500 | `#256fc0` | Focus ring, interactive highlights |
| `--brand-text` | light `#0b4f9c` / dark `brand-300` | **Text** on surfaces (theme-aware; raw brand-600 text vanishes on dark) |

### 2.2 Blood — action red `PROTECTED`

| Token | Value | Use |
|---|---|---|
| blood-600 | `#bf2020` | `--blood-text` in light mode |
| blood-500 | `#d62828` | Emergency CTA fill, raised bottom-nav button, glow-red shadow |
| blood-50/100 | `#fdecec` / `#fbd0d0` | Emergency tint chips, soft alerts |

Blood red is reserved for **life-critical actions only** (request blood,
emergency, SOS). It must stay rare so it stays loud.

### 2.3 Surfaces, lines, ink `LIVE`

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` (page) | `244 246 250` | `10 15 27` | App background |
| `--surface` | white | `20 27 43` | Cards, sheets |
| `--surface-2` | `240 243 248` | `28 37 56` | Inset bands, feed zone, hover |
| `--surface-3` | `232 237 244` | `37 47 69` | Pressed/muted |
| `--line` / `--line-strong` | `224 230 238` / `202 211 223` | `45 56 79` / `63 76 103` | Borders, dividers |
| `--ink` / `--ink-2` / `--ink-3` | `17 24 39` / `71 85 105` / `91 104 121` | `240 244 250` / `176 188 205` / … | Primary / secondary / tertiary text |
| `--tint` / `--on-tint` | `238 245 252` / `9 63 125` | dark-blue pair | Icon tiles, chips |

### 2.4 Semantic status text `LIVE`

| Token | Value | Rule |
|---|---|---|
| success text | `#0b7a36` | ≥4.6:1 even on `--surface-3`; used for "verified", "fulfilled" |
| warning text | `#9a5206` | Pending states, dues reminders |
| error | blood ramp | Form errors, destructive confirmations only |

**Contrast rule `SPEC`:** no text below 4.5:1 (WCAG AA). The known trap —
`brand-600`/`blood-600` as *text* on dark surfaces — is solved by the
`--brand-text`/`--blood-text` theme-aware tokens; new components must use
them instead of raw ramp colors for text.

## 3. Typography `LIVE`

Self-hosted fonts only (no Google Fonts requests) — `src/app/fonts.css`.

| Family | Stack | Used for |
|---|---|---|
| Hind Siliguri | `"Hind Siliguri", "Plus Jakarta Sans", …` (`--font-sans`) | All Bengali UI text, body copy |
| Plus Jakarta Sans | `--font-display` | Latin/English headings, numerals, blood-group badges |

| Token | Size / line-height | Use |
|---|---|---|
| `ui-xs` | 12px / 1.55 | Meta, timestamps, badges |
| `ui-sm` | 13px / 1.6 | Secondary text, card meta |
| `ui-base` | 15px / 1.7 | Body default (Bengali needs the taller leading) |
| `ui-lg` | 17px / 1.7 | Emphasis body, post text |
| `title-xs/sm/title` | 16/18/22px, semibold–bold | Card titles, page headings |

Rules: Bengali line-height never below 1.55; blood-group tokens (A+, O−)
always Latin display font, bold, inside a tint chip; English mode swaps
the same tokens — sizes do not change between languages.

## 4. Spacing, radius, elevation `LIVE`

| Token | Value | Use |
|---|---|---|
| radius-xs/sm/md/lg | 8 / 12 / 16 / 22px | Chips & inputs / small cards / cards / sheets & hero blocks |
| shadow-xs/sm | subtle 4–5% | Resting cards |
| shadow-card | + soft drop | Feed cards |
| shadow-card-hover | brand-tinted lift | Desktop hover only — never on touch |
| shadow-float / shadow-sheet | deeper + upward | Floating widgets, bottom sheets, mega-menu |

Page gutter: 16px mobile → 24px desktop. Card padding: 16px mobile / 20px desktop.

## 5. Breakpoints & layout modes `LIVE + SPEC`

Tailwind defaults. The **chrome switch is `lg` (1024px)**: below it the
mobile header + bottom tab bar render; at/above it the desktop top bar +
rails render.

| Mode | Width | Chrome |
|---|---|---|
| Mobile | < 1024px | Compact header, bottom tab bar (5), full-width single column |
| Tablet/small laptop | 1024–1279px | Top bar + center column; left rail collapsed to top-nav only |
| Desktop wide | ≥ 1280px | Top bar + left rail + center feed + right rail (see Desktop Blueprint) |

**Content column `SPEC`:** center feed column is capped at ~680px on wide
screens so cards stay scannable; rails never squeeze the feed below 560px.

## 6. Buttons & actions `LIVE + SPEC`

| Variant | Fill | Use | Min size |
|---|---|---|---|
| Primary | brand-600, white text | Save, submit, continue | h-11 (44px) |
| Emergency | blood-500, white text | রক্ত লাগবে?, SOS, emergency confirm | h-12+ |
| Secondary | surface-2 + line border | Cancel, secondary actions | h-11 |
| Ghost | transparent, ink-2 | Card actions, icon buttons | 44×44 tap area |
| Destructive | blood tint bg, blood text | Delete/unpublish (with confirm) | h-11 |

States (every interactive element): default · hover (desktop) · active ·
`focus-visible` ring (`#256fc0`, 2px offset) · disabled (40% + `not-allowed`,
never removed from layout) · loading (spinner + label frozen). Icon buttons
always carry an accessible Bengali/English label.

## 7. Forms `LIVE`

- Label **above** field, `ui-sm` semibold; helper text under label.
- Inputs: surface bg, line border, radius-md, 16px text (prevents iOS
  auto-zoom), focus ring brand; error = blood border + message below,
  linked via `aria-describedby`.
- Multi-step forms (request-blood, become-donor) show a progress trail and
  keep the emergency call link visible.
- Required fields marked with `*` + text "(প্রয়োজনীয়)" in the label —
  never color alone.
- Submit failures surface the server's real message (`dbErrorMessage`
  pattern); success shows a toast **and** navigates/continues the flow.

## 8. Cards & containers `LIVE`

Standard card = surface bg + 1px line + radius-lg + shadow-card.
Feed-zone band (home) uses `--surface-2` behind a stack of cards so the
composer/requests/community read as one zone (shipped Phase 30b).
Image/media: `SmartImage` with fixed aspect, lazy load, alt text from data;
fallback = tint tile with initials (donor cards, Phase 31).

## 9. Icons `LIVE`

Lucide only, 20–24px, stroke 1.8–2. Ink-2 at rest, brand when active.
**Never** use Facebook logos/assets. Note: Lucide has no `Frown` icon in
this version — empty states use `SearchX`/`Inbox`/`CalendarX`-style icons.

## 10. Navigation states `LIVE`

- Desktop top-nav active item: brand text + 2px brand underline bar.
- Bottom-nav active tab: brand icon+label + top indicator + badge count.
- `aria-current="page"` on the active link in both chromes.
- Focus order follows visual order; skip-link to main content on desktop.

## 11. Feedback states `LIVE + SPEC`

| State | Pattern |
|---|---|
| Loading | Skeleton cards matching final geometry (never spinners alone); feed loads keep scroll position |
| Empty | Icon + one-line Bengali explanation + one action ("রক্তের অনুরোধ তৈরি করুন") — no dead ends |
| Error | Inline message at the failing control + toast summary; retry button where retryable |
| Success | Toast (auto-dismiss 4s) + persistent inline confirmation on the target page |
| Offline | Global offline banner (PWA, F-97); forms queue nothing silently |
| Session | Expired session → step-up re-auth dialog, draft preserved |

## 12. Motion `SPEC`

Fade-up on card mount (8px, 180ms), panel-in for dropdowns, sheet slide-up
for mobile dialogs. `cubic-bezier(0.22,1,0.36,1)`. No parallax, no autoplay.
`prefers-reduced-motion` disables all non-essential animation.

## 13. Accessibility floor `LIVE` (gated by tests)

≥44px targets · visible focus · AA contrast · labelled icon buttons ·
`aria-current` nav · dialog focus-trap + Esc · color never the only signal
(status always has icon/text) · tested by `a11y-labels`, `touch-targets`,
`mobile-overflow` suites.
