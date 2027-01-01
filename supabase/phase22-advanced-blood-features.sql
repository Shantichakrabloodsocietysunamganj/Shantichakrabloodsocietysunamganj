-- =====================================================================
--  PHASE 22 — ADVANCED BLOOD DONATION FEATURES (additive, privacy-safe)
--  Run AFTER phase21-campaign-participants.sql. Safe to re-run.
--
--  Builds on the phase19-21 social platform without rebuilding it:
--   1) Smart matching v2: 90-day eligibility window from the last
--      donation, verified-donor ranking, last-donation data returned.
--      Compatibility group alone never declares medical eligibility.
--   2) Location finder v2: proximity tiers (same upazila/district)
--      for ordering search results; no coordinates are stored or
--      exposed — only the existing district/upazila text fields.
--   3) Live tracking: append-only blood_request_events log written
--      by triggers + a phone-free timeline RPC. Owners/staff update
--      status through a validated RPC.
--   4) Emergency alerts v2: matching notifications fire when a
--      request becomes approved (not on unverified insert), skip
--      donors inside the 90-day window, de-duplicate per donor,
--      honour preferences, and alert staff for emergencies. This
--      recreation also fixes the AB-/AB+ compatibility lists that
--      were truncated in the condensed phase19 execution.
--   5) Donor achievements: computed only from verified donations
--      (milestones), real responses, and real volunteering.
--      Duplicate donation records are rejected at submit/review.
--   6) Analytics + admin control: staff-only aggregate RPCs
--      (location-wise donors, campaign performance, duplicate
--      request candidates, suspicious-activity metrics).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Smart matching v2 — eligibility window + richer ranking
-- ---------------------------------------------------------------------
drop function if exists public.get_matching_donors(uuid, integer);
create function public.get_matching_donors(p_request_id uuid, p_limit integer default 6)
returns table (
  id uuid,
  full_name text,
  blood_group text,
  district text,
  upazila text,
  match_rank integer,
  last_donation_date date,
  is_verified boolean
)
language plpgsql
security definer
stable
set search_path = public, extensions
as $$
declare
  v_req public.blood_requests%rowtype;
  v_groups text[];
  v_limit integer := least(greatest(coalesce(p_limit, 6), 1), 12);
  v_eligible_before date := (now() at time zone 'Asia/Dhaka')::date - 90;
begin
  select * into v_req from public.blood_requests br0 where br0.id = p_request_id and br0.deleted_at is null;
  if not found then return; end if;
  v_groups := case v_req.blood_group
    when 'O-' then array['O-']
    when 'O+' then array['O-','O+']
    when 'A-' then array['O-','A-']
    when 'A+' then array['O-','O+','A-','A+']
    when 'B-' then array['O-','B-']
    when 'B+' then array['O-','O+','B-','B+']
    when 'AB-' then array['O-','A-','B-','AB-']
    when 'AB+' then array['O-','O+','A-','A+','B-','B+','AB-','AB+']
    else array[]::text[]
  end;
  return query
  select d.id, d.full_name, d.blood_group, d.district, d.upazila,
         (case when d.upazila = v_req.upazila then 0 when d.district = v_req.district then 1 else 2 end
          + case when d.blood_group = v_req.blood_group then 0 else 10 end
          + case when d.is_verified then 0 else 3 end)::integer as match_rank,
         d.last_donation_date,
         d.is_verified
    from public.donors d
   where d.approved and d.deleted_at is null and d.public_visible
     and d.is_available and d.availability_status = 'available'
     and d.blood_group = any(v_groups)
     -- 90-day eligibility window: men/women alike per ELIGIBLE_DAYS=90.
     -- This only pre-filters likely-ineligible donors; final
     -- eligibility is always confirmed by the hospital/blood bank.
     and (d.last_donation_date is null or d.last_donation_date <= v_eligible_before)
   order by match_rank, d.full_name asc
   limit v_limit;
