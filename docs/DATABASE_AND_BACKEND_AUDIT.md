# Phase 6 — Database & Backend Audit (read-only)

**Project:** `shwtkhmaxemldmsvgvdp` (Supabase Postgres) · **Verified:** 2027-01-02
**Totals:** 68 base tables · 10 views · 232 RPC functions · 36 triggers · 2 pg_cron jobs · 7 extensions

## 1. Extensions

| Extension | Version | Role in system |
|---|---|---|
| `pg_net` | 0.20.4 | DB → HTTPS: Web Push dispatch (Phase 29), Telegram alert POSTs |
| `pg_cron` | 1.6.4 | Scheduled jobs (below) |
| `pgcrypto` | 1.3 | Hashing/tokens |
| `uuid-ossp` | 1.1 | UUID generation |
| `supabase_vault` | 0.3.1 | Secret storage primitives |
| `pg_stat_statements` | 1.11 | Query statistics |
| `plpgsql` | 1.0 | RPC/trigger language |

### Scheduled jobs (`cron.job`, both active)
| Job | Schedule | Purpose |
|---|---|---|
| `shantichakra-request-alerts` | every 5 min | Dispatch queued blood-request alerts (Telegram) |
| `shantichakra-donor-phone-request-purge` | daily 21:00 UTC | Retention purge of expired donor phone requests |

## 2. Tables by domain (68)

**Accounts & roles:** `profiles` · `invitations` · `role_permissions` ·
`permission_catalog` · `user_permission_grants` · `approval_requests` · `user_blocks`
**Donation core:** `donors` · `blood_requests` · `blood_request_responses` ·
`blood_request_events` · `blood_request_access` · `request_claims` ·
`request_alerts` · `donations` · `donor_phone_requests` · `donor_contact_events` ·
`contact_reveal_requests` · `contact_reveal_events` · `campaign_contact_requests`
**Campaigns & events:** `campaigns` · `campaign_donors` · `campaign_participations` · `events`
**Organization:** `committee_members` · `partners` · `organizations` · `org_areas` ·
`org_teams` · `org_team_members` · `org_team_assignments` · `org_meetings` ·
`attendance_records` · `volunteers` · `org_event_volunteers`
**Finance:** `finance_transactions` · `finance_audit_events` · `dues_payments` ·
`dues_rate_history` · `donation_methods`
**Community (Phase 19–20):** `community_posts` · `post_comments` · `post_reactions` ·
`post_shares` · `post_reports` · `saved_posts` · `conversations` ·
`conversation_messages` · `conversation_reports`
**Trust (Phase 23):** `fraud_flags` · `reports` · `activity_logs`
**Notifications:** `notifications` · `notification_preferences` · `notification_deliveries` ·
`push_subscriptions` · `push_config` · `alert_settings`
**Content & ops:** `blogs` · `faqs` · `gallery` · `media_coverage` · `testimonials` ·
`newsletter_subscribers` · `contact_messages` · `contacts` · `site_settings` · `page_views`

### Live row counts (preservation baseline)
profiles **8** · donors **14** · blood_requests **5** · committee_members **22** ·
campaigns **0** · community_posts **0** · notifications **4** · donations **0**.
Small, real, early-stage dataset — treat every row as production data; test
fixtures must roll back or be cleaned up (see `REGRESSION_TEST_PLAN.md`).

## 3. Views (10) — the public privacy boundary

`public_blood_requests` · `public_donor_directory` · `public_donors` ·
`public_volunteers` (active-only since Phase 27) · `public_blood_campaigns` ·
`public_campaign_donors` · `public_campaign_roster` · `public_community_posts` ·
`public_community_comments` · `public_partner_organizations`

Public pages read **only** these phone-free projections. Raw tables are never
exposed to `anon`. Any redesign that touches data access must keep this
boundary intact (highest-risk area — see risk report R-04).

## 4. RPC functions (232)

Categories (representative, not exhaustive):
- **Authorization helpers:** `is_staff()`, `is_admin()`, role/permission checks, `set_member_role_scoped` (seat limits via advisory lock 7941202606)
- **Notifications:** `scbs_notify_user(...)` (single writer for `notifications` + in-app delivery log), `get_notification_delivery_stats(...)`
- **Push dispatch (Phase 29):** `push_secret_ok`, `get_push_subscriptions_for_dispatch`, `log_push_delivery`, `delete_push_subscription_by_endpoint`, owner `upsert/remove/get_my_push_subscription_*`
- **Organization (Phase 27):** areas/teams/meetings/attendance/volunteers CRUD + pickers (`get_org_campaign_options`, `get_approved_volunteers`), `get_public_meetings`, `get_meeting_by_checkin_token`
- **Trust (Phase 23):** `block_user`, `report_conversation_message`, `confirm_donation_by_requester`, `refresh_fraud_flags`, `review_*`
- **Contact privacy:** phone-request create/approve/reveal RPCs (officer-gated)
- **Matching:** `get_matching_donors`, `is_my_blood_request`
- **Finance/dues:** ledger reads, dual-approval amount guards, receipt lookups

