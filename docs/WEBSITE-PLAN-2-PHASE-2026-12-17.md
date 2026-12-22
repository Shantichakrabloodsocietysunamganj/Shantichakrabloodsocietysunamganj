# বর্তমান ওয়েবসাইট পরিকল্পনা — ঠিক ২টি Phase

এটি ব্যবহারকারীর সর্বশেষ দুই-ধাপের পরিকল্পনার repository রেকর্ড। আগের
`WEBSITE-AUDIT-3-PHASE-2026-12-17.md`-এর ৭৯-route inventory ও তারিখযুক্ত evidence
ইতিহাস হিসেবে ব্যবহারযোগ্য; তার তিন-ধাপের execution plan আর বর্তমান নয়।

বর্তমান route count: ৭৯ page templates (৪৩ public/auth/utility, ১২ dashboard,
২৪ admin)। Dynamic records-কে আলাদা template হিসেবে গোনা হয়নি। বিস্তারিত
page-by-page আলোচনা ব্যবহারকারীর chat-এ দেওয়া হয়েছে; পুরোনো audit-এর findings
তার progress ledger না পড়ে বর্তমান open bug ধরে নেবেন না।

Standing workflow: ব্যবহারকারী নিজে PR/merge করবেন। Explicit নতুন নির্দেশ ছাড়া
push/PR/merge নয়। Local pass মানে hosted deploy/migration/medical sign-off নয়।

## Phase 1 — বিদ্যমান সবকিছু সঠিক, নিরাপদ ও একীভূত করা

লক্ষ্য: feature বাড়ানোর আগে নিশ্চিত defect, privacy boundary, broken journey,
inconsistent state ও তথ্যের ভুল ঠিক করা।

| Workstream | প্রয়োজনীয় কাজ / acceptance |
|---|---|
| সঠিক নিয়ম/তথ্য | donor/public/available counts-এর সংজ্ঞা; eligibility/date নিয়ম এক উৎসে; request feed/status consistency; finance/dues/transparency reconciliation |
| Core journeys | request→confirmation→track/share; donor→number request→status; dues→receipt; finance→second approval→ledger→reversal; invitation→account/MFA→role dashboard |
| Permissions/privacy | own/other org, suspended/inactive, scoped/expired/revoked grants; consent withdrawal; token expiry; contact/export controls; hosted MFA/recovery |
| Error/form consistency | loading/empty/unavailable/denied/success/retry আলাদা; false success নয়; duplicate submission নয়; failed form-এ typed data অক্ষত |
| Language/accessibility | bn/en body/metadata, mobile overflow, theme contrast, labels/focus/keyboard, floating tools যেন form না ঢাকে |
| 79-route QA | applicable valid/invalid dynamic records, role/session, empty/error/DB-unavailable, mobile/desktop ও privacy-cache assertions |
| Release gates | CI permissions ও required checks; approved staging reconciliation; hosted backup/recovery; deployment rollback; phone/QR ও medical/legal verification |

### এই implementation pass-এর কাজ

1. **Chat byte-limit defect fixed locally.** আগে `req.text()`-এর পরে JS character
   length গোনা হতো। এখন `readBoundedText` body stream-এ UTF-8 byte count করে,
   সীমা ছাড়ালে reader cancel করে এবং JSON parse/provider call-এর আগে 413 দেয়।
   Advertised Content-Length শুধু early rejection; ছোট/অনুপস্থিত/অবৈধ header
   byte count bypass করতে পারে না। Invalid UTF-8/transport failure generic 400।
   এটি transport/proxy-level connection/body timeout বা distributed abuse
   control-এর বিকল্প নয়; incoming individual chunk allocation নিয়ন্ত্রণ করে না।
2. Chat cached/fresh/error JSON ও SSE response private/no-store। Server-side
   FAQ cache policy অপরিবর্তিত; process-local rate limiter-ও distributed হয়নি।
3. **Organization metadata language fixed locally.** bn/en title/description ও
   OG locale; own organization-কে ভুলভাবে partner হিসেবে description নয়। Missing
   organization localized title + noindex। Canonical একই public URL।
4. Root OG locale নির্বাচিত ভাষা মেনে চলে (`en_US`/`bn_BD`)। Settings-এর arbitrary
   description-এর bilingual editorial review এ পরিবর্তনে সম্পন্ন হয়নি।