end;
$$;
revoke all on function public.get_matching_donors(uuid, integer) from public;
grant execute on function public.get_matching_donors(uuid, integer) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 2) Location finder v2 — proximity-tier ordering (no coordinates)
-- ---------------------------------------------------------------------
drop function if exists public.search_public_donors(text, text, text, text, boolean, integer, integer);
create function public.search_public_donors(
  p_blood_group text default null,
  p_district text default null,
  p_upazila text default null,
  p_search text default null,
  p_available_only boolean default false,
  p_limit integer default 24,
  p_offset integer default 0,
  p_near_district text default null,
  p_near_upazila text default null
)
returns table (
  id uuid,
  full_name text,
  blood_group text,
  district text,
  upazila text,
  availability_status text,
  is_verified boolean,
  last_donation_date date,
  proximity_tier integer,
  total_count bigint
)
language sql
security definer
stable
set search_path = public, extensions
as $$
  select d.id, d.full_name, d.blood_group, d.district, d.upazila,
         d.availability_status, d.is_verified, d.last_donation_date,
         (case when coalesce(p_near_upazila, '') <> '' and d.upazila = p_near_upazila
                    and (coalesce(p_near_district, '') = '' or d.district = p_near_district) then 0
               when coalesce(p_near_district, '') <> '' and d.district = p_near_district then 1
               else 2 end)::integer as proximity_tier,
         count(*) over()::bigint as total_count
    from public.donors d
   where d.approved and d.deleted_at is null and d.public_visible
     and (p_blood_group is null or p_blood_group = '' or d.blood_group = p_blood_group)
     and (p_district is null or p_district = '' or d.district = p_district)
     and (p_upazila is null or p_upazila = '' or d.upazila = p_upazila)
     and (not coalesce(p_available_only, false)
          or (d.is_available and d.availability_status = 'available'))
     and (p_search is null or btrim(p_search) = ''
          or d.full_name ilike '%' || p_search || '%'
          or d.district ilike '%' || p_search || '%'
          or d.upazila ilike '%' || p_search || '%')
   order by (case when coalesce(p_near_upazila, '') <> '' and d.upazila = p_near_upazila
                    and (coalesce(p_near_district, '') = '' or d.district = p_near_district) then 0
                   when coalesce(p_near_district, '') <> '' and d.district = p_near_district then 1
                   else 2 end),
            d.full_name asc
   limit least(greatest(coalesce(p_limit, 24), 1), 100)
   offset greatest(coalesce(p_offset, 0), 0);
