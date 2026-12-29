-- site_settings: who last checked the /emergency phone directory, and when.
-- APPLIED to production on 2026-12-29; keep this file as the source of truth.
--
-- Why two columns and not a timestamp: the date is a human claim ("আমরা
-- ২৯ ডিসেম্বর সব নম্বরে ফোন করে দেখেছি"), so it must be entered by an officer
-- rather than inferred from when the row was edited. Until it is set the public
-- page shows no date at all — a wrong "verified today" badge is worse than none.
--
-- Read path: src/lib/settings.ts → /emergency (badge + staleness warning).
-- Write path: /admin/settings (requires site.identity.manage; the RLS policy on
-- site_settings still demands is_admin()).
begin;

alter table public.site_settings
  add column if not exists emergency_verified_on date,
  add column if not exists emergency_verified_by text;

comment on column public.site_settings.emergency_verified_on is
  'Last date an officer confirmed the /emergency phone directory still works. NULL = never verified.';
comment on column public.site_settings.emergency_verified_by is
  'Who verified the emergency directory (name or role). Shown publicly next to the date.';

commit;