### এই pass-এর verification

- Strict typecheck, zero-warning ESLint এবং full vercel-build PASS।
- **531 tests passed / 1 history-dependent skipped**, 73 files passed / 1 skipped।
- নতুন ৩২ tests: bounded body ১৫, actual mocked chat route ১১,
  organization metadata ৪, root metadata locale ২।
- Tests cover exact limit, Bengali/multibyte, split codepoint, chunked and
  dishonest Content-Length, reader cancel/unlock, invalid UTF-8/read failure,
  rate-before-read, no-provider, cached/fresh/SSE cache headers ও metadata।
- No live AI provider request, hosted DB write, migration, deploy, push/PR/merge।
- আগের ২৪ Chromium scenario ও local PostgreSQL evidence পৃথক pass-এর; এই
  chat/metadata পরিবর্তনের পরে full browser/hosted regression rerun দাবি নয়।

### পরবর্তী অসম্পূর্ণ কাজ

- Actual full core journeys/79-route state ও role acceptance, বাকি metadata/
  form/data consistency, AI distributed abuse control এবং reviewed CSP rollout।
- Hosted staging schema reconcile, GoTrue/PostgREST/MFA/recovery, hosted backup
  evidence, phone/QR verification ও responsible medical/legal/content sign-off।
- Real device/screen reader, remote CI/required checks, reviewed deployment।

Phase 1 complete হবে না যতক্ষণ critical/high defect খোলা, applicable unauthorized
read/write সফল, core journey dead-end, fake success/empty error, required checks
লাল বা প্রয়োজনীয় external sign-off অসম্পূর্ণ থাকে।

### পরবর্তী Phase 1 pass — chat completion/error correctness

Confirmed source defects: server SSE handler partial provider failure চাপা দিয়ে
`done`/cache করতে পারত বা দুই provider-এর text জুড়তে পারত। Client শুধু empty bot
message update করত এবং final `done` verify করত না—ফলে প্রথম partial chunk-এ আটকে
থাকা/clean EOF-কে success ধরা সম্ভব ছিল। এটি নতুন feature নয়, error/success
correctness সংশোধন।

- Primary text শুরু হলে fallback provider append হয় না; শুধু text আসার আগে
  provider failure হলে একবার fallback। Failed/partial/fallback failure বা
  cancelled downstream output cache/done নয়।
- Provider SSE parser CRLF, split UTF-8/data frames, truncated/malformed events,
  unfinished oversized event ও stalled body সামলায়। Header fetch timeout আগের
  মতো; response body পড়ার আলাদা 25-second deadline আছে। এটি মোট request-এর
  সব পর্যায়ের একক 25-second SLA নয়। Event buffer character-bound (64,000),
  transport/proxy body limit-এর বিকল্প নয়। Reader finally cancel/release হয়।
- Gemini STOP এবং OpenAI stop + DONE ছাড়া stream success নয়; nonstreaming-এও
  normal finish reason ছাড়া reply accept নয়। Length/safety/filter interruption
  cache না করে safe route error/fallback। Provider protocol বদলালে adapter ও
  fixtures আপডেট করে পুনরায় verify করতে হবে।
- Client `readChatStream` complete matching done reply চায়। Partial text প্রতিবার
  update হয়; error/EOF/malformed completion হলে একই bot message fresh fallback
  দিয়ে replace হয়, partial-এর সঙ্গে মিশে যায় না। Input-এর accessible name,
  form busy state ও Send disabled while awaiting completion যোগ হয়েছে।
- Downstream cancellation-এর পরে publish/cache বন্ধ; pending upstream read
  yield/timeout পর্যন্ত থাকতে পারে—instant upstream abort দাবি নয়।

**Local verification:** strict typecheck, zero-warning lint ও full vercel-build
PASS: **576 tests pass / 1 history-dependent skip**, 76 files pass / 1 skip।
আগের pass-এর তুলনায় 45 নতুন tests: route completion/fallback/cancel 7,
provider adapters/reader/finish rules 22, client SSE consumer 13, mounted chat UI
chunk-update/duplicate-submit/error/EOF recovery 3। সব provider fetch ও UI network
fixtures mocked; real AI service/account বা hosted DB ব্যবহার করা হয়নি।
Full mobile/browser/hosted acceptance এই pass-এ পুনরায় হয়নি; Phase 1 চলমান।
No push/PR/merge, migration বা deployment।

