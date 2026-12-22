# Phase 1 — hosted preflight evidence, 2026-12-17

**Decision: HOLD deployment.** All hosted calls in this continuation were
read-only metadata operations through the connected Supabase app. No user,
donor, medical, financial record or token was read. No migration, fixture,
configuration update, backup operation or deployment was executed.

## Observed project state

| Target | Service status | PostgreSQL version | Required tables | Core prerequisite functions |
|---|---|---|---|---|
| Production | ACTIVE_HEALTHY | 17.6.1.147 | 24/24 present | `auth.jwt()`, `has_permission(text,uuid)`, `review_finance_approval(uuid,boolean,text)` present |
| `shantichakra-staging` | ACTIVE_HEALTHY | 17.12.0.002 | 6/24 present | Auth JWT and capability helper present; finance approval RPC absent |

These are **existence checks**, not full schema/type equivalence or runtime
proof. In particular the new column assertions in `phase15-preflight.sql`
were verified locally, not executed against hosted projects in this pass.

### Staging tables present in the 24-table prerequisite set

`profiles`, `donors`, `donations`, `organizations`, `role_permissions`,
`user_permission_grants`.

### Staging tables missing in that set

`approval_requests`, `blogs`, `blood_requests`, `campaign_donors`, `campaigns`,
`committee_members`, `contacts`, `donation_methods`, `dues_payments`, `events`,
`faqs`, `finance_transactions`, `gallery`, `invitations`, `media_coverage`,
`site_settings`, `testimonials`, `volunteers`.

This does not inventory every public table. Presence does not imply that the
six existing tables have all production columns, policies or constraints.

### Why staging must not be bootstrapped blindly

Its migration history contains a **Phase 11 fixture-only** baseline followed
by record-integrity and batch-history migrations and staging parity patches:

- `20261216185511 phase11_staging_fixture_only`
- `20261216185530 phase11_record_integrity`
- `20261216185649 phase11_batch_history_fix`
- `20261216185946 stage_phase11_role_and_profile_parity`
- `20261216190002 stage_phase11_donor_and_ledger_parity`

Replaying the local baseline on top can collide with these fixture-specific
objects and does not constitute a reviewed schema reconciliation. No attempt
was made to modify, reset or replace this project.

## Production metadata audit (limited scope)

- Public ordinary tables with RLS disabled: **none returned**.
- Explicit `anon` table grants for UPDATE/DELETE/TRUNCATE/TRIGGER/REFERENCES:
  **0**.
- Explicit `authenticated` table TRUNCATE grants: **0**.
- `pg_cron` extension: **installed**. This does not attest that any particular
  job is scheduled, active, running successfully or meeting retention SLAs.
- `scbs_session_is_verified()` was not among returned public function names;
  Phase 15 is not demonstrated to be installed.

These catalog observations **do not prove** effective-role RLS behavior,
SECURITY DEFINER safety, column-level access, all inherited/PUBLIC privileges,
TOTP setup/recovery, or successful backup/PITR restore.

## Safe next rollout steps

1. Have the owner approve a staging reconciliation/reset strategy. Preserve
   the existing fixture-only environment until its purpose/data-retention
   needs are understood. Do not copy production PII to staging.
2. Obtain a schema-only production comparison covering columns/types,
   constraints, policies, grants, triggers and function bodies, with secrets
   redacted. Build and review a targeted reconciliation against staging.
3. Run the enhanced read-only `supabase/tests/phase15-preflight.sql` on the
   reconciled staging target; then apply Phase 15 there, not production first.
4. Use synthetic Auth accounts for real TOTP enrollment, AAL1/AAL2 and recovery,
   permission revocation, multi-role PostgREST and browser/mobile workflows.
5. The owner/operator must record recoverable hosted backup availability,
   restore rehearsal evidence and recovery authorization. The connector's
   exposed tools do not provide a hosted backup/PITR inventory or backup restore
   operation; project pause/restore is **not** a backup restore substitute.
6. Verify phone numbers and payment QR beneficiary through the responsible
   people. Do not make calls/payments or invent a verification date.
7. Only then authorize production migration/deployment and verify GitHub CI
   required checks and live smoke tests.

## Local improvements made during this continuation

- Added 40 tests of the actual donor/request phone API handlers: input
  validation before RPC, normalized `tel:`/WhatsApp destinations, denied and
  missing records, malformed RPC output, rate limits, generic errors, HTML
  recovery and private response headers. RPCs are mocked; no real calls made.
- Enhanced migration preflight to fail on missing columns as well as tables
  and core RPCs, including the `activity_logs` write contract.
- Strengthened migration idempotence/transactional rollback comparisons to
  include **relation grants, RLS flags and trigger definitions**, not only
  function bodies/function grants.
- Full local PostgreSQL runner passed after those changes, including the
  existing 29 behavioral groups and local clone/restore drill.

See the main three-phase audit for the overall acceptance status. This is an
evidence note, not a fourth phase or a claim that Phase 1 release is complete.

Final local verification in this continuation: typecheck and zero-warning lint
PASS; `vercel-build` PASS (SQL structure, production build and built regression
suite), **493 tests passed / 1 history-dependent test skipped**, 68 files passed /
1 skipped. `git diff --check` clean. No hosted write or deployment.

