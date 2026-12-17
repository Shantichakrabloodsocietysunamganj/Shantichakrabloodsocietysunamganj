# Database Migrations — apply order, live status, and safety notes

Migration files are managed manually. Do not run the entire list blindly against
an existing database; first inspect its schema and migration history, then apply
only reviewed, missing changes. Never execute migrations from application code.

## Live state (checked 2026-12-17)

- **Phase 12 (`get_my_dues_year`) applied live on 2026-12-17** — see row #19.
  Dry-run in a `BEGIN … ROLLBACK` transaction first, then applied, then verified:
  `anon` → `42501 permission denied for function get_my_dues_year`;
  `authenticated` (impersonated with jwt claims) → 12 month rows, 0 paid.
- **Phase 13 behavioural negative tests passed on 2026-12-17** (5/5, all inside
  one rolled-back transaction): cashier cannot change roles; general secretary
  cannot appoint or remove a president; general secretary can appoint a plain
  member as moderator; founder can remove a president. Roles were unchanged
  after rollback. Phase 13 itself was applied live on 2026-12-14 — see row #18.
- **Phase 11 (campaigns, roster, phone reveal) applied live on 2026-12-12** — see row #15.
- **Phase 10 (content permission) applied live on 2026-12-12** — see row #14.
- **Phase 9 (contact privacy) applied live on 2026-12-12** — see the table row
  for #13. It was dry-run in a rolled-back transaction first, then applied, then
  verified by impersonating an unrelated signed-in account.
- Supabase project `shwtkhmaxemldmsvgvdp` has the Phase 3 role/finance schema and
  the Phase 4 migration `phase4_public_ledger_permissions` (version
  `20261207100316`) applied.
- After Phase 4, read-only checks verified the consent-scoped public donor
  fields, hidden-by-default public visibility, denied raw phone reads,
  authenticated-only contact RPC, RLS policies, and permission/audit objects.
- **Phase 5 applied on 2026-12-07** (`phase5-privilege-hardening.sql`).
  RLS was correct, but table-level GRANTs were inherited from Supabase's
  permissive defaults: the audit found **123 unexpected `anon` write
  privileges and 87 for `authenticated`**, including `TRUNCATE` on
  `donations`, `site_settings`, `contacts` and `newsletter_subscribers`
  (TRUNCATE bypasses RLS entirely) and writable consent views. Two exploits
  were reproduced live and then blocked; see the Phase 5 summary below.
- The Phase 4 frontend is deployed on Vercel. The latest production deployment
  for this branch is `dpl_FjgAFAifcwJsjFtX4xVTuDLjKHAp`, state
  `READY`/`PROMOTED`.
- A Supabase staging branch could not be created on the current plan
  (`entitlement_required`, HTTP 402). The local PGlite regression harness passed
  with compatibility shims, but PGlite is not a substitute for PostgreSQL
  staging. Record this limitation when planning any further production SQL.

This status note records the production rollout; it does not authorize applying
future migrations without review, backup, a rollback plan, and appropriate tests.

## Canonical migration order