## Phase 2 — সহজ ব্যবহার, কার্যকর পরিচালনা ও উন্নত সেবা

Phase 1-এর নিরাপদ ভিত্তির ওপর:

- Home/services/navigation-এ কাজভিত্তিক discovery, safe filter URL, tracking
  timeline, campaign state ও contextual FAQ/guide links।
- Role dashboard-এ আজকের কাজ, pending approvals/arrears, own-vs-office view,
  linked receipt/reversal ও temporary permission history।
- Safe import dry-run, row-error export, duplicate review, scoped exports,
  reference-aware media deletion ও high-risk change confirmation।
- Author/reviewer/source/review-date, verified contact/payment details,
  consented media ও সহজ policy summary।
- Measured device performance baseline, bundle/image/lazy-tool optimization,
  visual regression ও expanded accessible browser journeys।
- Privacy-safe monitoring/uptime, tested alert delivery, periodic permission/
  consent/retention review ও recovery rehearsal/runbook।
- Optional print checklist/calendar export/non-sensitive saved filters ও
  notification preferences; messaging automation কেবল consent/cost/policy review
  শেষে। Donor phone/medical records offline caching নয়; AI medical diagnosis নয়।

Acceptance: নতুন feature কাজ কমায়, privilege/privacy দুর্বল করে না; সংশ্লিষ্ট
owner, tests, accessibility/performance evidence ও operations procedure থাকে।

## Checklist-wide continuation — local evidence, not release sign-off

Status: **Phase 1 remains OPEN.** Do not read the following as completion of the
seven workstreams or move remaining Phase 1 acceptance into Phase 2.

Additional confirmed defects repaired:
- Synchronous per-mounted-form submission lock in blood request, donor
  registration, contact, volunteer and private donor-number request forms.
  Disabled buttons alone did not guard repeated submit events before rerender.
  This is a client in-flight guard, NOT server idempotency across tabs/retries.
- Volunteer submission now catches thrown network failures, always releases
  busy state, retains input, renders an inline alert and permits retry. Both
  returned DB errors and thrown exceptions covered by mounted component tests.
- Public donor/request detail and metadata distinguish query failure from a
  successful missing record; generic errors go to localized retry boundaries,
  not false 404s. Missing request metadata is localized and noindex.
- Donor-record QR now renders locally using existing qrcode.react, rather than
  sending the record URL to api.qrserver.com. This is not a physical scan test.
- Private phone-request confirmation no longer promises an officer will call or
  that approval/access is guaranteed.

Verification:
- Full vercel-build, strict typecheck and zero-warning lint PASS, **588 tests
  passed / 1 skipped (79 files passed / 1 skipped)**. Twelve new tests cover
  locking, volunteer response/error/retry and public-record privacy/error/QR.
  Confirmation-copy-only edit occurred after that build; final lint/typecheck
  results are recorded in the session report.
- `frontend/scripts/route-smoke.mjs` plus test-only offline fetch preload collect
  all 79 route response HEADERS with outbound server fetch blocked. 36 protected
  templates redirect anonymous users to login; 41 return 200 headers; two org
  templates return 500 unavailable. Matrix: `PHASE1-79-ROUTE-COVERAGE-2026-12-17.md`.
- Initial attempt to consume entire SSR bodies timed out on 38 routes, including
  protected and org routes. Header-only rerun does NOT resolve or conceal that
  limitation: full streamed-response completion remains unverified and requires
  further investigation. A 200 header is not a page/workflow pass.
- Initial latest Chromium rerun stopped at en/1280 networkidle navigation timeout
  after nine scenarios with zero observed axe violations/browser exceptions.
  Harness now waits for DOMContentLoaded plus existing explicit UI assertions,
  rather than global network quiescence. Rerun result recorded separately.

Still open, not all external: complete streamed SSR investigation, valid-record
and role/session 79-route matrix, all core financial/invitation journeys, broad
form audit beyond these five, bilingual editorial/metadata review, distributed
chat abuse controls/CSP decision, hosted Auth/MFA/schema reconciliation and
recovery, real phone/payment/QR/device tests, clinical/legal approval, remote
CI required checks/deployment rollback. Hosted/manual work remains deferred per
user direction, not declared passed. No hosted writes/deploy/push/PR/merge.