Subsequent local recovery work added a cold full-cluster archive restore after
source-directory deletion, with 39-table and security-metadata comparison plus
post-restore authorization checks. See [recovery evidence](PHASE1-RECOVERY-DRILL-2026-12-17.md).
This strengthens the local gate only; no hosted blocker listed above is closed
by it.

## Reconciliation tooling prepared after the hosted check

`supabase/tests/phase15-schema-inventory.sql` now produces a read-only,
public-schema metadata inventory. `scripts/schema-diff.mjs` compares two such
JSON values offline and reports missing/unexpected objects plus changed
signature fields. It does not output or execute migration SQL. Function
source, expressions, default values and function configuration values are
hashed; business rows and credentials are not queried.

This tooling was **validated locally**, not run against the hosted projects in
this continuation. Seven comparator/CLI tests pass, and real PostgreSQL drift
in a synthetic column plus disabled RLS is detected. The full database suite
(29 security groups, preflight, rollback/idempotence and both restore gates)
passes afterwards. SQL suite structure and `git diff --check` pass too.

Capture approved production/staging inventories next and review every diff
before preparing a targeted staging reconciliation. Owners/extensions/version
and deparser differences may require review, not automatic suppression. The
inventory is public-schema-focused, not a complete Auth/Storage/project backup
or effective-permission audit. Usage and explicit limits are in
[`scripts/db-tests/README.md`](../scripts/db-tests/README.md#metadata-inventory-and-offline-schema-reconciliation).

## Latest read-only recheck

Staging still has the same 18 missing prerequisites listed above. Catalog checks
on both projects return false for Phase 15 `scbs_session_is_verified()` and
Phase 16 `review_donor_import_phones(text[])`. No migration/schema/data/config
write was performed. ACTIVE_HEALTHY means service status, not schema readiness.
Vercel metadata production READY still points to base commit 1ca0e835, not local
changes. Keep deployment on HOLD pending approved staging reconciliation,
actual Auth/PostgREST tests and release evidence.

## Authorized staging-only reconciliation: safety gate result

The user approved staging-only repair conditional on prior drift/recovery review,
no existing data deletion, no destructive changes without stopping, and no
production/deployment/PR/merge changes. Only read-only catalog/aggregate queries
have been performed under this approval; no hosted write occurred.

Observed full staging inventory has **7 ordinary public tables**, including
`activity_logs` outside the previously counted 24-table prerequisite set. The
18 missing prerequisites remain unchanged. Existing data counts:

| Table | Rows |
|---|---:|
| profiles | 3 |
| donors | 2 |
| donations | 0 |
| organizations | 0 |
| role_permissions | 4 |
| user_permission_grants | 0 |
| activity_logs | 1 |

No record identities, names, contact values or business-row payloads were
retrieved. Counts are exact aggregates, not reltuples estimates (-1 on these
unanalyzed tables).

Blocking integrity differences:
- All **3 existing profiles lack a matching auth.users record**. Staging profile
  IDs default to gen_random_uuid() and currently have no auth.users foreign key.
  The app baseline expects profiles linked to real Auth identities. Enforcing a
  validated FK cannot preserve these rows in place without an explicit identity
  mapping or a fixture-preservation/rebuild strategy. Inventing Auth users or
  deleting/remapping these profiles is not an authorized additive repair.
- Both existing donors have missing/blank phone values. Existing donor phone is
  nullable; the full baseline requires non-null valid registration/contact data.
  Blood group/upazila and many other baseline columns are entirely absent.
  Guessing phone numbers or blood groups to force NOT NULL parity is prohibited.
- Organizations have only id/type/status; profiles/grants and donation tables are
  also fixture-shaped, not just missing the 18 new relations. Blindly running
  schema.sql would preserve missing existing columns, replace helpers/triggers
  and execute data UPDATE statements. It is not a safe reconciliation.
- No recoverable hosted snapshot/PITR or restore-test evidence is available from
  exposed connector tools. Prior local cold restore does not establish hosted
  recovery readiness. Service ACTIVE_HEALTHY does not answer this gate.

**Decision: STOP before hosted DDL/data changes, as authorized.** Resolve fixture
identity/contact preservation and recovery readiness first. Viable next plans:
(a) explicitly approved preservation/archive of original staging fixtures and
rebuild of its application schema, with independently verified recovery; or
(b) an explicitly approved separate clean staging environment while this fixture
project remains untouched. Either requires a new scope decision; no project,
branch, archive, schema, account or migration has been created by this pass.

### Fixture-preserving rebuild proposal (review only)

Following the user's `preserve_then_rebuild` choice, the proposal is recorded in
[`STAGING-PRESERVE-REBUILD-PLAN-2026-12-17.md`](STAGING-PRESERVE-REBUILD-PLAN-2026-12-17.md)
with the ordered 27-source review manifest
[`staging-rebuild-review-manifest-2026-12-17.json`](staging-rebuild-review-manifest-2026-12-17.json).
Neither is an executable migration or execution approval. Hosted recovery,
dependency isolation and a synthetic archive/rebuild/reverse rehearsal remain
mandatory gates. No hosted writes or new resources were made.
