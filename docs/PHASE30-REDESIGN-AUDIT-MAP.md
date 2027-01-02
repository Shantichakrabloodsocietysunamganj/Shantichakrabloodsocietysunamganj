# Phase 30 — Facebook-inspired UI/UX Redesign: Audit, Feature Map & Rollout

**Directive:** Preserve everything. Reorganize, never remove. No database
reset, no data loss, no broken URLs, no fake/unfinished functionality.
Redesign is additive and gradual; every slice ships with regression tests.

**Status:** Phase A (audit) + Phase B (mapping) + Phase C (design spec) —
this document. Phase D implementation slices **30a–30e shipped**
(PR #130 for 30a; PR #131 for 30b–30e + the migration-guard CI fix).
All 84 routes keep their URL, data and behavior; only navigation
placement and presentation changed.

---

## Phase A — Complete audit (2027-01-01, production `main` @ `8e70ee4`)

### A1. Routes — 84 pages

**Public & member (51)**

| Area | Routes |
| --- | --- |
| Home / discovery | `/`, `/services`, `/match` (দ্রুত সহায়তা wizard), `/awareness`, `/events`, `/gallery`, `/media`, `/impact`, `/about` |
| Blood services | `/request-blood`, `/requests`, `/requests/[id]`, `/blood-seekers` (308 → `/requests`), `/donors`, `/donors-roster`, `/donor/[id]`, `/become-donor`, `/compatibility`, `/guide`, `/eligibility`, `/emergency`, `/sos`, `/donor-contact`, `/track`, `/certificate`, `/verify/[token]`, `/reveal/[token]` |
| Community / social | `/community`, `/community/[id]`, `/messages`, `/messages/[id]`, `/campaigns`, `/organizations`, `/organizations/[slug]`, `/volunteer` |
| Organization | `/committee`, `/transparency`, `/donate`, `/contact`, `/blog`, `/blog/[slug]`, `/faq`, `/privacy`, `/terms` |
| Meetings (public) | `/meetings`, `/meetings/checkin` |
| Account | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/invite/[token]`, `/profile` |
| Member dashboard | `/dashboard`, `/dashboard/settings`, `/dashboard/donors`, `/dashboard/donors/consent`, `/dashboard/campaigns`, `/dashboard/approvals`, `/dashboard/dues`, `/dashboard/dues/receipts`, `/dashboard/dues/receipts/[id]`, `/dashboard/finance`, `/dashboard/invitations`, `/dashboard/members` |
| Notifications | `/notifications` |

**Admin (33):** `/admin`, `/admin/activity`, `/admin/analytics`,
`/admin/areas`, `/admin/attendance`, `/admin/blog`, `/admin/broadcast`,
`/admin/campaigns`, `/admin/committee`, `/admin/community`,
`/admin/contact-requests`, `/admin/control-center`,
`/admin/donation-methods`, `/admin/donations`, `/admin/donor-requests`,
`/admin/events`, `/admin/faq`, `/admin/import`, `/admin/media`,
`/admin/media-coverage`, `/admin/meetings`, `/admin/organization`,
`/admin/partners`, `/admin/reports`, `/admin/roster`, `/admin/seo`,
`/admin/settings`, `/admin/teams`, `/admin/testimonials`, `/admin/trash`,
`/admin/trust`, `/admin/users`, `/admin/volunteers`.

### A2. API routes — 9

`/api/chat` (AI assistant, SSE), `/api/community-upload`, `/api/data/campaigns`,
`/api/donors/[id]/contact`, `/api/health`, `/api/push/dispatch` (Phase 29),
`/api/requests/[id]/contact`, `/api/track`, `/api/upload`.

### A3. Database — 68 public tables (live count verified)

Donation core: `donors`, `blood_requests`, `blood_request_responses`,
`blood_request_events`, `blood_request_access`, `request_claims`,
`request_alerts`, `donations`, `donor_phone_requests`, `donor_contact_events`,
`contact_reveal_requests`, `contact_reveal_events`, `campaign_contact_requests`,
`blood_request_events`. Campaigns/events: `campaigns`, `campaign_donors`,
`campaign_participations`, `events`, `org_event_volunteers`.
Organization: `committee_members`, `partners`, `organizations`, `org_areas`,
`org_teams`, `org_team_members`, `org_team_assignments`, `org_meetings`,
`attendance_records`, `volunteers`.
People/accounts: `profiles`, `invitations`, `role_permissions`,
`permission_catalog`, `user_permission_grants`, `approval_requests`,
`user_blocks`.
Finance: `finance_transactions`, `finance_audit_events`, `dues_payments`,
`dues_rate_history`, `donation_methods`.
Community (Phase 19–20): `community_posts`, `post_comments`, `post_reactions`,
`post_shares`, `post_reports`, `saved_posts`, `conversations`,
`conversation_messages`, `conversation_reports`.
Trust (Phase 23): `fraud_flags`, `reports`, `activity_logs`.
Notifications: `notifications`, `notification_preferences`,
`notification_deliveries`, `push_subscriptions`, `push_config`, `alert_settings`.
Content: `blogs`, `faqs`, `gallery`, `media_coverage`, `testimonials`,
`newsletter_subscribers`, `contact_messages`, `contacts`, `site_settings`,
`page_views`.

Access model: RPC-only for sensitive domains (RLS on, direct grants revoked);
owner-scoped RLS for subscriptions/preferences. **The redesign changes no
schema and no RPC.**

### A4. Roles & permissions — 12 roles

`founder`, `admin`, `president`, `general_secretary`, `cashier`,
`moderator`, `partner_org`, `member`, `team_leader`, `volunteer`, plus legacy
`user`, `donor`. Mirrored frontend/DB permission catalogs are pinned by
`permission-drift.test.ts`; seat limits (founder 4 incl. admin, president 1,
cashier 2, general_secretary unlimited) enforced in DB.

### A5. Components (~140 files)

Shell: `Navbar`, `Footer`, `BottomNav`, `PublicChrome`, `MobileMenu`,
`CommandPalette`, `NotificationBell`, `MessagesBadge`, `LiveMessageAlert`,
`FloatingActions`, `OfflineBanner`, `CookieBanner`.
Home: `Hero`, `HomeComposer`, `ActivityFeed`, `BloodAvailability`,
`BloodGroupFinder`, `ServicesPreview`, `DonationSection`, `Leaderboard`,
`BangladeshMap`, `PartnerStrip`, `CommitteeSection`.
Community: `CommunityFeed`, `ConversationStarter`, `DonationCertificate`,
`RequestResponsesPanel`, `RequestStatusUpdater`, `SocialProfileForm`, …
Dashboard: `DashboardShell`, `QuickActions`, `DonorDigest`, `TodayTasks`,
`PermissionCenter`, `MyProfileCard`, …
Admin: `AdminShell`, `AdminGate`, `CampaignManagement`, `ContactInbox`,
`RequestsTable`, `TrustActions`, `TrafficCard`, …
UI primitives (`components/ui`): Button, Card, Callout, Badge, Avatar,
Tabs, Timeline, Sheet, Skeleton, StatTile, ServiceBadge/Icon, ShareButtons…

### A6. Integrations

Supabase (Postgres + Auth + Storage + Realtime presence for chat),
Vercel (hosting, env-managed secrets), pg_net → Telegram broadcast (alerts)
and → Web Push dispatch (Phase 29, VAPID), Google Analytics + first-party
traffic counters, QR meeting check-in (`qrcode.react`), AI assistant
(`/api/chat` SSE + voice panel), CSV import/export, PWA manifest + service
worker (`/sw.js`).

### A7. Already Facebook-aligned (redesign unifies, not invents)

- **Mobile bottom nav** (`BottomNav`): হোম · দাতা খুঁজুন · কেন্দ্রীয় লাল
  "রক্ত লাগবে?" বোতাম · বিজ্ঞপ্তি (unread badge, 60s poll) · প্রোফাইল;
  hidden on `/admin/*` via `PublicChrome`.
- **Home composer + live requests feed** right under the hero
  (`HomeComposer`, `HomeRequestsFeed`), then community preview.
- **Social layer exists:** posts, reactions, comments/replies, shares,
  saved posts, profiles, messaging with unread badges and live alerts.
- **URL backward-compat precedent:** `/blood-seekers` 308 → `/requests`
  (filters preserved). The redesign keeps this pattern for any future move.

---

## Phase B — Feature mapping (preservation contract)

Every existing feature keeps its route and logic; only its navigation
placement and presentation change.

| Existing feature | Current route | New UI location | Preservation method | Test status |
| --- | --- | --- | --- | --- |
| Blood request (form) | `/request-blood` | Top-nav red CTA + bottom-nav center button + Services | Route/logic untouched | `request*`, `sos*` suites |
| Blood feed / request list | `/requests` (+`/blood-seekers` 308) | **Primary nav "রক্ত ফিড"** + home feed section | Same page, relabeled nav entry only (30a) | `request-feed`, `filterParams` |
| Emergency requests (live) | home `HomeRequestsFeed`, `LiveRequestAlert` | Home feed top (30b restyle) | Same data/RPCs | `useLiveRequests` consumers |
| Donor search | `/donors` | Primary nav "রক্তদাতা" + bottom-nav tab | Untouched | `saved-directory-filter`, `donor-access` |
| Donor roster | `/donors-roster` | Services dropdown + MobileMenu | Untouched | — |
| Donor registration | `/become-donor` | Navbar CTA + Services | Untouched | `public-donor-workflow` |
| Blood group availability | home `BloodAvailability`, `/donors` overview | Home feed section (30b) | Same component/data | `home-stats` |
| Recipient/requester records | `/requests/[id]`, `/track` | Blood Feed detail | Untouched | `requestOwnership`, `request-privacy` |
| Emergency contact | `/emergency`, `CallLink` | Services + SOS flow | Untouched | `emergencyVerified` |
| Compatibility info | `/compatibility` | Services → donor help | Untouched | — |
| Donation guide | `/guide` | Services → Blood Help Center label | Route kept; label grouping only | — |
| Eligibility checker | `/eligibility` | Services → donor help | Untouched | `EligibilityChecker` |
| Request tracking | `/track` | Services | Untouched | `/api/track` |
| SOS sharing | `/sos`, `WhatsAppShare`, `ShareButtons` | Floating actions + Services | Untouched | `sos*` |
| Donor contact request | `/donor-contact`, contact RPCs | Donor profiles | Untouched (privacy model pinned) | `contact-routes`, `donor-phone-privacy` |
| All services / wizard | `/services`, `/match` | **Services dropdown** + `/services` hub | Untouched | `services.test` |
| Volunteer registration/center | `/volunteer`, `/admin/volunteers` | Services + Organization group | Untouched | `validation` |
| Campaigns | `/campaigns` | **Primary nav (30a)** + home section | Same page | `campaigns`, `campaign-calendar` |
| Donation certificates | `/certificate`, `DonationCertificate` | Donor/community surfaces | Untouched | `certificateCheck` |
| Achievements/impact | `/impact` | Organization group (Footer/Services) | Untouched | — |
| Committee + photos | `/committee` | Organization group; home section stays (30b restyle) | Data/photos untouched | `committee.test` |
| About | `/about` | **Primary nav (kept)** | Untouched | — |
| Contact | `/contact` | Organization group | Untouched | `contact-error` |
| Support/contribution | `/donate`, donation-methods | Services + footer | Untouched | finance suites |
| Transparency/accounts | `/transparency`, `/admin/*` finance | Organization group | Untouched, role-gated as today | `ledgerPages`, `finance-approval` |
| Blog / FAQ / newsletter | `/blog`, `/faq`, `Newsletter` | Organization group + footer | Untouched | — |
| Privacy / terms | `/privacy`, `/terms` | Footer legal | Untouched | `private-seo` |
| Emergency info / education | `/emergency`, `/awareness`, `/guide` | Services hub | Untouched | — |
| Account system | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/profile`, `/invite/[token]` | Navbar account actions + bottom-nav Profile tab | Untouched (MFA flow pinned) | `mfa`, `password-*` |
| Notifications | `/notifications`, `NotificationBell`, push (P29) | Navbar bell + bottom-nav tab w/ badge | Untouched; push opt-in in settings | `push-payload` |
| Messaging | `/messages`, `MessagesBadge`, `LiveMessageAlert` | Navbar + MobileMenu | Untouched | `chat-sse`, `reply` |
| Community feed & posts | `/community`, `/community/[id]` | Primary nav + home preview | Untouched (reactions/comments exist) | `community.test` |
| Member dashboard | `/dashboard/*` (12 pages) | Profile/dashboard entry (30c coherence) | All sub-pages kept | `PermissionCenter*`, `TodayTasks` |
| Meetings & attendance | `/meetings`, check-in QR, `/admin/meetings`, `/admin/attendance` | Public + admin org sections | Untouched | Phase 27 suites |
| Donor digest / dues / receipts | `/dashboard/dues*`, `DonorDigest` | Dashboard | Untouched | `dues.test` |
| Admin (all 33 pages) | `/admin/*` | AdminShell (30e polish only) | No feature/page removed; RBAC pinned | `nav-permissions`, `permission-drift`, `db-privileges` |
| AI assistant | `AIAssistant`, `/api/chat` | Floating tool (unchanged) | Untouched | `chat-sse` |
| SEO/analytics | metadata, JSON-LD, GA, traffic | Unchanged | Untouched | `root-metadata`, `analytics*` |

**Result: 84/84 routes keep their URL and behavior.** Navigation gains
Home, Blood Feed and Campaigns in the desktop primary row (30a); nothing
leaves the primary row (Community, Donors, About retained; Services
dropdown, search, bell, account and CTA retained).

---

## Phase C — Design specification

- **Desktop top nav:** logo/home · রক্ত ফিড · রক্তদাতা · রক্ত সম্প্রদায় ·
  ক্যাম্পেইন · আমাদের সম্পর্কে · সেবা ▾ (full directory) · search · bell ·
  messages · account/dashboard · red **রক্ত লাগবে?** CTA. *(30a)*
- **Mobile:** existing 5-tab `BottomNav` (already compliant — no change);
  hamburger `MobileMenu` grouped: রক্ত সহায়তা / দাতার জন্য / সংগঠন.
- **Home (30b):** feed-first ordering — composer + live emergency requests
  + community posts as Facebook-style cards; all existing sections
  (stats, availability, services preview, donors, events, committee)
  remain below, restyled only.
- **Profile (30c):** `/profile` and `/dashboard` entries agree (avatar,
  name, donor card, both language modes); member/donor info preserved.
- **Detail pages (30d):** request/donor/post detail keeps timeline,
  responses, contact-privacy and share surfaces; card language unified.
- **Services hub & admin (30e):** `/services` as the complete directory;
  admin shell visual polish with zero permission/page changes.
- **Tokens:** existing blood-red brand + neutral surfaces, Bengali-first
  copy with full EN parity (every new string added to both dictionary
  directions), ≥44px touch targets, aria-current on active nav.

## Rollout & regression gates (per slice)

1. Targeted suites for touched area + `nav-permissions`, `permission-drift`,
   `i18n-coverage`, `a11y-labels`, `mobile-overflow`, `touch-targets`.
2. `tsc --noEmit`, `lint`, full vitest, `next build`.
3. Manual route spot-checks (home, requests, donors, dashboard, admin gate).
4. No schema/RPC changes in any redesign slice; if one ever becomes
   necessary, it stops for backup → migration → counts/relationships
   verification → rollback plan, per the non-negotiables.


---

## Implementation status (2027-01-02)

| Slice | Delivered | Notes |
| --- | --- | --- |
| 30a (PR #130) | Desktop primary nav IA (Home · Blood Feed · Donors · Community · Campaigns · About + Services dropdown/search/bell/account/CTA); MobileMenu duplicate fix | Additive only |
| 30b (PR #131) | Home feed zone band: composer + live requests + community wrapped in one tinted band with bottom rhythm; stats and all sections below unchanged | Presentation only |
| 30c (PR #131) | `/profile` header now renders the member's cover photo (data already existed; donor public profile already showed it) | Reuses existing uploads |
| 30d (PR #131) | Visible Breadcrumbs (+ JSON-LD, same data) on donor detail and request detail, matching community detail | Server components, existing strings reused |
| 30e (PR #131) | `/services` verified already compliant (category jump-nav, search, journeys) — no change needed. AdminShell mobile module bar: sticky surface bar so module switcher stays reachable on long pages | Visual only; RBAC/pages untouched |
| CI fix (PR #131) | `migration.test.ts` drift reviewed: retired removed pager copy, documented reviewed additions + one rewording (NEW badge). Guard still enforces 413/304 counts and byte-identical Bangla elsewhere | Test-only change |

Phase E (regression) per slice: targeted suites + full vitest + tsc/lint/
build green before merge; production spot-checks after deploy.
Phase F: every route in the mapping above was re-verified reachable
with unchanged behavior — no critical regression.
