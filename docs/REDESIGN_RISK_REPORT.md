# Phase 6 — Redesign Risk Report

**Scope:** advisory only. No code, schema or data was changed during this audit.
Severity: 🔴 high · 🟠 medium · 🟡 low. "Protected" = requires a separately
reviewed plan before touching.

| ID | Risk | Severity | Evidence / where it bites |
|---|---|---|---|
| R-01 | **Test-suite structural pinning.** 132 test files / 884 tests scan source for nav structure, permission gates, labels, z-order, overflow. Cosmetic refactors routinely break `nav-permissions`, `i18n-coverage`, `a11y-labels`, `mobile-overflow`, `touch-targets`, `floating-layout`, `silent-failure`, `view-system`. | 🟠 | Phase 29/30 needed test updates for legitimate changes. Mitigation: run targeted suites per slice; never delete a guard to make redesign pass — update it deliberately with reason. |
| R-02 | **i18n dual-dictionary burden.** Every new Bangla literal needs BN→EN (`CODEX`) *and* EN→BN (`EN_COPY`) entries, correctly directed, or 3 test suites fail. Wrong-direction insertion already happened once (Phase 29) and produced a cryptic failure. | 🟠 | `lib/i18n-dict/copy.ts` (~3,700 lines). Mitigation: reuse existing strings; when adding, insert before each object's closing `};` and assert no duplicates. |
| R-03 | **Permission triple-mirror.** DB `permission_catalog`/`role_permissions` ↔ frontend `lib/roles.ts` ↔ tests must stay identical. Nav visibility derives from these — a careless redesign rename can expose admin doors or hide legit ones. | 🔴 | `permission-drift.test.ts` exists precisely for this. team_leader/volunteer semantics are subtle (Phase 28 was needed to make leader door visible). |
| R-04 | **Phone privacy boundary.** Public reads go through 10 phone-free views; numbers move only via officer-approved reveal flow (F-16). Any redesign that swaps a view for a raw table read leaks donor numbers. | 🔴 **Protected** | Views list in DB audit §3. `db-privileges`, `donor-phone-privacy`, `contact-routes` tests pin this. |
| R-05 | **Committee people & photos.** 22 real members w/ photographs; role titles are verbatim Bangla (13 distinct titles seeded Phase 18). Photo storage objects must survive any media refactor. | 🔴 **Protected** | F-60/F-74. Legacy committee admin page still live — do not "clean up" duplicates without approval (R-11). |
| R-06 | **Donations FK trap.** `donations.donor_id` → `donors` registry, **not** `profiles`. Redesign QA fixtures built on profile IDs fail with FK errors or, worse, attach records to wrong people. | 🟠 | Bit Phase 23. Mitigation: fixture donor must be a `donors` row linked to a profile. |
| R-07 | **Git-history-dependent guard.** `migration.test.ts` needs commits `f0dbae0` + `1ca0e83…`; in shallow clones it skips (silent), and drift accumulated unnoticed until CI (fetch-depth: 0) caught it. Fixed + documented in PR #131, but the class of risk remains: shallow environments hide failures. | 🟠 | Sandbox clones arrive shallow; keep CI at `fetch-depth: 0` for the check job. Never trust a green local run from a shallow clone for history-dependent tests. |
| R-08 | **Notification trigger coupling.** Every `notifications` insert fires pg_net HTTP (push) — must stay exception-wrapped. Redesigns touching notification creation (batch sends, digest jobs) can multiply external calls or stall inserts. | 🟠 | Verified live Phase 29/30a (incl. a real 500→fix cycle on the receiver side). |
| R-09 | **Push secret/key custody.** VAPID private key + webhook secret live in Vercel env (sensitive) + DB `push_config`. Rotation invalidates every subscription; leakage allows impersonation of the society. | 🟠 | Phase 29 design. No values in repo (verified by grep). Keep env-only. |
| R-10 | **Environment tooling hazards (this workspace).** Clones may be shallow; `git status` can mislead in that state (hash-object comparison used previously to verify integrity). | 🟡 | Mitigation: `git fetch --unshallow` before history-sensitive work; verify with `git merge-base --is-ancestor`. |
| R-11 | **Overlap / legacy duplicates.** Legacy `/admin/committee` + `/admin/events` coexist with Phase-27 org pages; `/donors` vs `/donors-roster`; `/blood-seekers` (308) vs `/requests`. "Cleaning up" any of these silently breaks bookmarks, muscle memory, and test pins. | 🟠 | Preserve all; deprecate only with redirects + approval. |
| R-12 | **Mobile chrome collisions.** Bottom tab bar (68px), floating SOS/chat/AI tools, live-alert cards, cookie banner, and admin drawer compete for the same screen edges. `PublicChrome` suppresses public chrome on `/admin/*` — removing that guard covers admin forms with the tab bar. | 🟠 | `floating-layout`, `floating-routes`, `mobile-overflow`, `CookieBanner.layout` tests. Visual QA still required per slice. |
| R-13 | **SEO parity.** Visible breadcrumbs and JSON-LD are generated from one source now; splitting them (or renaming routes without 308s) creates structured-data mismatch and dead bookmarks. | 🟡 | Precedent: `/blood-seekers` 308 with filter preservation. |
| R-14 | **Tiny live dataset, real people.** 8 profiles / 14 donors / 5 requests. QA inserts without rollback/cleanup pollute the real org's public pages (homepage feed shows live requests!). | 🟠 | All smokes in Phases 23–30 used rolled-back transactions + residue checks; keep that discipline. |
| R-15 | **Missing/incomplete (honest gaps).** Email/SMS notification delivery not implemented (flags `false`); real-device push delivery never yet observed (no subscriptions exist); storage-bucket inventory not readable with audit role; sitemap presence unverified. | 🟡 | F-50/F-92/F-93/F-94, F-104. None are redesign tasks; each needs its own input/approval. |
| R-16 | **Duplicate-functionality confusion.** Three search surfaces (navbar search, command palette, services search), two donor lists, two committee managers. Users may not find the "right" one; redesign should cross-link rather than delete. | 🟡 | Documented in mapping; cross-links preferred over removals. |
| R-17 | **Auth/MFA step-up.** Sensitive settings require fresh AAL2; redesigns of settings/dashboard must not bypass or duplicate the upgrade-session flow. | 🟠 | `mfa.test.ts`, settings page flow. |

