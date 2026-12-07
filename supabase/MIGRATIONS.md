# Database Migrations — apply order & notes

All files in this directory are **idempotent** (safe to re-run). Apply them in
this order in the Supabase SQL Editor (or via `supabase db push` if using the CLI).

## Current order

| # | File | Purpose |
|---|------|---------|
| 1 | `schema.sql` | Base schema, tables, RLS, realtime, requester follow-up |
| 2 | `donor-privacy.sql` | `public_donors` view, donor/request contact RPCs + logging (Phase 1) |
| 3 | `requester-followup.sql` | Device-ownership token + secure status RPC (Phase 1) |
| 4 | `phase2-privacy.sql` | **Phase 2** — base-table read lockdown, donor opt-out, leaderboard RPC |
| 5 | `phase2-consent-retention.sql` | **Phase 2** — scheduled retention cleanup + cron |
| 6 | `phase3-roles-finance.sql` | **Phase 3** — 7-tier RBAC, organizations, dues/finance, approval workflow, donor-phone lockdown |
| 7 | `phase4-public-ledger-permissions.sql` | **Phase 4 (draft; not applied)** — scoped capabilities, consent-only donor projection, private finance ledger, atomic dues and audit |

`enable-realtime.sql` is optional and only needed if the base-table realtime
publication is re-enabled (it is currently disabled for privacy reasons — the
frontend uses safe-view polling instead).

## Phase 2 SQL summary (what changed)

### `phase2-privacy.sql`
- `blood_requests`: `revoke select from anon` + scoped read policy
  (`requested_by = auth.uid() or is_staff()`).
- `public_blood_requests`: view tightened (drops `patient_age`, `patient_gender`;
  already excludes `contact_phone`, `hemoglobin`, `disease`, `requested_by`).
- `donors`: scoped read policy (`user_id = auth.uid() or is_staff()`).
- `public_donors`: view now respects `public_visible` opt-out flag.
- `donors.public_visible` column (opt-out from the public directory).
- `profiles`: read scoped to owner/staff (no more public phone/email).
- `public_volunteers`: safe view (no phone/email) + `revoke select from anon`.
- Phase 2 introduced public `get_donor_leaderboard(int)` and per-donor `get_donor_donation_count(uuid)` RPCs; Phase 4 revokes both because the donor-directory consent does not include public photos, rankings, or donation totals.
- `get_donor_contact(...)`: now also rejects unavailable donors.
- `prune_contact_events(int)`: contact-event retention helper.

### `phase2-consent-retention.sql`
- `run_retention_cleanup()`: applies the retention policy (90d contact events,
  180d activity logs, 180d soft-deleted hard-delete, 365d request archival).
