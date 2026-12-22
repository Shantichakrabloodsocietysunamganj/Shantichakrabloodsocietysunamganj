# Staging fixture preservation and rebuild — proposed plan

**Status: PLAN ONLY — not an executable or approved migration.**

The user chose: preserve existing staging fixtures, prepare an exact
migration/rollback plan and show it **before application**. This supersedes the
earlier staging-only repair permission for the consequential rebuild step.
No hosted DDL, data movement, backup, account creation or rebuild has occurred.
Production, deployment and PR/merge are outside this plan's execution scope.

## 1. Target and scope

- Authorized planning target: `shantichakra-staging`, ref
  `yzrbizhxugzvfnffnqeu`.
- Forbidden write target: production `shwtkhmaxemldmsvgvdp`.
- Preserve every existing application fixture row, UUID, NULL and duplicate,
  including orphan profiles and missing donor phones. Do not fabricate Auth
  identities, contact data, blood groups, dates or consent to satisfy constraints.
- Build a fresh application schema only **after** fixture objects have been
  preserved under a reviewed, reversible manifest. Do not copy production data.
- Do not create a project/branch, change billing, pause a shared Vercel project,
  change production environment variables, send messages or deploy anything.

## 2. Last observed state — revalidate before execution

These are the prior read-only observations, not a fresh execution-time lock:

| Existing public table | Rows |
|---|---:|
| profiles | 3 |
| donors | 2 |
| donations | 0 |
| organizations | 0 |
| role_permissions | 4 |
| user_permission_grants | 0 |
| activity_logs | 1 |

All three profile IDs have no matching `auth.users` row; both donor fixtures have
missing/blank phones. Core columns and constraints differ, and 18 prerequisites
are absent. A zero row count is still an object to preserve: definitions,
constraints, policies, grants and dependencies matter.

Do **not** run `schema.sql` on those existing tables. Its `IF NOT EXISTS` clauses
do not reconcile their missing columns; it also contains UPDATE statements,
helper replacements and an Auth trigger replacement. A complete baseline is
only a candidate for the isolated, newly emptied application namespace after
explicit preservation/rebuild approval.

## 3. Mandatory gate A — recovery and dependency evidence

All items below must be available before producing an apply-ready migration:

1. Confirm the exact staging ref in the authorized connection/tool input and
   dashboard. A database named `postgres`, a user-set SQL variable or a table
   fingerprint is not independent proof of project identity.
2. Obtain owner/operator evidence of a recoverable hosted backup, timestamp,
   retention, restore authorization and a successful restore verification on an
   isolated target. A same-database archive is **not** a hosted backup/PITR.
   The current connector does not expose backup/PITR inventory/restore tools;
   its project pause/restore operation must not be used as a backup substitute.
3. Capture a protected schema-only snapshot covering all application relation
   definitions, indexes/constraints, sequences and their ownership/current
   state, functions/signatures/owners/configuration, triggers/enabled state,
   RLS/policies/ACLs/default privileges, publications, scheduled jobs,
   extension membership and externally referencing dependencies. Capture full
   definitions for recovery in protected operator storage, not only hashes.
   Review for embedded credentials before any export; do not put them in Git.
4. Determine all dependencies through `pg_depend`/`pg_rewrite`/`pg_trigger`,
   including Auth triggers, public views/functions and Realtime publication
   membership. A moved table's OID remains the same: existing views, FKs and
   publications can still point to it, and SQL/PLpgSQL bodies with textual
   `public.*` names do not automatically become archive-qualified.
5. Establish a staging-only write/registration maintenance window and identify
   all staging consumers. Do not pause a Vercel project serving production or
   alter a shared environment variable to obtain this window. If staging
   consumers cannot be isolated, stop.
6. Capture protected canonical row-multiset fingerprints and exact counts for
   all seven tables, preserving duplicate rows and NULLs. Counts alone are
   insufficient. Do not return names, phones, UUIDs or row payloads to chat,
   public logs, monitoring or source control. Recheck under migration locks.

**Current gate result: OPEN.** The hosted recovery evidence and full dependency
snapshot have not been obtained. No assumption about backups is made from
`ACTIVE_HEALTHY` or the local 39-table restore test.