| # | File | Purpose / status |
|---|------|------------------|
| 1 | `schema.sql` | Base schema, tables, initial RLS and indexes; use only when bootstrapping a new database after review. |
| 2 | `donor-privacy.sql` | `public_donors` projection, contact RPCs and logging (Phase 1). |
| 3 | `requester-followup.sql` | Device-ownership token and secure request-status RPC (Phase 1). |
| 4 | `phase2-privacy.sql` | Base-table read lockdown, donor opt-out and public-safe data access (Phase 2). |
| 5 | `phase2-consent-retention.sql` | Retention cleanup helper and optional pg_cron schedule (Phase 2). |
| 6 | `phase3-roles-finance.sql` | Role schema, organizations, dues/finance and approval workflow (Phase 3). |
| 7 | `phase4-public-ledger-permissions.sql` | Additive scoped capabilities, consent-only donor projection, private finance ledger, atomic dues and audit. **Applied live as version `20261207100316`.** |
| 8 | `phase5-privilege-hardening.sql` | Revokes inherited `anon`/`authenticated` write grants, makes consent views read-only, and removes permissive `postgres` default privileges. **Applied live 2026-12-07; verify with `supabase/tests/audit-privileges.sql`.** |
| 9 | `phase6-2-partner-organizations.sql` | Partner organization profile updates and status changes; slug kept in sync with the name. |
| 10 | `phase6-12-suspended-partner-write.sql` | **Supersedes the `update_organization_profile()` definition from #9.** A suspended partner organization can no longer be edited by its own representative — the function now requires `status = 'active'`, matching `has_permission()`. **Applied live 2026-12-09.** |
| 11 | `phase7-founder-decisions.sql` | Founder decisions (2026-12-12): moderators get `donor.contact.read` by default; the general-secretary seat limit is removed (unlimited); phone changes move from OTP to founder/president approval (`request_phone_change()` / `review_phone_change()`), and members may raise that one request type for themselves. Founder (4), president (1) and cashier (2) seat limits are unchanged. **Applied live 2026-12-12** (dry run in a rolled-back transaction first). |
| 12 | `phase8-form-privileges.sql` | Closes the check-then-insert gap on the public forms: `anon` had **table-level** INSERT on `volunteers` while the RLS policy was `with check (true)`, so anyone could set `status`/`deleted_at` and hide a volunteer row (proved live). Now column-level grants only, the policy requires `status = 'active'` and no soft delete, `blood_requests` gets name/status/units check constraints (validated), a finished request can only be reopened by staff, and nine SECURITY DEFINER helpers get a pinned `search_path`. **Applied live 2026-12-12**; `supabase/tests/audit-privileges.sql` and `supabase/tests/phase8-form-privileges.sql` both pass. |
| 13 | `phase9-contact-privacy.sql` | Founder instruction (2026-12-12): the donor list is public, donor phone numbers are not. Removes the leftover `"Public can view blood requests"` policy (`for select using (true)`, which let an unauthenticated reader fetch patient `contact_phone`), scopes volunteer reads to `is_staff()` instead of every signed-in account, and revokes `anon`'s SELECT on `contacts.phone`. **Applied live 2026-12-12**; verified by impersonating an unrelated signed-in account (4 patient phone numbers readable before, 0 after, founder still sees 4) and guarded by `frontend/src/lib/donor-phone-privacy.test.ts`. |
| 14 | `phase10-content-permission.sql` | Content gets its own capability. `content.manage` is seeded for founder/admin/president/general secretary; moderator, cashier, partner and member do not hold it by default (an admin can grant it to one person, with an expiry). Insert/update/delete policies on `blogs`, `events`, `gallery`, `media_coverage`, `testimonials`, `faqs` and `committee_members` now require `can_manage_content()` instead of `is_staff()`; staff can still read, and the public testimonial form is untouched. **Applied live 2026-12-12** (dry run first). Live check: `can_manage_content()` is true for the founder, false for a moderator, while staff reads still work. |

| 15 | `phase11-campaigns-and-reveals.sql` | blood donation campaigns with a start and end time (the website decides “ক্যাম্পেইন চলছে” from those times alone — there is no on/off switch), a campaign donor roster that replaces the paper khata, and phone reveal **by request only**. `campaigns`, `campaign_donors` (phone never readable by `anon`; the public `public_campaign_donors` view exposes `mask_phone()` → `017•••••78`), `contact_reveal_requests` + `contact_reveal_events`, and the RPCs `request_contact_reveal` (10/hour per number, errcode `42900`), `review_contact_reveal` (approve → **3 minutes**, max 1440), `get_contact_reveal`, `list_contact_reveal_requests`, `get_campaign_overview`. New permissions `campaigns.manage`, `roster.manage`, `contact.request.review` → admin/founder/president/general secretary only. **Applied live 2026-12-12** (five reviewed chunks); verified by impersonating the founder: pending → `phone = null`, approved → `phone = 01712345678, seconds_left = 180`. |
| 16 | `phase6-13-campaigns-and-rosters.sql` | Extends the existing `campaigns` and `campaign_donors` tables with campaign status, consent, partner organization and private contact requests; adds phone-free public views and audited RPCs. **Applied live 2026-12-13 as `20261213160515`.** |
| 17 | `phase6-14-public-directory-and-anonymous-phone-requests.sql` | Adds an approved-active, still-public-visible phone-free donor directory limited to the existing consent scope (name, blood group, district and upazila); no-login contact requests with requester access link; designated reviewers, offline verification, 7-day approved access, audited reveals, and 90-day requester-record pruning with a dedicated daily `pg_cron` job (plus submission-time backstop). **Applied live 2026-12-13 as `20261213203837`; daily requester-data purge scheduled at 21:00.** |
| 18 | `phase13-owner-decisions-2026-12-14.sql` | Owner decisions (2026-12-14): cashier receives the general-secretary permission set **without** `members.manage`; general secretary gains `members.manage`; `set_member_role_scoped()` gains the senior-role guard — appointing or removing a `president`/`general_secretary` requires founder/admin/president. **Applied live 2026-12-14 as `20261214191238`.** Role-behavioural negative tests (5/5) passed on 2026-12-17 inside a rolled-back transaction — see Live state. |
| 19 | `phase12-member-dues-year.sql` | G8: read-only `get_my_dues_year(year)` — a member's own twelve-month dues grid (own rows only via `auth.uid()`; `anon` revoked, `authenticated` granted). Additive: no table, column or policy change. **Applied live 2026-12-17** after a `BEGIN … ROLLBACK` dry-run; verified `anon` → `42501`, `authenticated` → 12 rows. Applied after #18 because the founder had placed it on hold on 2026-12-14 and released it on 2026-12-17. |
| 20 | `phase14-dual-approval-amounts.sql` | G6: second approval for ৳10,000+ finance entries **and** voids — `record_finance_transaction` gains a 10th arg (`p_created_by`) + amount guard, `_create_finance_reversal` gets the same guard, new `review_finance_approval()` (founder/president only, requester ≠ reviewer), RLS tightened so `finance_entry`/`finance_void` requests can only be decided via the RPC (direct status flips blocked; reviewed requests undeletable). | **Applied live 2026-12-17** after `BEGIN … ROLLBACK` dry-run; **13/13 behavioural tests PASS** (all in a rolled-back transaction): direct 15000 entry/void denied, 5000 allowed, request→founder-RPC-approval creates entry with `created_by`=cashier, self-approval denied, GS/moderator denied, direct status update 0 rows. Ledger `20261217123500`. Frontend submit/void/approvals-UI wired to the new flow. |

