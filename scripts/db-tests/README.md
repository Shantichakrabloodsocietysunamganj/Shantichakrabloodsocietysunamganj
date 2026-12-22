# Phase 1: disposable PostgreSQL regression runner

```bash
cd scripts/db-tests
npm ci
npm test
```

This always initializes its **own PostgreSQL 17.12** cluster bound to loopback
(port 55439) in a unique temporary directory. It accepts **no production or
staging database URL**. The cluster, clone/restore databases and synthetic
fixtures are removed on exit. Run as a non-root user. Binaries are pinned via
`embedded-postgres` and the lockfile; no credentials or personal data are used.

## What it really verifies

- Applies the repository's ordered baseline to a fresh engine, then the new
  `phase15-release-security.sql` migration; schema syntax/order mistakes fail.
- Read-only Phase 15 preflight, second application/idempotence, transactional
  rollback (function definitions/ACLs, relation ACL/RLS and trigger comparison).
- Existing privilege audit and public-form Phase 8 behavioral suite.
- 29 security groups across anonymous, member, moderator, partner, general
  secretary, cashier, president, founder, legacy admin and inactive/no-profile
  sessions. These use `SET LOCAL ROLE` plus simulated **trusted** Auth claims.
- Privileged aal1 vs aal2, own profile access for MFA setup, role restrictions,
  cross-org/suspended partners, reviewer grant expiry/revocation, public
  aggregates, phone-token pending/approval/withdrawal/expiry and denied raw PII.
- Real multi-connection dues idempotence and second-reviewer concurrency; one
  linked income/reversal only; threshold, self-approval, replay and direct
  status-update protection.
- Full local database snapshot cloning, deliberate corruption of synthetic
  profiles, restoration to a separate database and profile/ledger/function
  digest comparison. This is a **local clone/restore drill**, not proof of a
  downloadable backup, disaster recovery on another host or hosted PITR.

## Explicit limits

The bootstrap implements minimal `auth.uid()`, `auth.jwt()`, `auth.role()` and
`auth.users` contracts. It is not GoTrue, PostgREST, TOTP enrollment, hosted
Supabase integration, a cloud backup or a browser/device test. Local 17.12 is
not asserted to be the exact production 17.6 build. The only migration text
excluded is the exact `pg_cron` extension/schedule block in Phase 6.14 because
the local binary has no pg_cron. The retention functions themselves remain
installed. Hosted cron installation/delivery must be verified separately.

`phase4-role-boundaries.sql` and `phase6-role-release.sql` are historical,
**not passing gates** in this runner: the former references undeclared
`v_sql_total` and still expects the pre-Phase-7 phone-update path; the latter
expects moderators not to have default contact permission (superseded by
Phase 7). They are retained, not silently altered/skipped and counted as
passes. The current security matrix lives in `security.mjs`. Phase 7's older
live-record-dependent suite and Phase 11's incomplete batch fixtures are not
claimed as passed either.

Review the migration and `supabase/tests/phase15-preflight.sql` against hosted
staging, record a real backup/recovery procedure, then manually authorize a
production rollout. **Do not replay the full bootstrap into existing staging
or production.** None of these commands changes an existing Supabase project.

## Independent cold-archive recovery gate

The runner now also exercises a **full local cold physical backup**, after the
older same-cluster database-template test:

1. Fingerprints every synthetic table in `public` and `auth`, plus table grants,
   RLS flags, policies, functions/ACLs, roles, triggers, sequence states,
   constraints and indexes.
2. Closes the client and cleanly stops PostgreSQL, retaining its temporary files.
3. Creates a tar archive of the complete stopped data directory and logs its
   SHA-256 (the archive itself is never checked in).
4. **Deletes the source cluster directory**, including same-cluster templates.
5. Extracts to another directory and starts that restored cluster on loopback
   port **55440**, without calling initdb or reapplying migrations/fixtures.
6. Compares fingerprints, checks founder aal1 vs aal2 finance permission,
   rejects an aal1 profile mutation and rejects an anonymous raw donor phone
   SELECT. Stops the restored cluster and removes temporary files/archive.

Requires the `tar` command (present on the Linux GitHub Actions runner). Both
55439 and 55440 must be free. This is a clean-shutdown **same-version, same-host**
physical recovery test, not an online base backup/WAL/PITR, cross-host or
cross-major-version test. The bundled embedded binary does not include
`pg_dump`/`pg_restore`; no logical SQL backup/restore is claimed. This also does
not recover GoTrue state or configuration outside the local database contracts.