- Schedule it with pg_cron (see the file's header comment).

### `phase3-roles-finance.sql`
- **৭ টিয়ার রোল:** `founder, president, general_secretary, cashier, moderator,
  partner_org, member` (legacy `admin` = founder-level; `user`/`donor` → `member`)।
- **নতুন টেবিল:** `organizations` (সহযোগী সংগঠন), `dues_payments` (মাসিক চাঁদা),
  `finance_transactions` (ভাউচার/আয়-ব্যয়, স্বয়ংক্রিয় `VCH-YYYY-NNNN`), `approval_requests`।
- **profiles:** `org_id`, `member_no` (স্বয়ংক্রিয় `SC-YYYY-NNNN`), `blood_group`,
  `address`, `upazila`, `joined_at`, `is_active`।
- **হেল্পার:** `is_admin` (founder/president) • `is_staff` (+GS/cashier/moderator) •
  `is_officer` • `is_finance` (cashier+) • `is_partner` • `my_org_id` • `has_role` •
  `set_member_role` / `set_member_status` (রোল পরিবর্তন শুধু ফাংশন দিয়ে — audit লগসহ)।
- **ডোনার নম্বর লকডাউন:** `get_donor_contact` এখন শুধু authenticated স্টাফ/নিজ-সংগঠনের
  সহযোগী প্রতিনিধি — **ভিজিটররা আর নম্বর পাবে না**; প্রতিবার `accessed_by` সহ লগ।
  ড্যাশবোর্ডের জন্য `get_donor_phone(uuid)`।
- **privilege-escalation ফিক্স:** profiles INSERT/UPDATE কলাম-লক (role/org_id সরাসরি
  বদলানো যায় না)।
- **RLS:** চাঁদা = নিজের/finance • ফিনান্স = লগইন করা সদস্য (ভিজিটর নয়) •
  সহযোগী সংগঠন = শুধু নিজ সংগঠনের ডোনার (restrictive policy)।

## Phase 4 SQL summary (`phase4-public-ledger-permissions.sql`)

**Status: draft in this branch; not applied to the live Supabase project.** The script is additive to the Phase 3 tables and is intended to run last, after Phase 3.

- Public donor names are shown only after explicit opt-in. The public view is allow-listed to `id`, name, blood group, district, and upazila; it excludes phone, age, gender, photo, availability, donation history, and consent metadata. Public availability and total donor counts use aggregate-only RPCs. Per-donor leaderboard and donation-count RPCs are revoked.
- Raw donor-phone and profile-phone SELECT are removed from all client grants; donor-contact access goes through audited, role- and organization-scoped RPCs, with moderator access separately grantable. Profile phone changes remain OTP-verified through an owner-scoped RPC. Raw finance reads are restricted by RLS to finance roles.
- Adds named role capabilities and scoped grants; protects profile/role updates behind verified RPCs; prevents partner representatives from reading other profiles or crossing organization boundaries; and replaces client-writable activity logs with a staff-checked RPC bound to `auth.uid()`.
- Makes the raw finance ledger private to finance roles. Public ledger RPCs expose only explicitly-public entries and safe aggregates; voids create audited reversals instead of deleting transaction history.
- Adds `dues_payments.deleted_at` (missing on the current live table), backfills a missing finance link once per active dues row, and uses atomic RPCs for recording/voiding dues with an audit trail. The existing `(member_id, year, month)` uniqueness remains unchanged.
- **Deployment order matters:** apply Phase 4 only after reviewing and testing it against a production-like copy, and before deploying frontend code that calls its RPCs or filters dues by `deleted_at`. Do not apply it automatically from the app.

The disposable-database regression suite is `supabase/tests/phase4-role-boundaries.sql` (run with the header's `psql` command as database owner). The PGlite harness in the development environment passed the role-boundary suite, a non-empty dues-link backfill smoke check, and a second Phase 4 application without duplicate backfill; PGlite does not replace validation on a PostgreSQL staging copy.

## ⚠️ IMPORTANT — verify against production

The production database must be reviewed against the complete migration order
before deploying this branch:

1. Without Phase 2, the old wide-open `"Public blood request read"` policy
   stays active and anonymous users can read raw `blood_requests` rows.
2. The frontend queries `public_donors` / `public_blood_requests` /
   `public_volunteers`; missing views cause those pages to fail.
3. The live Phase 3 `dues_payments` table currently has no `deleted_at`, while
   the dues UI filters on that column. Until Phase 4 adds it, the dues queries
   fail. Phase 4 RPCs and the reduced donor view shape are also deployment
   dependencies.
4. A read-only live audit on 2026-12-06 found broad client grants still
   include `donors.phone` for authenticated users, `profiles.phone` for anon
   and authenticated users, and raw finance fields for authenticated users;
   the existing donor INSERT policies are also permissive. Applying the
   frontend alone does not close these database boundaries.

**Phase 4 has not been applied live.** Do not deploy the Phase 4 frontend until
the migration is reviewed and applied to a PostgreSQL staging copy, its
regression suite passes there, and production rollout is approved. Do not
execute migrations from application code. Run approved migrations manually in
the Supabase Dashboard > SQL Editor, in the order above.

## Future migration split (planned, not yet applied)

The large `schema.sql` can be split into numbered migrations for cleaner
deployments and rollbacks:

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

This is a documentation-only plan — `schema.sql` remains the single source of
truth until the split is performed and verified against production.
