# Database Migrations — apply order, live status, and safety notes

Migration files are managed manually. Do not run the entire list blindly against
an existing database; first inspect its schema and migration history, then apply
only reviewed, missing changes. Never execute migrations from application code.

## Prepared Phase 1 release migration — NOT applied live

`phase15-release-security.sql` is prepared and tested in an isolated PostgreSQL
17.12 cluster, **not applied to hosted staging or production**. It adds
DB-side privileged-session/AAL2 checks (legacy admin, founder, president,
cashier), capability/legacy-role helper parity, authenticated mutation guards,
a fail-closed NULL-role approval check, soft-delete-only campaign client grants,
and public organization/group-count aggregate RPCs. Auth factor enrollment and
own-profile reads remain available so setup does not require an existing AAL2
session. General secretary/moderator/member policies are not changed to require
MFA. This is not a complete hosted Auth or read-access audit.

Required rollout order:

1. Verify hosted target schema using `tests/phase15-preflight.sql` (read-only).
   Record previous function definitions/ACLs and backups, not only hashes.
2. Capture `tests/phase15-schema-inventory.sql` on approved targets and compare
   the returned JSON values offline with `node scripts/schema-diff.mjs expected.json target.json`
   from the repository root. Review the report; it never generates/applies DDL.
   It covers public catalog metadata, not full Auth/Storage/project equivalence.
   Reconcile the existing hosted staging schema without blindly replaying the
   baseline; use synthetic accounts, never copy production donor/medical PII.
3. Run migration and negative/aal1/aal2/role/token/concurrency checks on staging;
   test actual TOTP enrollment, recovery and PostgREST integration.
4. Verify an actual recoverable hosted backup and owner-approved recovery plan.
   The local clone/restore drill does **not** attest to hosted PITR availability.
5. Apply phase15 once to production only after these gates. Deploy frontend;
   the group-count UI handles a missing new RPC safely during rollout.
6. Verify privileged uploads, reviewer routing and real accounts. Do not
   remove MFA/grants to work around a failure; restore the reviewed baseline
   or forward-fix with an authorized maintenance account.

The Phase 1 local runner also exposed three baseline bootstrap defects:
`schema.sql` used `donation_methods.deleted_at` before adding it;
Phase 5 assumed an optional legacy `contact_messages` table existed; Phase 9
had an uncommented continuation line and non-idempotent volunteer policy.
These are corrected **for fresh replay**. Do not reapply these older migrations
to production just because the repository files changed. Audit helper SQL's
nested aggregate and Phase 8 test's text-as-boolean variable were corrected too.

Current evidence/limits: `../scripts/db-tests/README.md` and
`../docs/WEBSITE-AUDIT-3-PHASE-2026-12-17.md`.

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
| 21 | `phase18-committee-tier.sql` | কমিটি স্তর (`tier`): founder · advisor · president · secretary · executive; সাথে `term`, `bio`, `bio_en`, `socials`, `is_active`। `category` + `role` লেখা দেখে **ব্যাকফিল** (২০২৬-১২-২৮-এর ডেটায় প্রত্যাশা: ৫ / ০ / ১ / ১ / ১৬)। check constraint + `(tier, "order")` আংশিক ইনডেক্স। RLS অপরিবর্তিত (public read, লেখা `can_manage_content()`); `scbs_verified_mutation` গার্ড কেবল `auth.uid()` থাকলে আটকায়, তাই postgres-চালিত ব্যাকফিল বাধা পায় না। **Applied live 2026-12-30 as `20261230120243`** after a `BEGIN … ROLLBACK` dry run (14 columns, check constraint and index created as intended; the four RLS policies on the table are untouched and `set local role anon` still reads every row). The table held **zero rows**, so the backfill was a no-op; `phase18-committee-seed.sql` then seeded the 22 people previously hard-coded in `frontend/src/data/site.ts` (4 founder · 0 advisor · 1 president · 1 secretary · 16 executive, রাহাত আহমেদ/আহমদ merged into one secretary row, photos for the two who had one). Undo the seed with `delete from public.committee_members where term = '২০২৬–২০২৭';`. |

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