Pattern: sensitive domains are **RPC-only** (RLS on, direct table grants
revoked from `anon`/`authenticated`; `SECURITY DEFINER` functions re-check
role/permission inside). Anon execute is whitelisted per-function and pinned
by `db-privileges.test.ts`.

## 5. Triggers (36, non-internal)

Known critical ones: `trg_push_dispatch` (AFTER INSERT on `notifications` →
pg_net POST; exception-wrapped, can never fail the insert), activity-log
writers, updated-at touchers, token/linkage helpers. **Any redesign touching
notification creation must preserve the push trigger's never-fail contract.**

## 6. API routes (9) — Next.js Route Handlers

| Route | Purpose | Auth |
|---|---|---|
| `/api/chat` | AI assistant (SSE streaming) | Public (rate/bounded) |
| `/api/community-upload` | Community media upload | Member |
| `/api/upload` | General media upload (avatars, covers, committee photos) | Member/staff per type |
| `/api/data/campaigns` | Campaign data for widgets | Public-safe read |
| `/api/donors/[id]/contact` | Donor contact request create | Public (privacy flow F-16) |
| `/api/requests/[id]/contact` | Request contact action | Public-safe (callback/call channels) |
| `/api/track` | Request tracking lookup | Public (bounded read) |
| `/api/push/dispatch` | Web Push sender (secret-guarded) | `x-push-secret` header only |
| `/api/health` | Liveness | Public |

Middleware exists for auth/MFA gating (aal checks); no middleware blocks the
push dispatch route (secret is the guard).

## 7. Auth & roles

- **Provider:** Supabase Auth (email+password; phone OTP shown in settings UI). MFA = TOTP with step-up enforcement for sensitive roles (`mfa.test.ts`).
- **JWT → DB:** `auth.uid()` from request claims; RLS policies + RPC checks use it. Persona testing pattern: `set_config('request.jwt.claims', …, true)` inside rolled-back transactions.
- **12 roles:** founder, admin, president, general_secretary, cashier, moderator, partner_org, member, team_leader, volunteer + legacy `user`, `donor`.
- **Permission model:** catalog (`permission_catalog`) → role grants (`role_permissions`) → per-user grants (`user_permission_grants`). Frontend `lib/roles.ts` mirrors DB exactly (except virtual `staff.access`); equivalence pinned by `permission-drift.test.ts`. Officers hold all 5 org `.manage` keys; `team_leader` = teams+attendance; `volunteer` = none; moderator = donors only.
- **Seat limits:** founder 4 (incl. admin), president 1, cashier 2, general_secretary unlimited — DB-enforced.

## 8. Storage

Application uploads flow through `/api/upload` and `/api/community-upload`
(avatars, covers, committee photos, community media, documents). Bucket
inventory was not readable with the audit role (`storage.buckets` returned
no rows to the read-only audit connection) — **open question Q-4**; treat
all existing objects as production assets regardless.

## 9. External integrations & secrets

| Integration | Mechanism | Secret location |
|---|---|---|
| Supabase (DB/Auth/Storage/Realtime) | Client libs + RPC | Vercel env (`NEXT_PUBLIC_*` publishable only client-side) |
| Vercel hosting | Git-integrated deploys; preview SSO-protected | platform |
| Telegram broadcast | pg_net POSTs from `request_alerts` worker (cron 5 min) | DB/service config |
| Web Push (VAPID) | pg_net trigger → `/api/push/dispatch` → `web-push` lib | Vercel env (`VAPID_PRIVATE_KEY`, `PUSH_WEBHOOK_SECRET` — sensitive type) + `push_config.webhook_secret` (DB-generated) |
| Google Analytics + first-party ping | consent-gated | — |
| AI assistant | `/api/chat` SSE | server env |
| Email (Supabase Auth mails) | provider | — |
| Email/SMS **notification delivery** | — | **Not configured — no SMTP/gateway credentials; stats flags honestly `false`** |

## 10. Backend invariants redesign must not break

1. Public views stay phone-free (F-16 privacy model).
2. `scbs_notify_user` remains the single notification writer (delivery logs depend on it).
3. Push trigger never fails a notification insert.
4. Role/permission triple-mirror (DB catalog ↔ `lib/roles.ts` ↔ tests).
5. `donations.donor_id` references the **donors registry**, not `profiles` (fixture trap — see risk R-06).
6. Session/RLS deny-by-default: new UI must never require widening grants.