## 4. Proposed migration design — requires a separately reviewed artifact

### A. Freeze the review package

`staging-rebuild-review-manifest-2026-12-17.json` records the 27 ordered baseline
SQL files and their working-tree SHA-256 values. This freezes review inputs,
**not** an apply script. It also records the current branch/base commit; SQL
changes are uncommitted and must be reviewed with the patchset.

The apply artifact must have its own approved hash, explicit target binding,
preconditions, dependency manifest and matching rollback artifact. Any source
or target drift invalidates approval and requires review again.

### B. Preserve originals without rewriting fixture data

Proposed mechanism: move the **explicitly enumerated fixture objects** to a
private, uniquely named archive schema after all gates pass. A future artifact
must select and record an unused archive name; do not use `IF NOT EXISTS` to
silently reuse an unrelated archive. Preserve tables/OIDs, their rows and the
required sequences/functions/views as an exact manifest, not wildcards.

Before changing access, save original ACLs/owners/RLS/default privileges and
publication membership. The archive must be excluded from PostgREST exposure
and unauthorized SQL/Realtime access: no PUBLIC/anon/authenticated or unnecessary
service-role access to its schema, relations, sequences or executable functions.
Preserve original ACLs securely for rollback rather than assuming they remain
appropriate for an archive. Resolve public view/function/trigger references
that could still expose or mutate the archived objects. If any unowned or
extension-managed dependency cannot be isolated safely, stop.

An archive is a protected data-preservation artifact, **not** a second working
legacy application. Do not invoke its old trigger functions against the rebuilt
`public` schema. Preserve definitions/enabled state so the original environment
can be restored by a separately tested rollback.

### C. Construct the clean application schema

Only after preservation is verified, construct the new application objects from
the reviewed baseline order, followed by Phase 15 and Phase 16. Do not import
original orphan profiles or incomplete donors into the new operational tables.
They stay intact in the archive pending a separate, explicit data-mapping
policy; the new application UI will not automatically display those fixtures.
This visible behavior change requires rebuild approval.

The 27 source files are **not** to be pasted as one blind replay:

- Inventory their BEGIN/COMMIT boundaries and produce a transaction-safe,
  reviewed consolidated artifact. Do not strip transaction keywords with a
  general regex, or assume separate connector calls share a transaction.
- Separate external/scheduler effects. Phase 6.14 contains `pg_cron` setup and
  a retention schedule. Install reviewed schema/functions first; do not enable
  jobs to delete retained fixtures/archive or send anything during rebuild.
  Preserve existing schedule definitions/enabled states for rollback. Scheduler
  activation needs its own approved staging validation after commit.
- Preserve managed Auth/Storage/extension schemas. Review the baseline's exact
  application Auth-trigger replacement; do not move/drop the Auth schema or
  disable unrelated platform triggers. Require an explicit dependency plan.
- Use short lock-acquisition/statement budgets and fail on lock contention.
  Never leave a partially archived/rebuilt schema across unreviewed per-file
  commits. If the provider cannot run the reviewed atomic artifact within its
  limits, stop and use an approved operator migration procedure.
- No DROP SCHEMA, TRUNCATE, wildcard CASCADE, default sample phone/blood group,
  invented consent, policy bypass or relaxed validation to make the rebuild pass.

### D. Validate before allowing commit

Within the approved migration transaction where possible:

- Verify archived row fingerprints/counts/constraints, UUIDs and NULLs are
  unchanged. Recheck private ACLs/exposure, dependency closure and publication
  exclusions. Old orphan/incomplete fixture records must remain preserved.
- Verify all required tables/columns/types/FKs/defaults/indexes/RLS/policies,
  owners/ACLs, trigger definitions and Phase 15/16 signatures against the
  reviewed expected schema; existence alone is not parity.
- Run Phase 15 preflight and read-only inventory comparison. Compare against
  the tested local target, not against a production schema assumed canonical.
- Confirm no unexpected scheduled jobs, grants, public/archive leaks or calls
  to external services. Check that no unrelated schemas/objects changed.
- Inject a failure in the **local rehearsal** and prove complete rollback.
  Never deliberately corrupt or inject failure into the live hosted project
  merely to obtain test coverage.