## Prepared Phase 2 import review — NOT applied live

`phase16-import-review.sql` follows the reviewed Phase 15 baseline. It adds only
`review_donor_import_phones(text[])`, bounded to 1–500 valid numbers. It requires
a globally scoped `donors.manage` capability through Phase 15's active-session /
MFA-aware `has_permission`. Partners' organization-scoped capabilities alone do
not authorize a global comparison. Existing cashier/moderator donor managers
retain that capability; no new role grants or direct phone-read grants added.

The SECURITY DEFINER query deliberately compares submitted normalized numbers
against non-deleted donor records and returns only input ordinal + match boolean,
never stored phones/identities. This still reveals match membership to authorized
import managers; use only for submitted import data. No anonymous execute grant.

Local PostgreSQL tests cover normalized match/nonmatch, result columns, malformed/
empty/oversized/multidimensional arrays, ordinary member/partner/anonymous denial,
founder aal1 denial and authorized aal2 manager access. Full existing 29-group
security suite plus clone/cold restore also pass locally. Hosted PostgREST/Auth
integration and review remain required. **No hosted application has occurred.**

Frontend import now fails closed if this RPC is missing, denied or incomplete.
Rollout must apply and validate the reviewed DB migration before deploying that
frontend. Capture definitions/ACLs and backup, apply on approved staging first,
use synthetic CSV/roles, verify absence of raw donor fields and then obtain
production approval. Never run the full baseline blindly.

Rollback: redeploy the previous frontend first if restoring its import behavior
is explicitly approved, then `drop function public.review_donor_import_phones(text[]);`
on the approved target. The migration changes no stored donor data. Old frontend
bypasses this preview, so rollback is a policy decision, not an automatic retry.

Duplicate review is a point-in-time preview, repeated before insertion, **not an
atomic uniqueness constraint**. Concurrent imports can still race. A global
unique phone rule could merge legitimate/shared-contact records and is not
introduced without an organization decision. Do not claim exactly-once import.

## Request alerts and claims (Phase 17) — objects present, delivery unverified

**2026-12-25 update:** a read-only check of the production project found
`request_alerts`, `request_claims` and `alert_settings`, the
`scbs_queue_request_alert` trigger, the `shantichakra-request-alerts` cron job,
the related functions and two Vault secrets whose names mention Telegram.
`request_alerts` had no rows, so **no alert has been sent yet**; the hosted
end-to-end test below is still the gate. The applied-migration history has no
Phase 17 entry, so these objects were most likely applied by hand in the SQL
editor; record the date and approver here before treating the section as done.

`phase17-request-alerts.sql` tells the team's Telegram group about each new
blood request and lets one staff member take responsibility for it. It does not
depend on Phase 15 or 16. It needs `pg_net`, `pg_cron` and Supabase Vault.

- **Message:** blood group, upazila, needed date and links by default. An
  administrator can switch on, in the dashboard (`alert_settings`, set with
  `set_alert_settings`, admins only), the units, hospital, contact name and
  contact phone. Illness, the free-text note and the patient's name never leave
  the database. Everything optional is off until an administrator turns it on.
- **Never blocks a request:** any alert failure is caught; the request is saved.
- **Outbox:** `request_alerts` records each attempt. The five-minute job
  `shantichakra-request-alerts` retries up to five times within six hours. At
  most ten messages go out per ten minutes; the rest wait for the job.
- **Claims:** `request_claims`, reached only through
  `list_active_requests_for_staff`, `claim_blood_request` and
  `release_blood_request` (active staff; release by the holder or an admin).
  Neither table is readable or writable by `anon` or `authenticated`.

Setup, in this order:

1. Apply the file, then deploy the frontend. The dashboard list shows a load
   error if the frontend is deployed first.