$$;
revoke all on function public.search_public_donors(text, text, text, text, boolean, integer, integer, text, text) from public;
grant execute on function public.search_public_donors(text, text, text, text, boolean, integer, integer, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 3) Live tracking — append-only activity log + timeline RPC
-- ---------------------------------------------------------------------
create table if not exists public.blood_request_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.blood_requests(id) on delete cascade,
  event_type text not null check (event_type in (
    'submitted', 'donors_notified', 'donor_responded',
    'pending', 'approved', 'responding', 'arranged', 'completed', 'cancelled', 'expired')),
  status text,
  actor_id uuid references public.profiles(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists blood_request_events_request_idx
  on public.blood_request_events (request_id, created_at asc);
alter table public.blood_request_events enable row level security;
revoke all on public.blood_request_events from public, anon, authenticated;

create or replace function public.scbs_log_blood_request_event()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if tg_table_name = 'blood_requests' then
    if tg_op = 'INSERT' then
      insert into public.blood_request_events (request_id, event_type, status, actor_id, created_at)
      values (new.id, 'submitted', new.status, auth.uid(), coalesce(new.created_at, now()));
      if new.status is distinct from 'pending' then
        insert into public.blood_request_events (request_id, event_type, status, actor_id, created_at)
        values (new.id, new.status, new.status, auth.uid(), coalesce(new.created_at, now()));
      end if;
      return new;
    end if;
    if tg_op = 'UPDATE' and new.status is distinct from old.status then
      insert into public.blood_request_events (request_id, event_type, status, actor_id, created_at)
      values (new.id, new.status, new.status, auth.uid(), now());
    end if;
    return new;
  elsif tg_table_name = 'blood_request_responses' then
    insert into public.blood_request_events (request_id, event_type, status, actor_id, metadata, created_at)
    values (new.request_id, 'donor_responded', new.status, new.donor_user_id,
            jsonb_build_object('response_id', new.id, 'response_status', new.status), now());
    return new;
  end if;
  return new;
end;
$$;
revoke all on function public.scbs_log_blood_request_event() from public, anon, authenticated;
drop trigger if exists scbs_log_request_events on public.blood_requests;
create trigger scbs_log_request_events
  after insert on public.blood_requests
  for each row execute function public.scbs_log_blood_request_event();
drop trigger if exists scbs_log_request_status_events on public.blood_requests;
create trigger scbs_log_request_status_events
  after update of status on public.blood_requests
  for each row execute function public.scbs_log_blood_request_event();
drop trigger if exists scbs_log_response_events on public.blood_request_responses;
create trigger scbs_log_response_events
  after insert on public.blood_request_responses
  for each row execute function public.scbs_log_blood_request_event();

-- Backfill (idempotent): submitted for every existing request, a
-- current-status marker for non-pending ones, and donors_notified
-- where matching notifications were already delivered.
insert into public.blood_request_events (request_id, event_type, status, created_at)
select br.id, 'submitted', br.status, br.created_at
  from public.blood_requests br
 where not exists (select 1 from public.blood_request_events e
                    where e.request_id = br.id and e.event_type = 'submitted');

insert into public.blood_request_events (request_id, event_type, status, created_at)
select br.id, br.status, br.status, coalesce(br.updated_at, br.created_at)
  from public.blood_requests br
 where br.status is distinct from 'pending'
   and not exists (select 1 from public.blood_request_events e
                    where e.request_id = br.id and e.event_type = br.status);

insert into public.blood_request_events (request_id, event_type, status, metadata, created_at)
select (n.metadata ->> 'request_id')::uuid,
       'donors_notified', null,
       jsonb_build_object('notified_count', count(distinct n.user_id)),
       min(n.created_at)
  from public.notifications n
 where n.type in ('matching_blood_request', 'emergency_blood_request')
   and n.metadata ->> 'request_id' is not null
   and exists (select 1 from public.blood_requests br where br.id = (n.metadata ->> 'request_id')::uuid)
   and not exists (select 1 from public.blood_request_events e
                    where e.request_id = (n.metadata ->> 'request_id')::uuid and e.event_type = 'donors_notified')
 group by n.metadata ->> 'request_id';

create or replace function public.get_blood_request_timeline(p_request_id uuid)
returns table (
  event_type text,
  status text,
  created_at timestamptz,
  metadata jsonb
)
language sql
security definer
stable
set search_path = public, extensions
as $$
  select e.event_type, e.status, e.created_at, e.metadata
    from public.blood_request_events e
    join public.blood_requests br on br.id = e.request_id
   where e.request_id = p_request_id and br.deleted_at is null
   order by e.created_at asc, e.id asc;
$$;
revoke all on function public.get_blood_request_timeline(uuid) from public;
grant execute on function public.get_blood_request_timeline(uuid) to anon, authenticated;

create or replace function public.update_my_blood_request_status(
  p_request_id uuid,
  p_status text
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_req public.blood_requests%rowtype;
  v_is_staff boolean;
begin
  if v_uid is null then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;
  if p_status not in ('pending', 'approved', 'responding', 'arranged', 'completed', 'cancelled', 'expired') then
    raise exception 'Invalid request status' using errcode = '22023';
  end if;
  select * into v_req
    from public.blood_requests
   where id = p_request_id and deleted_at is null
   for update;
  if not found then return false; end if;

  v_is_staff := public.is_staff();
  if v_is_staff then
    null; -- staff may correct any status
  elsif v_req.requested_by = v_uid then
    if v_req.status in ('pending', 'approved', 'responding') then
      if p_status not in ('arranged', 'completed', 'cancelled') then
        raise exception 'You can only mark this request arranged, completed or cancelled' using errcode = '42501';
      end if;
    elsif v_req.status = 'arranged' then
      if p_status not in ('completed', 'cancelled') then
        raise exception 'You can only complete or cancel an arranged request' using errcode = '42501';
      end if;
    else
      raise exception 'This request is already closed' using errcode = '22023';
    end if;
  else
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  if v_req.status is not distinct from p_status then return true; end if;
  update public.blood_requests set status = p_status where id = p_request_id;
  return true;
end;
$$;
revoke all on function public.update_my_blood_request_status(uuid, text) from public, anon;
grant execute on function public.update_my_blood_request_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- 4) Emergency-aware matching notifications v2
--    Fires when a request BECOMES approved (verified/live), skips
--    donors inside the 90-day window, honours preferences, alerts
--    staff for emergencies, and logs a donors_notified event.
--    Once-only per request (status transition), so no spam; alerts
--    stop mattering once the request leaves the open statuses
--    because matching/feed surfaces only show open requests.
-- ---------------------------------------------------------------------
create or replace function public.scbs_notify_matching_request()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_groups text[];
  v_emergency boolean;
  v_count integer;
  v_staff uuid;
begin
  if new.status <> 'approved' then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'approved' then return new; end if;
  -- Anti-spam cooldown: never re-notify donors for the same request
  -- within one hour (e.g. approved -> pending -> approved flips).
  if exists (select 1 from public.blood_request_events e
              where e.request_id = new.id and e.event_type = 'donors_notified'
                and e.created_at >= now() - interval '1 hour') then
    return new;
  end if;

  v_emergency := coalesce(new.request_type, 'normal') = 'emergency'
    or new.needed_date <= (now() at time zone 'Asia/Dhaka')::date + 1;

  v_groups := case new.blood_group
    when 'O-' then array['O-']
    when 'O+' then array['O-','O+']
    when 'A-' then array['O-','A-']
    when 'A+' then array['O-','O+','A-','A+']
    when 'B-' then array['O-','B-']
    when 'B+' then array['O-','O+','B-','B+']
    when 'AB-' then array['O-','A-','B-','AB-']
    when 'AB+' then array['O-','O+','A-','A+','B-','B+','AB-','AB+']
    else array[]::text[]
  end;

  insert into public.notifications (user_id, title, body, type, link, metadata)
  select distinct on (d.user_id)
         d.user_id,
         case when v_emergency then 'জরুরি রক্তের অনুরোধ' else 'আপনার গ্রুপের রক্তের অনুরোধ' end,
         'গ্রুপ ' || new.blood_group || ' · ' || new.hospital || ' · ' || coalesce(new.upazila, ''),
         case when v_emergency then 'emergency_blood_request' else 'matching_blood_request' end,
         '/requests/' || new.id::text,
         jsonb_build_object('request_id', new.id, 'blood_group', new.blood_group, 'emergency', v_emergency)
    from public.donors d
    join public.profiles p on p.id = d.user_id
    left join public.notification_preferences np on np.user_id = d.user_id
   where d.user_id is not null
     and d.user_id <> new.requested_by
     and d.approved and d.deleted_at is null and d.public_visible
     and d.is_available and d.availability_status = 'available'
     and d.blood_group = any(v_groups)
     and (d.last_donation_date is null
          or d.last_donation_date <= (now() at time zone 'Asia/Dhaka')::date - 90)
     and p.is_active
     and lower(coalesce(np.preferences ->> 'matching_requests', 'true')) not in ('false', '0', 'no')
   order by d.user_id,
            (case when d.upazila = new.upazila then 0 when d.district = new.district then 1 else 2 end),
            (case when d.blood_group = new.blood_group then 0 else 1 end),
            d.created_at asc;
  get diagnostics v_count = row_count;

  insert into public.blood_request_events (request_id, event_type, status, actor_id, metadata, created_at)
  values (new.id, 'donors_notified', null, auth.uid(),
          jsonb_build_object('notified_count', v_count, 'emergency', v_emergency), now())
  on conflict do nothing;

  if v_emergency then
    for v_staff in
      select p.id from public.profiles p
        left join public.notification_preferences np on np.user_id = p.id
       where p.is_active and p.id <> new.requested_by
         and p.role in ('admin','founder','president','general_secretary','cashier','moderator')
         and lower(coalesce(np.preferences ->> 'matching_requests', 'true')) not in ('false', '0', 'no')
    loop
      perform public.scbs_notify_user(
        v_staff, 'emergency_blood_request', 'জরুরি রক্তের অনুরোধ',
        'গ্রুপ ' || new.blood_group || ' · ' || new.hospital || ' · ' || coalesce(new.upazila, ''),
        '/requests/' || new.id::text, new.requested_by,
        jsonb_build_object('request_id', new.id, 'emergency', true));
    end loop;
  end if;
  return new;
end;
$$;
revoke all on function public.scbs_notify_matching_request() from public, anon, authenticated;
drop trigger if exists scbs_notify_matching_blood_request on public.blood_requests;
create trigger scbs_notify_matching_blood_request
  after insert or update of status on public.blood_requests
  for each row execute function public.scbs_notify_matching_request();

-- Community blood-needed posts: same eligibility window for donors.
create or replace function public.scbs_notify_community_post()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_req public.blood_requests%rowtype;
  v_group text;
  v_groups text[];
begin
  if new.status <> 'published' or new.deleted_at is not null then return new; end if;

  if new.category = 'organization_announcement' then
    insert into public.notifications (user_id, title, body, type, link, actor_id, metadata)
    select p.id,
           'সংগঠনের ঘোষণা',
           left(regexp_replace(new.content, '\s+', ' ', 'g'), 180),
           'community_activity',
           '/community/' || new.id::text,
           new.author_id,
           jsonb_build_object('post_id', new.id, 'category', new.category)
      from public.profiles p
      left join public.notification_preferences np on np.user_id = p.id
     where p.is_active and p.id <> new.author_id
       and lower(coalesce(np.preferences ->> 'community_activity', 'true')) not in ('false', '0', 'no');
    return new;
  end if;

  if new.category not in ('blood_needed', 'emergency_blood_request') then return new; end if;

  v_group := new.blood_group;
  if new.linked_request_id is not null then
    select * into v_req from public.blood_requests where id = new.linked_request_id;
    if found then v_group := coalesce(v_group, v_req.blood_group); end if;
  end if;
  if v_group is null then return new; end if;

  v_groups := case v_group
    when 'O-' then array['O-']
    when 'O+' then array['O-','O+']
    when 'A-' then array['O-','A-']
    when 'A+' then array['O-','O+','A-','A+']
    when 'B-' then array['O-','B-']
    when 'B+' then array['O-','O+','B-','B+']
    when 'AB-' then array['O-','A-','B-','AB-']
    when 'AB+' then array['O-','O+','A-','A+','B-','B+','AB-','AB+']
    else array[]::text[]
  end;

  insert into public.notifications (user_id, title, body, type, link, actor_id, metadata)
  select distinct on (d.user_id)
         d.user_id,
         'আপনার গ্রুপের রক্তের অনুরোধ',
         left(regexp_replace(new.content, '\s+', ' ', 'g'), 180),
         'matching_blood_request',
         '/community/' || new.id::text,
         new.author_id,
         jsonb_build_object('post_id', new.id, 'blood_group', v_group)
    from public.donors d
    join public.profiles p on p.id = d.user_id
    left join public.notification_preferences np on np.user_id = d.user_id
   where d.user_id is not null
     and d.user_id <> new.author_id
     and d.approved and d.deleted_at is null and d.public_visible
     and d.is_available and d.availability_status = 'available'
     and d.blood_group = any(v_groups)
     and (d.last_donation_date is null
          or d.last_donation_date <= (now() at time zone 'Asia/Dhaka')::date - 90)
     and p.is_active
     and lower(coalesce(np.preferences ->> 'matching_requests', 'true')) not in ('false', '0', 'no')
   order by d.user_id,
            (case when v_req.id is not null and d.upazila = v_req.upazila then 0
                  when v_req.id is not null and d.district = v_req.district then 1 else 2 end),
            (case when d.blood_group = v_group then 0 else 1 end),
            d.created_at asc;
  return new;
end;
$$;
revoke all on function public.scbs_notify_community_post() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 5) Donor achievements (verified-only) + duplicate guards
-- ---------------------------------------------------------------------
create or replace function public.get_public_donor_achievements(p_donor_id uuid)
returns table (
  achievement_key text,
  threshold integer,
  current_value integer,
  unlocked boolean,
  unlocked_at timestamptz
)
language plpgsql
security definer
stable
set search_path = public, extensions
as $$
declare
  v_user uuid;
  v_donations integer;
  v_responses integer;
  v_volunteer integer;
  v_at timestamptz;
  v_threshold integer;
  v_key text;
