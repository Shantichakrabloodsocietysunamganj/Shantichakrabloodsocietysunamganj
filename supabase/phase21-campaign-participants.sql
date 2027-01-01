-- =====================================================================
--  PHASE 21 — CAMPAIGN PARTICIPANT MANAGEMENT (additive)
--  Run AFTER phase20-request-response-loop.sql. Safe to re-run.
--
--  Phase 19 added campaign registration (donor/volunteer), but the
--  organizer (campaign creator, staff, or campaigns.manage holder)
--  could not see who registered, and attendance at the venue could
--  not be recorded. This migration closes that loop, phone-free:
--   * get_campaign_participants() — organizer-only participant list
--     (names/avatars/blood group only; never phone numbers).
--   * update_campaign_participation_status() — organizer marks a
--     participant attended (or back to registered); the participant
--     is notified when marked attended.
--   * get_public_campaign_participant_counts() — aggregate counts
--     for public campaigns, safe to show on the public cards.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Organizer-only participant list (phone-free)
-- ---------------------------------------------------------------------
create or replace function public.get_campaign_participants(p_campaign_id uuid)
returns table (
  participation_id uuid,
  campaign_id uuid,
  user_id uuid,
  kind text,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  participant_name text,
  avatar_url text,
  blood_group text,
  is_verified_donor boolean
)
language plpgsql
security definer
stable
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_creator uuid;
  v_can_manage boolean;
begin
  if v_uid is null then return; end if;
  select created_by into v_creator
    from public.campaigns
   where id = p_campaign_id and deleted_at is null;
  if not found then return; end if;
  v_can_manage := public.is_staff()
    or v_creator = v_uid
    or public.has_permission('campaigns.manage', null);
  if not v_can_manage then return; end if;

  return query
  select cp.id,
         cp.campaign_id,
         cp.user_id,
         cp.kind,
         cp.status,
         cp.created_at,
         cp.updated_at,
         case when coalesce(p.full_name, '') like '%@%' or coalesce(p.full_name, '') = ''
              then 'সম্প্রদায়ের সদস্য' else p.full_name end,
         p.avatar_url,
         coalesce(d.blood_group, p.blood_group),
         exists (
           select 1 from public.donors dv
            where dv.user_id = cp.user_id
              and dv.is_verified and dv.approved and dv.deleted_at is null
         )
    from public.campaign_participations cp
    left join public.profiles p on p.id = cp.user_id
    left join lateral (
      select blood_group
        from public.donors
       where user_id = cp.user_id and deleted_at is null
       order by is_verified desc, created_at asc
       limit 1
    ) d on true
   where cp.campaign_id = p_campaign_id
   order by cp.created_at asc;
end;
$$;
revoke all on function public.get_campaign_participants(uuid) from public, anon;
grant execute on function public.get_campaign_participants(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 2) Organizer attendance marking (registered <-> attended)
-- ---------------------------------------------------------------------
create or replace function public.update_campaign_participation_status(
  p_participation_id uuid,
  p_status text
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.campaign_participations%rowtype;
  v_creator uuid;
  v_title text;
  v_can_manage boolean;
begin
  if v_uid is null then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;
  if p_status not in ('registered', 'attended') then
    raise exception 'Invalid participation status' using errcode = '22023';
  end if;

  select * into v_row
    from public.campaign_participations
   where id = p_participation_id
   for update;
  if not found then return false; end if;

  select created_by, title into v_creator, v_title
    from public.campaigns
   where id = v_row.campaign_id;
  v_can_manage := public.is_staff()
    or v_creator = v_uid
    or public.has_permission('campaigns.manage', null);
  if not v_can_manage then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  if v_row.status is not distinct from p_status then return true; end if;

  update public.campaign_participations
     set status = p_status, updated_at = now()
   where id = p_participation_id;

  if p_status = 'attended' and v_uid <> v_row.user_id then
    perform public.scbs_notify_user(
      v_row.user_id, 'campaign', 'ক্যাম্পেইনে আপনার উপস্থিতি নিশ্চিত হয়েছে',
      coalesce(v_title, 'ক্যাম্পেইন') || ' — উপস্থিতির জন্য ধন্যবাদ!',
      '/campaigns', v_uid,
      jsonb_build_object('campaign_id', v_row.campaign_id, 'participation_id', v_row.id));
  end if;
  return true;
end;
$$;
revoke all on function public.update_campaign_participation_status(uuid, text) from public, anon;
grant execute on function public.update_campaign_participation_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- 3) Public aggregate counts (no personal data)
-- ---------------------------------------------------------------------
create or replace function public.get_public_campaign_participant_counts()
returns table (
  campaign_id uuid,
  registered_count bigint,
  attended_count bigint,
  volunteer_count bigint
)
language sql
security definer
stable
set search_path = public, extensions
as $$
  select c.id,
         (count(cp.id) filter (where cp.status = 'registered'))::bigint,
         (count(cp.id) filter (where cp.status = 'attended'))::bigint,
         (count(cp.id) filter (where cp.kind = 'volunteer' and cp.status in ('registered', 'attended')))::bigint
    from public.campaigns c
    left join public.campaign_participations cp on cp.campaign_id = c.id
   where c.deleted_at is null and c.is_public and c.status <> 'cancelled'
     and c.ends_at > now() - interval '30 days'
   group by c.id;
$$;
revoke all on function public.get_public_campaign_participant_counts() from public;
grant execute on function public.get_public_campaign_participant_counts() to anon, authenticated;