2. In the Supabase dashboard open Integrations → Vault and add the secrets
   `telegram_bot_token` and `telegram_chat_id`. Never put either in Git, chat or
   a Vercel variable. Nothing is sent until both exist.
3. Submit a test request, confirm the message arrives, then remove the request.

`phase17-alert-status.sql` (applied 2026-12-29) adds the admin-facing side:

- `alert_delivery_status()` — admins only; returns whether the vault is
  configured, the last send attempt, how many messages went out in 24 hours, how
  many are waiting or failed, Telegram's last HTTP status and whether the retry
  job is healthy. Counts and timestamps only — no request data.
- `send_test_alert()` — admins only; posts one fixed test message through the
  same vault secret and `pg_net` path as a real alert.

Both are surfaced in the dashboard's **Telegram সতর্কতা** card, so nobody needs
the SQL editor to answer "is the bot still working?".

To check delivery from SQL (contains no personal data):
`select created_at, attempts, sent_at, last_error from public.request_alerts order by created_at desc limit 20;`

To stop alerts at once, delete the `telegram_bot_token` secret. Full rollback,
after redeploying the previous frontend:

```sql
select cron.unschedule('shantichakra-request-alerts');
drop trigger scbs_queue_request_alert on public.blood_requests;
drop function public.scbs_queue_request_alert(), public.dispatch_request_alerts(),
  public.scbs_send_request_alert(uuid), public.scbs_post_telegram(text),
  public.list_active_requests_for_staff(), public.claim_blood_request(uuid),
  public.release_blood_request(uuid);
drop function public.get_alert_settings(), public.set_alert_settings(boolean, boolean, boolean, boolean);
drop table public.alert_settings;
drop table public.request_claims, public.request_alerts;
```

`scripts/db-tests/request-alerts.mjs` covers the message content (including the
admin-only optional lines), retry, cap, flood, unconfigured and broken-sender
cases and the claim permissions. It uses
stand-ins for `pg_net` and Vault, so real delivery needs the hosted test above.

## site_settings.emergency_verified_on / emergency_verified_by (2026-12-29)

`supabase/site-emergency-verified.sql` (already applied) adds the two columns the
`/emergency` page reads. An officer sets the date and their name in
**Admin → সেটিংস → জরুরি নম্বরের সর্বশেষ যাচাই**; the public page then shows
"তালিকা সর্বশেষ যাচাই: <তারিখ> · <নাম>" and, once the date is more than
`EMERGENCY_STALE_DAYS` (120) days old, an amber "call ahead" warning. Leaving
the field empty shows no date at all — never a guessed one.

Rollback:

```sql
alter table public.site_settings
  drop column if exists emergency_verified_on,
  drop column if exists emergency_verified_by;
```

## page_views — cookie-free traffic counters (2026-12-29)

`supabase/traffic-counters.sql` (already applied) answers the two questions the
society actually asks — "how many page opens this week?" and "how many opened
the request form but did not post?" — without a third-party tracker and without
a cookie:

- `page_views(day, path, hits)` — one row per day and path. No IP, no user
  agent, no session id, so nothing can identify a visitor.
- `log_page_view(text)` — granted to `anon`; ignores anything that is not an
  internal path. `POST /api/track` calls it, same-origin only, and always
  answers `204`, so a counter failure is invisible to the visitor.
- `traffic_summary()` — admins only; today / last 7 days / the 7 days before,
  the eight busiest paths and the request-form funnel.

`TrafficPing` (root layout) skips `/admin`, `/dashboard`, the auth pages and any
browser sending Do-Not-Track, and stays silent outside production builds. The
dashboard card **সাইটের ভিড় (কুকি ছাড়া)** shows the numbers; GA4 remains
optional on top of this.

Rollback:

```sql
drop function if exists public.traffic_summary();
drop function if exists public.log_page_view(text);
drop table if exists public.page_views;
```