Latest Chromium rerun: all 24 scenario assertions were recorded, but overall
**FAILED** because one uncaught browser error was observed. Do not report 24
PASS. Error capture currently records language/width, not exception detail;
root-cause investigation and improved safe diagnostic capture remain open.
Final source typecheck, zero-warning lint and git diff --check PASS after copy
and harness changes. No release sign-off.

## Phase 2 implementation continuation

User requested Phase 2 completion. Status remains **IN PROGRESS**, not complete;
Phase 1 unresolved regression/release gates remain open independently.

Delivered locally:
1. Donor directory explicit opt-in saved category filter (one per browser),
   apply/remove controls and bilingual accessible feedback. Strict allowlist:
   blood group, known district, matching upazila only. No search terms, names,
   request/reveal tokens, IDs, phone numbers or donor rows are saved. Saved
   choices are revalidated when read; no automatic application, no new backend
   privileges or tracking. Storage denial reports failure rather than success.
2. Import file-review error download as JSON, exposed only within existing
   authorized donor-import UI. Contains diagnostic messages, valid-row count
   and explicit file-validation-only scope; no original CSV or donor rows.
   Existing parser diagnostics contain fixed messages/line references, not raw
   field values. It does not claim database-wide duplicate detection or scoped
   export completion. No CSV/spreadsheet formula execution surface added.

Evidence: full vercel-build PASS; **602 tests passed / 1 skipped**, 81 test files
passed / 1 skipped. Four mounted UI + ten pure tests added. Strict typecheck and
zero-warning lint pass before final test addition; final rerun recorded in chat.
No hosted writes, migrations, deploy, push, PR or merge.

Phase 2 acceptance ledger:
| Workstream | Current evidence / remaining acceptance |
|---|---|
| Discovery/filter/tracking/campaign | Services task journeys existed; saved category filter added. End-to-end tracking timeline/campaign/context links still require review and implementation where missing. |
| Role dashboard | TodayTasks/QuickActions already exist; not newly delivered. Own-vs-office, linked reversal and delegated history acceptance NOT complete. |
| Imports/exports/media | File dry-run/within-file duplicates already exist; error JSON added. DB duplicate review, scoped export and reference-aware media deletion NOT verified complete. |
| Editorial governance | Author/reviewer/source/review-date workflow and real contact/payment verification remain open. Do not fabricate reviewers or verification dates. |
| Performance/accessibility | New UI has mounted tests; real-device baselines, bundle/image/lazy-tool measurements, visual regression and expanded browser acceptance remain open. Previous browser regression still unresolved. |
| Operations | Privacy-safe monitoring, delivered-alert proof, periodic access/consent/retention review and recovery rehearsal remain open; local code tests are not delivery/uptime proof. |
| Optional tools | Non-sensitive saved categories delivered. Print/calendar/preferences not delivered by this pass; messaging automation not enabled. |

Operator check for new features: choose a group/area on /donors, explicitly save,
reload and apply, then remove. Denied browser storage must not crash or claim
success. On /admin/import use synthetic malformed CSV, download validation JSON,
confirm no raw record fields are present, and correct the input before import.
Do not upload real donor data for QA or share private input in diagnostics.

## Phase 2 expanded implementation pass

Additional local changes (not full Phase 2 closure):
- Media removal now asks for destructive-action confirmation, explains loaded
  shared-URL reference count and incomplete-scan limitations, removes only the
  chosen source+id, and never deletes the underlying stored file. Unsupported
  sources rejected. Mutation errors/zero affected rows retain the item and show
  generic failure; synchronous lock spans confirmation and mutation. Partial
  source-load results are labelled incomplete. Touch/keyboard delete controls
  are no longer hover-only. Stable Supabase client prevents effect reload loop.
- Dashboard tasks keep authorized navigation visible while loading/failing;
  missing count shows an em dash and explicit unavailable message, not zero.
  Role change clears old counts. Actual confirmed zero remains zero.
- Shared CSV exporter literalizes spreadsheet formula-like cells and headers,
  quotes CR as well as LF, and tests now import actual implementation instead
  of mirroring it. This is encoding safety, not proof of all export scopes.
- Public campaigns offer optional ICS download using escaped/folded UTF-8 lines,
  UTC times and validated public schedule. Private/invalid events rejected;
  no donor/roster/description/contact fields or alarms exported. Download is not
  registration or clinical eligibility. Calendar-client import still unverified.