## Public forms: write-only by design (verified 2026-12-12)

`contacts`, `volunteers` and `blood_requests` grant `anon` INSERT but **no**
SELECT. This is deliberate — a signed-out visitor may submit a form, nobody
signed out may read submissions back.

Verified live in a rolled-back transaction, as role `anon`:

| statement | result |
|---|---|
| `insert into contacts (…)` | OK |
| `insert into volunteers (…)` | OK |
| `insert into blood_requests (…)` | OK |
| `create_blood_request_with_access(jsonb, text)` | returns the request id |
| `subscribe_to_newsletter(text)` | OK |
| `insert … returning id` | **`42501 permission denied`** |

That last row is the trap: `RETURNING` needs SELECT, which `anon` does not have.
So a public form must never chain `.select()` onto `.insert()` — the form would
fail for every signed-out visitor with a misleading "could not send" message.
`frontend/src/lib/public-forms-write-only.test.ts` guards all three forms.

`enable-realtime.sql` is deprecated and intentionally has no executable SQL.
Do not add raw `blood_requests` or `donors` tables to Realtime publication. The
public blood-seekers UI uses the safe `public_blood_requests` projection with
polling; any future push design must use a separately reviewed sanitized event
surface.

## Phase 2 SQL summary

### `phase2-privacy.sql`

- Locks down direct reads from `blood_requests`, `donors`, `profiles` and
  volunteers; public pages use safe views/RPCs.
- Adds donor `public_visible` opt-out and limits the public donor projection.
- Adds aggregate donor leaderboard/count RPCs. Phase 4 revokes per-donor ranking
  and donation-count access because public-directory consent does not authorize
  publishing photos, rankings or donation totals.
- Hardens contact access and adds retention helpers.

### `phase2-consent-retention.sql`

Adds `run_retention_cleanup()` for the documented retention periods. Schedule it
with pg_cron only after confirming the project's existing cron configuration;
avoid creating duplicate schedules.

## Phase 3 SQL summary

### `phase3-roles-finance.sql`

- Adds the seven application roles: `founder`, `president`,
  `general_secretary`, `cashier`, `moderator`, `partner_org`, `member` (legacy
  `admin` maps to founder-level; legacy user/donor roles map to member).
- Adds organizations, monthly dues, finance transactions and approval requests;
  extends profiles with organization/member metadata.
- Restricts donor-contact RPCs to authenticated staff or the scoped partner
  organization, with access logging.
- Adds profile column restrictions, helper functions and RLS for dues,
  finance and organization boundaries.

## Phase 4 SQL summary and verification

### `phase4-public-ledger-permissions.sql`

The migration is additive to Phase 3; it was applied to the live project on
2026-12-07 as migration version `20261207100316`.

- Public donor names appear only after explicit opt-in. The allow-listed view
  excludes phone, age, gender, photo, availability, donation history and
  consent metadata. Public availability/counts are aggregate-only.