begin
  select user_id into v_user
    from public.donors
   where id = p_donor_id and approved and deleted_at is null and public_visible;
  if not found then return; end if;

  select count(*)::integer into v_donations
    from public.donations
   where donor_id = p_donor_id and coalesce(verification_status, 'verified') = 'verified';

  if v_user is not null then
    select count(*)::integer into v_responses
      from public.blood_request_responses
     where donor_user_id = v_user and status <> 'withdrawn';
    select count(*)::integer into v_volunteer
      from public.campaign_participations
     where user_id = v_user and kind = 'volunteer' and status in ('registered', 'attended');
  else
    v_responses := 0;
    v_volunteer := 0;
  end if;

  for v_threshold, v_key in (values (1, 'first_donation'), (3, 'donations_3'),
                             (5, 'donations_5'), (10, 'donations_10')) loop
    v_at := null;
    if v_donations >= v_threshold then
      select (d.donated_at)::timestamptz into v_at
        from public.donations d
       where d.donor_id = p_donor_id and coalesce(d.verification_status, 'verified') = 'verified'
       order by d.donated_at asc, d.created_at asc
       offset v_threshold - 1 limit 1;
    end if;
    achievement_key := v_key;
    threshold := v_threshold;
    current_value := v_donations;
    unlocked := v_donations >= v_threshold;
    unlocked_at := v_at;
    return next;
  end loop;

  v_at := null;
  if v_responses >= 5 then
    select created_at into v_at
      from public.blood_request_responses
     where donor_user_id = v_user and status <> 'withdrawn'
     order by created_at asc offset 4 limit 1;
  end if;
  achievement_key := 'community_helper';
  threshold := 5;
  current_value := v_responses;
  unlocked := v_responses >= 5;
  unlocked_at := v_at;
  return next;

  v_at := null;
  if v_volunteer >= 3 then
    select created_at into v_at
      from public.campaign_participations
     where user_id = v_user and kind = 'volunteer' and status in ('registered', 'attended')
     order by created_at asc offset 2 limit 1;
  end if;
  achievement_key := 'active_volunteer';
  threshold := 3;
  current_value := v_volunteer;
  unlocked := v_volunteer >= 3;
  unlocked_at := v_at;
  return next;