## Features that must not change without a dedicated plan ("special protection")

1. **Phone reveal flow (F-16)** — privacy-critical, officer-approved, token-based.
2. **Committee roster/photos (F-60/F-74)** — real people, verbatim titles.
3. **Finance** — dual-approval amounts, audit events, public transparency projection (F-62/F-77/F-88).
4. **Role/seat system (F-47/F-70)** — DB-enforced limits; frontend mirror.
5. **Notification single-writer + delivery logging (F-89)** — stats and push depend on it.
6. **Attendance honesty (F-67/F-75)** — attendance is written by a person (admin/QR), never auto-derived.

## Security & privacy notes (audit observations, no changes made)

- Deny-by-default RLS + RPC-only sensitive domains; anon grants are
  column-scoped whitelists (`db-privileges.test.ts`).
- Secrets verified absent from the repo (push secret/VAPID key exist only in
  Vercel env + DB config row).
- Upload endpoints require member/staff auth; public forms are write-only
  where privacy demands (`public-forms-write-only.test.ts`).
- Meeting check-in and invite/reveal tokens are UUIDs; QR tokens rotate per meeting.
- No `TODO/FIXME` markers in application source.

## Open questions for the owner

- **Q-1** SMTP credentials for email notifications (F-93)?
- **Q-2** SMS gateway choice + credentials (F-94)?
- **Q-3** Will you opt one phone into push (F-50) so real-device delivery can be confirmed?
- **Q-4** Storage bucket inventory/access for media audit (read-only role returned none)?
- **Q-5** Is a `sitemap.xml`/`robots.txt` expected (F-104 unverified)?
- **Q-6** Legacy admin pages (`/admin/committee`, `/admin/events`): keep forever, or retire behind redirects in a future approved phase?
