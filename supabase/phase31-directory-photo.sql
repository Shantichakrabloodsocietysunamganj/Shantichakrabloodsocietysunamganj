-- ============================================================
-- Phase 31 (P-2) — donor directory cards show profile photos
-- ------------------------------------------------------------
-- Adds `photo_url` (= linked profile avatar) as an APPENDED column
-- to both public donor views so directory/home cards can render the
-- same avatar the public donor profile already shows. WHERE clauses
-- and existing columns are byte-identical; still phone-free.
--
-- Rollback: CREATE OR REPLACE cannot drop a column — recreate the
-- original 5-column definitions (recorded in the Phase 6 audit):
--   public_donor_directory: select id, full_name, blood_group,
--     district, upazila from donors
--     where approved is true and deleted_at is null and public_visible is true
--   public_donors: same with `approved` (no IS TRUE)
-- ============================================================

create or replace view public.public_donor_directory as
select d.id, d.full_name, d.blood_group, d.district, d.upazila,
       p.avatar_url as photo_url
from public.donors d
left join public.profiles p on p.id = d.user_id
where d.approved is true and d.deleted_at is null and d.public_visible is true;

create or replace view public.public_donors as
select d.id, d.full_name, d.blood_group, d.district, d.upazila,
       p.avatar_url as photo_url
from public.donors d
left join public.profiles p on p.id = d.user_id
where d.approved and d.deleted_at is null and d.public_visible is true;