end;
$$;
revoke all on function public.get_public_donor_achievements(uuid) from public;
grant execute on function public.get_public_donor_achievements(uuid) to anon, authenticated;

create index if not exists donations_donor_date_idx
  on public.donations (donor_id, donated_at desc);

-- Duplicate guard at submit time (same donor + date + units recently
-- recorded and not rejected).
create or replace function public.submit_donation_record(
  p_donation_date date,
  p_units int default 1,
  p_location text default null,
  p_hospital_or_org text default null,
  p_note text default null,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_donor public.donors%rowtype;
  v_today date := (now() at time zone 'Asia/Dhaka')::date;
  v_new_id uuid;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and is_active) then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;
  select * into v_donor
    from public.donors
   where user_id = v_uid and deleted_at is null
   order by created_at asc
   limit 1;
  if not found then raise exception 'A donor profile is required' using errcode = '22023'; end if;
  if p_donation_date is null or p_donation_date > v_today or p_donation_date < v_today - interval '40 years' then
    raise exception 'Invalid donation date' using errcode = '22023';
  end if;
  if p_units is null or p_units < 1 or p_units > 10 then
    raise exception 'Units must be 1-10' using errcode = '22023';
  end if;
  if length(coalesce(btrim(p_location), '')) > 200
     or length(coalesce(btrim(p_hospital_or_org), '')) > 200
     or length(coalesce(btrim(p_note), '')) > 500 then
    raise exception 'Donation details are too long' using errcode = '22023';
  end if;
  if p_request_id is not null and not exists (
    select 1 from public.blood_requests where id = p_request_id and deleted_at is null) then
    raise exception 'Linked request not found' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.donations
     where donor_id = v_donor.id
       and donated_at = p_donation_date
       and units = p_units
       and coalesce(verification_status, 'verified') <> 'rejected'
       and created_at > now() - interval '30 days'
  ) then
    raise exception 'A donation record for this date already exists' using errcode = '22023';
  end if;

  insert into public.donations
    (donor_id, request_id, donated_at, units, note, blood_group, location, hospital_or_org, verification_status, submitted_by)
  values
    (v_donor.id, p_request_id, p_donation_date, p_units, nullif(btrim(coalesce(p_note,'')), ''),
     v_donor.blood_group, nullif(btrim(coalesce(p_location,'')), ''),
     nullif(btrim(coalesce(p_hospital_or_org,'')), ''), 'pending', v_uid)
  returning id into v_new_id;
  return v_new_id;
