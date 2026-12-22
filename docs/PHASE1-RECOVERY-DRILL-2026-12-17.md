# Phase 1 recovery drill — local evidence

Date: 2026-12-17. **PASS, local synthetic PostgreSQL only.** This is not approval
to migrate or restore either hosted Supabase project.

## Reproduce

```bash
cd scripts/db-tests
npm ci
npm test
```

Use a non-root Linux user with Node.js, tar, and free local ports 55439/55440.
The script always creates its own private temporary cluster; it does not accept
a database URL or existing data-directory argument. No production data,
credentials or network database connection are used.

## What was actually recovered

The full runner first applied the historical baseline plus Phase 15, executed
the privilege/form suites and 29 real PostgreSQL behavioral security groups,
and ran the older same-cluster clone/restore check. Then the new recovery gate:

- Fingerprinted **39 public/auth tables**, all row contents (hashed in stable
  order), table ACLs/RLS, role flags, functions/ACLs, policies, triggers,
  sequence states, constraints and indexes.
- Shut down PostgreSQL cleanly and archived the complete cold data directory.
- **Removed the source directory** before extracting the archive into a new
  data directory. Existing same-cluster template databases could not serve
  as the source of the restored files.
- Started the extracted cluster on a different loopback port, without initdb,
  fixture insertion, bootstrap replay or migration replay.
- Matched every captured fingerprint and checked actual SQL authorization:
  founder aal1 has no finance capability and cannot mutate its profile;
  founder aal2 retains finance capability; anon cannot SELECT donor phone.
- Closed the restored server and removed the private temp directory/archive.

Latest successful archive SHA-256 (synthetic, nondeterministic across runs):

```
e068d15ffac5401837c02eb7e4cf1aa34cf991233ebdd4ad50b58cda17451f6e
```

The hash identifies the tested temporary archive, not a retained recovery
artifact or an independent integrity attestation. That archive was deleted by
cleanup. Source: `scripts/db-tests/recovery.mjs`; integration:
`scripts/db-tests/run.mjs`. This gate runs within the existing local database
CI job; no successful remote Actions run is claimed.

## Explicit remaining recovery limits

- This is a **cold physical, same-host, same-engine-version restore**, not an
  SQL/pg_dump backup, online base backup, cross-host restore, WAL archive replay
  or point-in-time recovery. The embedded distribution lacks pg_dump/pg_restore.
- A copy from a running PostgreSQL data directory without the appropriate
  backup/WAL procedure is **not** equivalent to this clean-shutdown test.
- The local Auth schema is a minimal test contract, not the complete hosted
  GoTrue schema or external Auth/storage/project configuration.
- Although sequence states and role flags are compared, this does not attest
  to every PostgreSQL catalog attribute or every extension's external files.
- No hosted backup inventory/retention, encryption/key recovery, monitoring,
  restore-time objective or recovery-point objective was verified.
- The hosted staging environment is incomplete and remains unchanged. See
  [hosted preflight](PHASE1-HOSTED-PREFLIGHT-2026-12-17.md).

## Owner/operator evidence still needed before production rollout

Record a usable hosted backup identifier/time, retention, permitted restore
target, authorized operator and recovery procedure. Rehearse restoration to a
safe isolated target, verify schema/data/access behavior and Auth integration,
record elapsed time and acceptable data loss, and obtain approval. Never use
project pause/resume as proof of database backup recovery. Never restore over
production merely to test the backup, and never copy donor/medical PII into an
unapproved staging/test environment.