The source uses `persistent: true` only to retain its cold files until archiving;
the runner's `finally` still stops the server and removes its entire private temp
directory on normal success/failure. A forced process/host kill is not promised
to execute JavaScript cleanup. Never point this test at an existing data path.

## Metadata inventory and offline schema reconciliation

Run `supabase/tests/phase15-schema-inventory.sql` separately against approved
production/staging targets using a metadata-capable role. The query starts a
read-only transaction and rolls back. It returns one `inventory` JSON value,
not business rows. Save **that value** (not a SQL-editor wrapper/array or the
entire connector response) into private local files, then compare offline:

```bash
node scripts/schema-diff.mjs production-inventory.json staging-inventory.json
```

Run from the repository root. Exit codes: **0** = captured metadata equal,
**1** = drift, **2** = malformed/unreadable input or incorrect arguments. The
comparison never connects to a database, produces DDL or applies a migration.
Duplicate identities and unknown format versions fail instead of silently
accepting partial/ambiguous results. Function overload signatures are distinct.

If your authorized operator already uses libpq service files, an export can be
made without putting passwords in chat, command arguments or Git:

```bash
psql -X -qAt 'service=approved-production' -v ON_ERROR_STOP=1 \
  -f supabase/tests/phase15-schema-inventory.sql > /private/path/production-inventory.json
```

Service names and private paths above are examples, not configured targets.
Do not invent a credential, connect to an unapproved project, or commit exports.
Keep the exports and comparison output private: object/role names are metadata,
not necessarily appropriate for public publication.

### What the report does and does not mean

The inventory covers public relations (including owner/ACL/RLS/options),
columns/types/nullability/default fingerprints, constraints, indexes, policies,
triggers, functions/ACL/configuration fingerprints, views, sequence definitions,
public schema ACLs/default privileges, enum-label fingerprints and installed
extension versions. `PUBLIC` grants are represented explicitly; default ACLs
are expanded for relations/functions with a NULL ACL. Grant recipients are
sorted by **role name**, not cluster-specific OIDs. Policy role sets are sorted.
Function source, default values, expressions and function configuration values
are returned only as hashes, not source text. No current sequence values or
business data are exported. This is **not a usable schema backup**.

Missing objects are not instructions to create them; unexpected staging objects
are not instructions to drop them. Review each difference against intended
business policy and fixture requirements. Owner names, extension versions,
argument names and PostgreSQL deparser/version differences can produce expected
noise; do not strip these fields or auto-whitelist security differences to
force a green result. Function-body whitespace/comments can also change hashes.

The public-only catalog snapshot is not a full Supabase project comparison:
Auth/Storage schemas, role membership, publication settings, event triggers,
custom/domain types, external provider settings, secrets and all effective-role
privilege paths are not fully modeled. A matching report is a review aid, not
a security/backup/release attestation. Existing preflight, behavioral tests,
actual TOTP/PostgREST integration and hosted recovery gates still apply.

`npm test` now runs seven offline diff/CLI tests before the database suite. The
real PostgreSQL test also executes the inventory and deliberately adds a
synthetic column/disables donor RLS locally to verify both drift types are
reported, restores the schema, then continues the security/recovery suites.

## Local preservation design probe

Run `npm --prefix scripts/db-tests run test:preservation` after installing the
locked dependencies. This command accepts no connection URL or CLI arguments;
it creates/removes a disposable embedded PostgreSQL cluster on loopback port
55440. It uses only two synthetic tables, deliberately including duplicate rows
and NULL/blank fields. It proves:

- Moving tables leaves OID-bound views pointing at archived records; revoking
  archive schema usage alone does not prevent an existing owner-rights view leak.
- A PL/pgSQL textual `public` reference can instead reach the newly built table.
- An injected SQL failure followed by transaction rollback restores original
  relation OIDs, ACLs and full row multisets.
- For this explicitly known dependency graph, isolating the view/function and
  revoking their access denies the test role. A committed reverse restores
  originals and retains a new synthetic validation row in a private holding area.

This is **not** an exact staging fixture clone, full 27-file schema rebuild,
general dependency mover, hosted recovery test or executable migration. It does
not cover Auth triggers, cron, Realtime, PostgREST, extension objects, sequence
state or real staging ACLs. Those remain approval gates in the staging plan.