end;
$$;
revoke all on function public.submit_donation_record(date, int, text, text, text, uuid) from public, anon;
grant execute on function public.submit_donation_record(date, int, text, text, text, uuid) to authenticated;

-- Duplicate guard at review time: never verify a second row for the
-- same donor + date + units.
create or replace function public.review_donation_record(p_donation_id uuid, p_verification_status text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_don public.donations%rowtype;
begin
  if not public.is_staff() then raise exception 'Not authorized' using errcode = '42501'; end if;
  if p_verification_status not in ('verified', 'rejected', 'pending') then
    raise exception 'Invalid verification status' using errcode = '22023';
  end if;
  select * into v_don from public.donations where id = p_donation_id for update;
  if not found then return false; end if;
  if p_verification_status = 'verified' and coalesce(v_don.verification_status, 'verified') <> 'verified' then
    if exists (
      select 1 from public.donations
       where donor_id = v_don.donor_id
         and donated_at = v_don.donated_at
         and units = v_don.units
         and id <> v_don.id
         and coalesce(verification_status, 'verified') = 'verified'
    ) then
      raise exception 'A verified donation for this date already exists' using errcode = '22023';
    end if;
  end if;
  update public.donations
     set verification_status = p_verification_status,
         verified_by = auth.uid(),
         verified_at = case when p_verification_status = 'verified' then now() else verified_at end
   where id = p_donation_id;
  return found;
end;
$$;
revoke all on function public.review_donation_record(uuid, text) from public, anon;
grant execute on function public.review_donation_record(uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- 6) Analytics (staff-only aggregate RPC, real data, period filter)
-- ---------------------------------------------------------------------
create or replace function public.get_blood_analytics(p_days integer default 90)
returns jsonb
language plpgsql
security definer
stable
set search_path = public, extensions
as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 90), 1), 3650);
  v_months integer;
  v_result jsonb;