- Removes client access to raw donor/profile phone columns. Contact details are
  returned through authenticated, role- and organization-scoped RPCs with
  audit logging; moderator access is separately grantable. Profile-phone
  changes use an owner-scoped verified flow.
- Adds named capabilities and scoped grants; protects profile/role updates;
  blocks partner cross-organization access; binds activity-log writes to the
  authenticated actor.
- Restricts the raw finance ledger to finance roles. Public finance RPCs expose
  only explicitly public-safe fields and aggregates; voids are audited
  reversals, not history deletion.
- Adds the dues soft-delete marker, links existing active dues to finance once,
  and records/voids dues through atomic RPCs with audit history. The existing
  `(member_id, year, month)` uniqueness remains in place.

The disposable-database boundary suite is
`supabase/tests/phase4-role-boundaries.sql`. The PGlite harness passed the
role-boundary suite, a non-empty dues-link backfill check, and a second Phase 4
application without duplicate backfill. Because a hosted Supabase staging
branch was unavailable on the current plan, keep PostgreSQL staging/backup and
rollback validation as an open operational follow-up for future migrations.

## Production verification checklist

The earlier 2026-12-06 read-only audit found legacy broad client grants before
Phase 4. The subsequent checks after Phase 4 are recorded above. For any future
database or frontend security change, re-check at least:

1. Anonymous users cannot select raw donor/request/profile phones, member dues,
   medical details, private finance fields, creator IDs or private attachments.
2. Public donor access respects explicit consent and returns only allow-listed
   fields; public counts reveal aggregates only.
3. Authenticated contact RPCs enforce role and organization scope and write
   audit events.
4. Members can read only their own dues/profile; partner organizations cannot
   read or modify another organization's records.
5. Finance entries and dues remain atomic, non-duplicated, and auditable on
   retries, corrections and voids.
6. SQL changes are additive, reviewed against current production schema, backed
   up, and have a documented rollback approach.

Do not restore broad base-table grants as a workaround for UI errors. Inspect
safe views/RPCs and RLS instead.

## Future migration split (planned, not applied)

The large `schema.sql` can later be split into numbered migrations for clearer
rollouts and rollback tracking:

```
001_initial_schema.sql
002_indexes.sql
003_soft_delete.sql
004_realtime.sql
005_requester_followup.sql
006_donor_privacy.sql
007_request_privacy.sql
008_consent_and_retention.sql
```

This split remains a documentation plan. `schema.sql` and the existing
incremental SQL files remain the current sources until a split is implemented
and verified.

## Phase 5 SQL summary and verification

### `phase5-privilege-hardening.sql`

Phase 1–4 fixed **row** access (RLS) but never audited **operation** access
(`GRANT`). Supabase grants `INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES,
TRIGGER` on every new `public` table to `anon` and `authenticated`. RLS then
decides which rows, but for `TRUNCATE` RLS does not apply at all.

Measured on the live project before the fix:

| Finding | Count |
|---|---|
| Unexpected `anon` write privileges | 123 |
| Unexpected `authenticated` write privileges | 87 |
| Consent views (`public_donors` etc.) writable by `anon` | 3 |

Two exploits were reproduced inside rolled-back transactions:

1. `update public.public_donors …` as `anon` changed the real `donors` row
   (`upazila` became `HACKED`) because view writes are applied to the base table.
2. `truncate public.donations` / `public.site_settings` as `anon` succeeded.

After applying Phase 5 the same statements raise `insufficient_privilege`,
while `select from public.public_donors`, donor registration, blood-request
creation (RPC and fallback), the contact form and the volunteer form all still
work (each re-verified by executing the real statement and rolling back).

### Verification

- `supabase/tests/audit-privileges.sql` — four checks (anon writes,
  `authenticated` writes, writable consent views, permissive default ACLs).
  It **failed before** the migration (210 findings) and **passes after**
  (0 findings).
- `frontend/src/lib/db-privileges.test.ts` — the same rules enforced in CI
  without a database; verified to fail when a `grant all … to anon` line is
  reintroduced.
- **Known limitation:** 12 default-ACL rows belong to `supabase_admin`, which
  the SQL editor cannot modify (`42501` proven). Those only affect tables
  created by that role. The audit reports them separately instead of failing,
  and steps 1–2 must be re-run after any new table is created. The permanent
  fix is to set "Enable automatic RLS" / review default privileges in the
  Supabase dashboard, or create tables as `postgres`.