- Local build JS-reference byte baseline recorded in
  `PHASE2-BUILD-BASELINE-2026-12-17.md`; not device Web Vitals/transfer sizes.
- Proposed operational/privacy/editorial and acceptance procedure recorded in
  `PHASE2-OPERATIONS-ACCEPTANCE.md`. No fake reviewer/date/owner, no enabled
  external monitoring, no claimed alert delivery or hosted recovery.

Build before final media UI tests: 629 PASS / 1 skipped; 84 files PASS / 1 skipped.
Five additional mounted media tests PASS afterward. Final full rerun follows.
Latest browser run records 24 scenarios, zero axe violations, but FAILS on one
React #418 hydration error. Controlled-input hydration wait prevents premature
form interaction; it does not resolve or waive the React error. Path diagnostics
and a service-input hydration wait added for investigation. Prior streamed-body
completion timeout is still unresolved. Do not report browser acceptance PASS.

### Latest verification and honest closure decision

- Final full vercel-build PASS: **635 passed / 1 skipped**, 85 files passed /
  1 skipped. Strict typecheck, zero-warning ESLint and diff whitespace check PASS.
- Latest Chromium diagnostic run: **24 scenarios PASS**, four widths/two
  languages, zero observed axe violations/uncaught errors. It used the previous
  build, before final media-only changes/task-count reset; not browser acceptance
  of the new media/calendar tools. Earlier intermittent React #418 must not be
  declared fixed from a single green run. Hydration-aware interaction waits were
  added to avoid pre-hydration false form-retention failures.
- Media mounted tests now six, including repeated clicks while confirm pending.
- No hosted write/migration, external monitoring setup, real notification,
  calendar-client import, clinical sign-off, push/PR/merge or deploy.

**Phase 2 remains OPEN.** Local additions do not complete whole-phase acceptance.
Still local implementation/QA: complete role own-vs-office/receipt-reversal/grant
history acceptance, database-wide duplicate review, per-export scope audit,
editorial workflow/source attribution, meaningful bundle optimizations, visual
regression and expanded tool/browser acceptance. Still hosted/manual:
verified contacts/payments/media permissions, owner-approved monitoring and
actual alert delivery, real devices/calendar clients and recovery rehearsal.
Phase 1 streamed SSR investigation also stays open; do not relabel it Phase 2.

## Comprehensive Phase 2 continuation — latest state

This supersedes earlier test totals, not their recorded failures. **Phase 2 is
not signed off or production-complete.** The user requested full closure; do not
substitute a local green suite for missing real acceptance/owner decisions.

### Additional implementation now present

| Area | Actual changes and boundaries |
|---|---|
| Import database review | Prepared Phase 16 RPC normalizes submitted phones and returns ordinal/match boolean only. Global donor-import capability, active-session/MFA gate, 1–500 valid numbers; partner/member/anon denied. UI requires complete review, invalidates on edit, checks again after confirmation and fails closed on missing migration/error/partial response. No concurrent-import uniqueness guarantee. |
| Scoped report CSV | All four donor/request export call sites in admin home/reports now project explicit reporting columns. Names, phones, medical fields, messages, notes, user IDs and future accidental fields excluded. Existing server RLS remains authority; no broader queries or new export permission. Receipt CSV remains filtered, server-scoped payment data with privacy warning. |
| Role/finance navigation | Receipt UI identifies personal vs server-authorized office scope. Loaded original/reversal ledger entries link both ways; missing original explains year/filter limits rather than inventing access. |
| Permission history | On-demand tab loads latest 50 RLS-visible grant/revoke action/time events, never actor/target identities, notes or raw detail. Empty visibility is not proof no changes occurred; refresh/error/loading states provided. Not an immutable complete audit archive. |
| Discovery/tracking | Request detail uses recorded creation/requested date and current site marker. Explicitly does not invent status-change timestamps, intermediate events, appointments or clinical success. Contextual track/FAQ links added. |
| Editorial evidence | Typed code-reviewed registry + author/reviewer/source/review/next-review validation and bilingual notices on guide/eligibility/FAQ/privacy/terms. Every real entry deliberately pending; no fabricated people, source review or review dates. Human review/content sourcing still required. |
| Performance | AI/voice module waits for explicit launcher activation instead of idle. Background alerts still idle-loaded. Browser network assertion checks AI dedicated chunk before/after intent. Build-byte baseline is not device Web Vitals. |
| Operations support | Public no-store/noindex /api/health reports only process liveness, not DB/Auth health. No external monitor/alert vendor enabled. Owner-approved runbook updated; real alert delivery/review/recovery evidence still absent. |