begin
  if not public.is_staff() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  v_months := least(greatest(ceil(v_days / 30.0)::integer, 1), 24);

  with months as (
    select date_trunc('month', (now() at time zone 'Asia/Dhaka') - (interval '1 month' * n))::date as month_start
      from generate_series(0, v_months - 1) n
  ), per_month as (
    select m.month_start,
           count(d.id)::bigint as donations,
           coalesce(sum(d.units), 0)::bigint as units
      from months m
      left join public.donations d
        on d.donated_at >= m.month_start
       and d.donated_at < (m.month_start + interval '1 month')::date
       and coalesce(d.verification_status, 'verified') = 'verified'
     group by m.month_start
  ), monthly as (
    select coalesce(jsonb_agg(jsonb_build_object(
             'month', to_char(month_start, 'YYYY-MM'),
             'donations', donations, 'units', units) order by month_start), '[]'::jsonb) as j
      from per_month
  ), by_district as (
    select coalesce(jsonb_agg(jsonb_build_object('name', district, 'count', n) order by n desc), '[]'::jsonb) as j
      from (select district, count(*)::bigint as n from public.donors
             where deleted_at is null and district is not null
             group by district order by n desc limit 20) s
  ), by_upazila as (
    select coalesce(jsonb_agg(jsonb_build_object('name', upazila, 'count', n) order by n desc), '[]'::jsonb) as j
      from (select upazila, count(*)::bigint as n from public.donors
             where deleted_at is null and upazila is not null
             group by upazila order by n desc limit 20) s
  ), groups as (
    select coalesce(jsonb_object_agg(blood_group, n), '{}'::jsonb) as j
      from (select blood_group, count(*)::bigint as n from public.donors
             where deleted_at is null group by blood_group) g
  ), req_status as (
    select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) as j
      from (select status, count(*)::bigint as n from public.blood_requests
             where deleted_at is null group by status) s
  ), resp_status as (
    select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) as j
      from (select status, count(*)::bigint as n from public.blood_request_responses
             group by status) s
  ), camp_perf as (
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', c.id, 'title', c.title, 'starts_at', c.starts_at,
             'registered', coalesce(cp.registered, 0),
             'attended', coalesce(cp.attended, 0),
             'volunteers', coalesce(cp.volunteers, 0)) order by c.starts_at desc), '[]'::jsonb) as j
      from (select id, title, starts_at from public.campaigns
             where deleted_at is null order by starts_at desc limit 50) c
      left join (
        select campaign_id,
               count(*) filter (where status = 'registered')::bigint as registered,
               count(*) filter (where status = 'attended')::bigint as attended,
               count(*) filter (where kind = 'volunteer' and status in ('registered', 'attended'))::bigint as volunteers
          from public.campaign_participations group by campaign_id
      ) cp on cp.campaign_id = c.id
  )
  select jsonb_build_object(
    'period_days', v_days,
    'total_donors', (select count(*) from public.donors where deleted_at is null),
    'verified_donors', (select count(*) from public.donors where deleted_at is null and is_verified),
    'available_donors', (select count(*) from public.donors where deleted_at is null and is_available and availability_status = 'available'),
    'new_donors_in_period', (select count(*) from public.donors where deleted_at is null and created_at >= now() - (v_days || ' days')::interval),
    'active_requests', (select count(*) from public.blood_requests where deleted_at is null and status in ('pending','approved','responding','arranged')),
    'emergency_active_requests', (select count(*) from public.blood_requests where deleted_at is null and status in ('pending','approved','responding','arranged') and request_type = 'emergency'),
    'requests_in_period', (select count(*) from public.blood_requests where deleted_at is null and created_at >= now() - (v_days || ' days')::interval),
    'completed_in_period', (select count(distinct request_id) from public.blood_request_events where event_type = 'completed' and created_at >= now() - (v_days || ' days')::interval),
    'donations_in_period', (select count(*) from public.donations where coalesce(verification_status, 'verified') = 'verified' and donated_at >= (now() at time zone 'Asia/Dhaka')::date - v_days),
    'donation_units_in_period', (select coalesce(sum(units), 0) from public.donations where coalesce(verification_status, 'verified') = 'verified' and donated_at >= (now() at time zone 'Asia/Dhaka')::date - v_days),
    'responses_in_period', (select count(*) from public.blood_request_responses where created_at >= now() - (v_days || ' days')::interval),
    'monthly_donations', (select j from monthly),
    'blood_group_distribution', (select j from groups),
    'donors_by_district', (select j from by_district),
    'donors_by_upazila', (select j from by_upazila),
    'request_status_distribution', (select j from req_status),
    'response_status_distribution', (select j from resp_status),
    'campaigns', (select j from camp_perf)
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.get_blood_analytics(integer) from public, anon;
grant execute on function public.get_blood_analytics(integer) to authenticated;

-- ---------------------------------------------------------------------
-- 7) Admin control center RPCs (staff-only)
-- ---------------------------------------------------------------------
create or replace function public.get_duplicate_blood_request_candidates()
returns table (
  request_id uuid,
  patient_name text,
  blood_group text,
  hospital text,
  needed_date date,
  status text,
  request_type text,
  created_at timestamptz
)
language plpgsql
security definer
stable
set search_path = public, extensions
as $$
begin
  if not public.is_staff() then return; end if;
  return query
  with groups as (
    select lower(btrim(hospital)) as h, blood_group, needed_date
      from public.blood_requests
     where deleted_at is null
       and status in ('pending', 'approved', 'responding', 'arranged')
     group by lower(btrim(hospital)), blood_group, needed_date
    having count(*) > 1
  )
  select br.id, br.patient_name, br.blood_group, br.hospital,
         br.needed_date, br.status, br.request_type, br.created_at
    from public.blood_requests br
    join groups g
      on lower(btrim(br.hospital)) = g.h
     and br.blood_group = g.blood_group
     and br.needed_date = g.needed_date
   where br.deleted_at is null
   order by br.needed_date asc, lower(btrim(br.hospital)) asc, br.created_at asc
   limit 100;