The existing local regression runner starts with an empty database. It does not
rehearse this archive/rebuild operation and must not be reported as doing so.
A new synthetic fixture-shaped rehearsal with original-table preservation and
rollback checks is required before approval of an executable migration.

## 5. Proposed post-commit staging acceptance

Keep the staging-only maintenance window until these pass:

1. Refresh/verify PostgREST schema cache and check Phase 15/16 RPC discovery.
2. Create explicitly authorized **synthetic** staging Auth accounts; exercise
   actual TOTP enrollment/AAL1-AAL2/recovery and server-authorized role/own-vs-
   other-org sessions. Do not map orphan fixture IDs to real people by guesswork.
3. Exercise import duplicate preview, denied roles, malformed batches, scoped
   CSV/receipts, contact tokens, consent withdrawal, financial second approval,
   reversal links and permission history with synthetic data only.
4. Prove archived fixtures are inaccessible through REST, Realtime and ordinary
   authenticated/anonymous SQL roles. An owner-only catalog query is not proof
   the REST boundary is safe.
5. Run browser/mobile/keyboard/contrast checks against that approved staging
   deployment. This plan does not authorize a deployment or production update.
   If no staging-only deployed consumer is approved, report that gate blocked.
6. Enable only reviewed staging schedules after their scope and retention rules
   are validated. Run no notification/payment/phone test without its separate
   permission/destination/cost/consent decision.

## 6. Rollback design

### Failure before commit

ROLLBACK the entire reviewed artifact. Verify original public object identity,
rows/fingerprints, ACLs/RLS, triggers, publications and schedules match the
captured pre-change state. No original fixture changes should have committed.
A connector timeout/lost response is **unknown outcome**, not proof of rollback:
inspect catalog state before any retry; do not blindly replay the artifact.

### Failure after commit, before reopening writes

Use the separately rehearsed reverse artifact and independent backup evidence.
Preserve any new objects/rows created during validation in a second private
holding area under a fresh manifest; do not delete them as disposable merely
because they were expected to be synthetic. Remove conflicting new operational
object names only by the reviewed reverse plan, then restore original object
names/schema placement/owners, ACLs, policies, Auth-trigger state, publications,
sequence state and schedules from the protected manifest. Verify original data
fingerprints and access behavior before reopening the old staging consumers.

### Failure after reopening writes

Stop: this is no longer a simple namespace rollback. Freeze staging writes,
preserve both original and rebuilt datasets, and obtain an explicit merge/
recovery decision. Do not discard post-rebuild Auth users, payments, receipts,
consent/audit events or other writes. Production remains untouched.

No archive deletion is included in this plan. Archive retention and eventual
removal require separate owner/legal approval after recovery acceptance.

## 7. Decision being requested after this plan

The next step is **preparing and locally rehearsing the exact preservation +
rebuild + reverse artifacts**, and obtaining hosted backup/recovery evidence.
It is not immediate hosted execution. The eventual execution approval must name
staging ref, artifact hashes, maintenance window, archive handling and the
verified recovery evidence. Approval to view this plan is not approval to run it.

## 8. Evidence boundaries

Prepared here: this plan and the frozen SQL input manifest; local hash/JSON
validation only. No new database, snapshot, archive schema, Auth account,
function replacement or hosted migration was created. No production change,
deployment, push, PR or merge was performed. Earlier local build/browser/security
results remain their original evidence; no new functional test pass is claimed
for a documentation-only planning turn.

## 9. Follow-up local design probe

`npm --prefix scripts/db-tests run test:preservation` passed on 2026-12-17.
It starts its own disposable PostgreSQL instance and accepts no connection URL.
The probe confirms the predicted owner-rights view leak after table relocation,
textual-function rebinding, full transactional rollback after an injected error,
and a synthetic committed reverse preserving a new validation row separately.

This covers only two synthetic tables and their deliberately chosen view/function
references. It is **not** the exact seven-table staging preservation/rebuild
rehearsal required above and does not satisfy hosted backup, Auth, cron, API or
Realtime acceptance. The full apply/reverse artifact remains pending protected
staging definitions and dependency evidence. No hosted connection was made by
this probe.