### Layout regression found by expanded browser checks

The new real click test exposed two pre-existing floating-tool problems, not
just a test timing issue: dynamically assembled arbitrary Tailwind offsets had
no production CSS, and a fixed cookie-banner height estimate was too small on
mobile. Fix: literal compiled slot utilities plus actual banner height+bottom
measurement via ResizeObserver/resize cleanup. Floating tool/panel clearance
uses that CSS variable; the AI panel height also respects the banner. Separate
layout tests added while preserving existing cookie-consent tests. Original
failing runs remain history; final browser result follows below.

### Local evidence

- Strict typecheck, zero-warning lint and full vercel-build **PASS**:
  **688 passed / 1 skipped**, 97 files passed / 1 skipped.
- Real disposable PostgreSQL: seven schema comparator/CLI tests, existing
  29 security behavior groups plus new import-review RPC checks PASS;
  clone/cold archive restore across 39 tables PASS. This models Auth helpers,
  not actual hosted GoTrue/PostgREST/TOTP or hosted PITR.
- New RPC not applied remotely. Migration order, compatibility hold and rollback
  documented in `supabase/MIGRATIONS.md`. Deploying new import UI before reviewed
  Phase 15/16 rollout will intentionally block imports. No fallback bypass.
- Earlier expanded browser run: 26 scenarios PASS (saved categories + synthetic
  calendar download added). Then AI lazy-load click assertions exposed actual
  launcher layout failures; repaired as described. Latest run result below.
- No push, PR, merge, hosted migration, live notification/payment/phone call,
  production donor export or deployment.

### Closure holds (do not erase or relabel as complete)

1. Approved staging reconciliation + Phase 15/16/PostgREST/Auth rollout and
   role/session acceptance; migration is prepared only.
2. Real author/reviewer/source attribution, medical/legal and contact/payment/
   media consent verification. Registry infrastructure is not human approval.
3. Device/Web Vitals measurements, approved visual regression baselines,
   repeated hydration stability and broader role/valid-record browser journeys.
4. Approved monitoring destination/owner, actually delivered alert, periodic
   permission/consent/retention review and hosted recovery rehearsal.
5. Optional notification-preference/calendar-client integrations remain not
   delivered/verified; existing print checklist is prior functionality, not new
   work. No messaging automation enabled without consent/cost/policy review.
6. Phase 1 streamed SSR completion timeout remains separately open; the
   header-only route inventory is never 79 functional passes.

### Final verification of this continuation

- Full vercel-build **PASS: 688 tests / 1 skipped, 97 files / 1 skipped**.
  Typecheck, zero-warning lint and git diff --check PASS after harness changes.
- Latest production-build Chromium **27 scenarios PASS**, four widths, bn/en,
  light/dark services axe, reduced motion, keyboard, form retention/private
  headers, saved-filter save/remove, synthetic calendar download and verified
  AI dedicated chunk absent before user intent/present after activation.
  Zero observed uncaught errors/axe violations in this final run. This is not
  all-role/all-page/real-device proof or proof intermittent hydration is cured.
- The preceding 27-scenario run failed services contrast while switching theme.
  Harness now awaits finite CSS animations/transitions before axe captures the
  settled theme, rather than measuring mixed light/dark transition colors.
  No color-contrast rule was disabled or violation filtered out.
- Floating launcher CSS is now emitted as literal utilities; cookie clearance
  measures actual rendered banner height and bottom position, including resize
  and cleanup, rather than assuming 6.5rem. Browser's real activation now passes
  with the consent prompt still visible; no force-click or auto-consent bypass.
- Final disposable PostgreSQL rerun PASS (29 original behavior groups + new
  import review checks, schema tests and 39-table clone/cold recovery). Latest
  cold archive fingerprint: 781e45018c60e5b2a6ed874423f114db4429d646ec74c5378d6ab0538a989cdf.

Phase 2 completion is still withheld for the closure holds above. In particular,
reviewer/source entries are pending, alert delivery/visual baseline approval/
real devices are unverified, and Phase 16 is not installed on hosted projects.
Do not call this a deployed/full production completion report.