end;
$$;
revoke all on function public.get_duplicate_blood_request_candidates() from public, anon;
grant execute on function public.get_duplicate_blood_request_candidates() to authenticated;

create or replace function public.get_suspicious_activity_summary()
returns table (
  metric_key text,
  metric_value bigint,
  detail text
)
language plpgsql
security definer
stable
set search_path = public, extensions
as $$
begin
  if not public.is_staff() then return; end if;
  return query
  select 'members_10plus_posts_last_hour'::text,
         (select count(*) from (
            select author_id from public.community_posts
             where deleted_at is null and created_at > now() - interval '1 hour'
             group by author_id having count(*) >= 10) s)::bigint,
         (select max(n)::text from (
            select count(*)::bigint as n from public.community_posts
             where deleted_at is null and created_at > now() - interval '1 hour'
             group by author_id) m)
  union all
  select 'members_20plus_responses_today'::text,
         (select count(*) from (
            select donor_user_id from public.blood_request_responses
             where created_at > now() - interval '1 day'
             group by donor_user_id having count(*) >= 20) s)::bigint,
         (select max(n)::text from (
            select count(*)::bigint as n from public.blood_request_responses
             where created_at > now() - interval '1 day'
             group by donor_user_id) m)
  union all
  select 'open_post_reports'::text,
         (select count(*) from public.post_reports where status in ('open', 'reviewing'))::bigint,
         null
  union all
  select 'pending_donations_over_7_days'::text,
         (select count(*) from public.donations
           where verification_status = 'pending' and created_at < now() - interval '7 days')::bigint,
         null
  union all
  select 'pending_requests'::text,
         (select count(*) from public.blood_requests where deleted_at is null and status = 'pending')::bigint,
         null
  union all
  select 'unapproved_donors'::text,
         (select count(*) from public.donors where deleted_at is null and not approved)::bigint,
         null;
end;
$$;
revoke all on function public.get_suspicious_activity_summary() from public, anon;
grant execute on function public.get_suspicious_activity_summary() to authenticated;
