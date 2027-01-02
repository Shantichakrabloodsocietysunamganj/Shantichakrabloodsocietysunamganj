# Phase 6 — Regression Test Plan

**Baseline:** 132 test files · 884 tests · all passing on `main` @ `23ddc60` (2027-01-02), plus CI `check` (fetch-depth: 0) and `database-security` jobs and Vercel builds green.

## 1. Automated coverage map (existing gates — reuse, don't reinvent)

| Area | Suites (examples) | What they pin |
|---|---|---|
| Permissions & nav | `permission-drift`, `nav-permissions`, `db-privileges`, `roles` | DB↔frontend role mirror; admin door visibility per role; grant whitelists |
| i18n | `i18n-dict/copy`, `i18n-dict/migration`, `i18n-coverage`, `role-labels.i18n` | Both-direction dictionary sync; no untranslated literals; BN copy byte-identical to release baseline (history-dependent — needs full clone) |
| Privacy & safety | `donor-phone-privacy`, `contact-routes`, `request-privacy`, `public-forms-write-only`, `private-seo`, `requestOwnership` | Phone-free public reads; reveal flow; write-only anon forms |
| Layout/a11y | `a11y-labels`, `mobile-overflow`, `touch-targets`, `contrast`, `theme-tokens`, `floating-layout`, `floating-routes`, `view-system` | Labels, no horizontal overflow, ≥44px targets, token contrast, floating-tool placement per route |
| Domain logic | `request-feed`, `request`, `requestDraft`, `donation`, `dues`, `campaigns`, `campaign-calendar`, `eligibility*`, `sos*`, `community`, `chat-sse`, `reply`, `certificateCheck`, `emergencyVerified`, `ledgerPages`, `finance-approval`, `receiptReview` | Business rules per feature |
| Data integrity | `committee`, `donorImport`, `import-database-review`, `csv`, `report-export`, `sanitize`, `phone`, `password-policy`, `mfa`, `authError`, `dbError`, `settings` | Imports, validation, auth flows |
| Anti-regression sentinels | `silent-failure`, `fake-success`, `audit-regressions`, `copy-voice`, `content-review`, `bounded-body` | No silent error swallowing, no fake success states |
| Component renders | `Hero`, `HomeComposer`, `CommitteeStage`, `TrafficCard`, `DonorDigest`, `ActiveRequests`, `PermissionCenter`, `TodayTasks`, `RequestPostHeader`, `RequestRecordTimeline`, `public-records`, `ConversationStarter`… | Server/client component output incl. async-page rendering |

## 2. Per-change regression protocol

1. **Baseline first:** record green suite + live row-count baseline
   (profiles/donors/requests/committee/campaigns/posts/notifications/donations)
   before any redesign slice.
2. **Targeted suites** for the touched area + always: `nav-permissions`,
   `permission-drift`, `i18n-coverage`, `a11y-labels`, `mobile-overflow`,
   `touch-targets`, `silent-failure`.
3. **Full gates:** `tsc --noEmit` → `lint` → full vitest → `next build`.
   History-dependent suites (`migration`) only mean anything in a full
   (unshallow) clone — verify with `git cat-file -e f0dbae0^{commit}`.
4. **Live smoke (rolled back):** DB behaviour verified inside transactions
   (`BEGIN … ROLLBACK`) as persona (`request.jwt.claims`), then residue
   queries must return 0. Never leave QA rows in production tables —
   homepage shows live requests publicly.
5. **Route spot-checks after deploy:** home, `/requests`, one request
   detail, `/donors`, one donor detail, `/community`, `/dashboard`,
   `/admin` gate (signed-out), `/admin/teams` (leader), push dispatch
   negative probe (401 without secret).
6. **Data-preservation verify:** re-run baseline counts + FK spot checks
   (committee rows, donor↔profile links, donation→donor references).

## 3. Manual flow checklist (critical user journeys)

- [ ] Anonymous: submit blood request → appears in `/requests` + home feed → SOS share works
- [ ] Anonymous: donor search → filter by group/area → donor profile shows no phone
- [ ] Phone reveal: request → officer approves → reveal link opens once
- [ ] Member: register → login → 2FA enrol → dashboard tasks render
- [ ] Member: respond to a request → requester notified in-app
- [ ] Member: post to community → comment/react/share/save → appears in feed
- [ ] Messages: send → unread badge increments → live alert appears → mark read clears badge
- [ ] Profile: upload avatar+cover → public donor profile reflects approved fields only
- [ ] Push (pending user device): opt-in on phone → test notification arrives → opt-out removes subscription
- [ ] Volunteer: public apply → pending → officer activates → public list shows
- [ ] Meeting: publish notice → members notified → QR check-in records attendance once
- [ ] Campaign: create → participation opens → roster updates → certificate verifies by token
- [ ] Finance: record income/expense → dual approval → transparency page updates (public-safe fields only)
- [ ] Admin: role-scoped menus differ per role (moderator vs officer vs leader vs volunteer)
- [ ] Language: toggle BN↔EN on home, requests, dashboard settings — no Bangla leaks in EN mode
- [ ] Mobile: bottom tabs all work; admin pages have no public chrome overlap; forms reachable

## 4. Known coverage gaps (honest)

| Gap | Impact | Plan |
|---|---|---|
| Real-device Web Push delivery (F-50/F-92) | Server path probe-verified; handset receipt unconfirmed | User opts in a phone; one test notification (30s) |
| Email/SMS delivery (F-93/F-94) | Channels absent; flags honest `false` | Needs SMTP/gateway credentials → new integration + tests |
| Visual regression | CSS-token/test gates exist; no screenshot diffing in CI (screenshots folder is manual) | Keep manual spot-checks per slice; consider screenshot baseline later |
| Storage bucket inventory | Audit role can't list buckets | Owner/admin console check (Q-4) |
| Sitemap/robots (F-104) | Presence unverified in this audit | Confirm + add test if missing |

## 5. Definition of done for any future redesign slice

- [ ] No route removed/renamed without 308 + updated map docs
- [ ] Targeted + full suites green; build green; CI `check` green
- [ ] Baseline row counts unchanged (or diff explained & approved)
- [ ] Rolled-back smokes only; residue = 0 verified by query
- [ ] Production spot-checks pass; PR description lists preserved features touched