## Remaining-work continuation — streamed SSR diagnosis and hosted recheck

### Closed locally: previously reproduced full-body timeout

Cold offline `/admin` returned redirect headers but its body took about 14s;
`/services` took about 7s. This was not established to be an infinite SSE/chat
hang: optional `site_settings` inherited SDK GET retries and delayed the shared
SSR layout/metadata. Settings now disables retry and has a 2000ms abort signal,
retaining the existing fallback. This changes optional branding only, not Auth
or financial/mutation policies. It is not a global 2s SSR/DB deadline.

Added three settings tests: successful fallback/normalization, no retry on error,
and a stalled query aborted at the configured deadline. React request-cache is
stubbed as identity in unit tests; those tests do not claim React cache coverage.

`route-smoke.mjs` now consumes each FULL response to EOF, records byte count /
duration, and enforces a 20s deadline instead of cancelling after headers. All
79 response bodies completed: 41 HTTP 200, 36 anonymous auth redirects, two org
HTTP 500 unavailable paths. Slowest observed offline route about 7.85s because
other page-specific reads still have their own retry behavior. This closes the
local full-body reproduction, not all role/valid-record/production acceptance.
Updated matrix: `PHASE1-79-ROUTE-COVERAGE-2026-12-17.md`.

Full vercel-build PASS: **691 tests passed / 1 skipped**, 98 files passed /
1 skipped. Strict typecheck, zero-warning lint and diff check PASS.

### Fresh hosted metadata, read-only

Connected Supabase lists production and `shantichakra-staging` ACTIVE_HEALTHY.
Staging still lacks the same 18 prerequisite tables recorded in the hosted
preflight document. Both staging and production still lack
`scbs_session_is_verified()` and `review_donor_import_phones(text[])`.
These are catalog existence reads only; no user/contact/medical records,
credentials, DDL or writes were requested.

Vercel project metadata still identifies production READY at the session base
commit `1ca0e8353a9974170833607dc5b15ec5676ea5d6`, not this unpushed working tree.
That is deployment metadata, NOT proof current local changes are deployed or
working live. Saved project Node runtime is 24.x; local/CI runtime acceptance
should be checked before release. No environment values were decrypted, no
configuration changed, no deployment created.

Next consequential gate: explicit approval for a separately reviewed,
non-destructive staging-only schema reconciliation plan, keeping existing data
and production untouched. Missing tables cannot safely be fixed by blindly
replaying baseline migrations against six existing fixture tables. Human
medical/legal/contact/payment/media and alert-destination evidence remains
required and cannot be invented by code changes.

Post-settings-fix Chromium rerun: **27 scenarios PASS**, zero observed browser
errors/axe violations. This run used the latest rebuilt source. Hosted staging
reconciliation approval is requested next; production/deploy/push/merge remain
untouched.

### Staging-only approval — stopped at the agreed destructive-change gate

After staging-only repair approval, read-only drift/integrity checks established
that this is not an additive 18-table repair: all three profiles are orphaned
from auth.users; both donor fixtures lack phones; multiple core columns and
constraints differ. No private rows/identities were retrieved, only catalog data
and aggregate counts. Hosted recoverability is still unproven by available tools.
Do not invent data, fake Auth identities, disable/skip validation, delete rows or
blindly replay the baseline to force a green migration. Per the approval's stop
condition, NO hosted writes were made. Detailed evidence and viable next-scope
choices are in `PHASE1-HOSTED-PREFLIGHT-2026-12-17.md`.

### Staging reconciliation — preservation plan prepared, not applied

The user's selected fixture-preserving rebuild strategy now has a review-only
migration/rollback proposal in
[`STAGING-PRESERVE-REBUILD-PLAN-2026-12-17.md`](STAGING-PRESERVE-REBUILD-PLAN-2026-12-17.md)
and an ordered, hashed 27-file baseline manifest. Original fixtures must remain
unaltered in a private archive; they cannot be silently loaded into stricter
operational tables or supplied invented Auth/phone values. Full dependency and
hosted recovery evidence plus a rehearsed exact reverse artifact are still
required. No hosted writes, rebuild, resource creation, deployment or GitHub
publication occurred. This planning deliverable does not close either phase's
hosted acceptance gates.
