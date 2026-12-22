# Phase 2 operating procedure and outstanding acceptance

Status: proposed procedure, not proof of adoption or completed verification.
No responsible owners, reviewers, sign-offs or notification destinations have
been invented. An authorized organization operator must assign them.

## Privacy-safe health and alerts

- Monitor only public static route paths such as `/services`; do not send query
  strings, fragments, patient/donor names, management/reveal tokens, phone
  numbers, messages, Auth cookies or request bodies to monitoring systems.
- Treat HTTP 200 as an availability signal only, not successful DB/Auth work.
  Add a staging synthetic workflow using fabricated records and least-privilege
  test accounts; never production donor/contact data.
- Decide an owner and approved notification destination before enabling alerts.
  Do not silently introduce a new external monitoring or messaging vendor.
- In staging, deliberately fail the health check, verify actual alert arrival,
  acknowledge it, restore service, verify recovery notification. Record time,
  checker configuration and incident reference without private payloads.
- Alert delivery, uptime SLA and on-call coverage remain UNVERIFIED until this
  exercise has evidence. A local unit test or this runbook is not evidence.

## Periodic access, consent and retention review

Suggested cadence, pending owner approval: monthly delegated grants/expired
access and inactive accounts; quarterly consent/retention settings and recovery
rehearsal; immediate review following staff departure or a privacy incident.

1. Review active role/org boundaries, expired/revoked scoped grants, suspended
   organizations and MFA enrollment using authorized interfaces.
2. Verify a synthetic own-vs-other-org read/write denial and consent withdrawal
   on staging. Keep only pass/fail and a fixture ID, not private record exports.
3. Verify retention jobs actually ran; do not equate configured SQL with a
   hosted scheduler's successful execution. Follow approved retention policy.
4. Use existing Phase 1 hosted preflight/recovery documents for schema comparison,
   restore and rollback. Obtain approval before modifying staging/production.
5. Record assigned reviewer, date, finding, owner, resolution and next review.
   Do not write a completed date until the review happened.

## Editorial/contact/payment/media governance

For each factual or medical page, assign author and responsible reviewer; record
source URL/document, scope, actual review date, next review and approval status.
If unavailable, retain 'not verified' status rather than inventing attribution.
A medical disclaimer is not clinical review or eligibility clearance.

Verify public telephone and payment instructions out of band with an authorized
organization owner. Never make real payments or call people solely for QA
without explicit approval. Record the verification evidence, not credentials.

Media consent and licensing require documentary verification. The media UI
removes one authorized record reference after confirmation and does not delete
storage files. Its shared-reference count is limited to the loaded index, not
a complete site inventory. Do not infer consent from public visibility.

## New feature acceptance

- Saved directory filters: explicit save/apply/remove; known group/area only;
  denied storage must not crash or claim success. No donor data offline cache.
- Import diagnostics: synthetic CSV only. JSON contains fixed validation
  messages/counts, never the input rows. Within-file duplicate detection is not
  a database-wide duplicate scan. Existing role gate/RLS still apply.
- Campaign calendars: public campaign schedules only, UTC timestamps, escaped
  text. Validate in at least two calendar clients, including a Bengali title
  and Bangladesh timezone display. Imports are reminders, not registrations;
  downloaded files do not update automatically when organizers change dates.
- CSV exports: formula-like text is literalized. Authorized export scope and
  retention must still be reviewed per report; encoding alone grants no access.
- Media: test cancel, denied mutation, stale/deleted record, duplicate id across
  source tables, repeated clicks and shared URL references on staging. Failed
  mutation must not disappear from the list as if successful.

## Release closure evidence required

Open: valid-record and role/session journey tests, external reviewer approval,
calendar-client import tests, real-device performance/Web Vitals, visual/browser
regression, actual delivered alerts, hosted restore/rollback and remote required
checks. Keep Phase 1 regressions open until diagnosed. No release approval is
implied by successful local build/unit tests.

## Implemented support in this continuation (not live operating evidence)

`GET /api/health` returns only `{status:"alive",scope:"application-process-only"}`
with no-store/noindex. It reveals no version, environment, identity or backend
status. This can support a future owner-approved uptime probe; it cannot detect
DB/Auth/financial failures and does not itself deliver alerts.

Editorial evidence registry: `frontend/src/lib/content-review.ts`. Public guide,
eligibility, FAQ, privacy and terms pages expose the registry state. All current
entries are deliberately pending: no author/reviewer/date/source was invented.
To publish reviewed evidence, the content owner supplies actual attribution and
public HTTPS source URLs (without credentials/query/fragment), review date and
next review date. Submit content and registry change in the same PR, obtain the
responsible human review, run tests, then deploy through the release gate.
The status validator checks completeness/date ordering, not source truth or
clinical/legal credentials. A current label is never a clinical clearance.

Import duplicate RPC rollout is documented in `../supabase/MIGRATIONS.md`.
Frontend import now requires it and blocks when absent. Apply only after review
on an approved reconciled staging baseline; no migration was applied remotely.
