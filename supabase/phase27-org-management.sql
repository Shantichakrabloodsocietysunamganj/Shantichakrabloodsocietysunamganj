-- =============================================================
--  Phase 27 — Organization management (the "Phase 4" org system)
--  Extends the existing platform; does NOT replace committees,
--  campaigns/events, finance, dues or the existing role system.
--
--  What already existed (audited 2027-01-01, left untouched):
--    * committee_members (tier hierarchy, term, photo, is_active)
--    * campaigns + campaign_participations (event ops + reports)
--    * events (public content listing)
--    * finance_transactions + finance_audit_events (dual approval,
--      void/reversal, public ledger, receipts, monthly RPCs)
--    * profiles/role_permissions (13 permission keys, seat limits)
--    * volunteers (name/phone/email/upazila/role/status only)
--
--  What this file adds:
--    1. volunteers: profile link, photo, blood group, district,
--       skills, availability, responsibilities, area, updated_at;
--       status lifecycle pending -> active -> suspended (and inactive).
--    2. org_areas: district / upazila / union / branch registry,
--       seeded from the real Sylhet-division list in
--       frontend/src/data/constants.ts (geography, not people).
--    3. org_teams + org_team_members + org_team_assignments:
--       teams with leaders, members, areas, campaign assignments.
--    4. org_event_volunteers: volunteer assignment to campaigns.
--    5. org_meetings: schedule, notice, agenda, minutes, decisions,
--       documents, QR check-in token; members notified on publish.
--    6. attendance_records: present/absent/excused per activity kind
--       (monthly_meeting, meeting, campaign, volunteer_event,
--       training, special_program). Nothing is auto-marked absent —
--       a row exists only when a person records it.
--    7. Five new permission keys + team_leader grants:
--       volunteers.manage / teams.manage / attendance.manage /
--       meetings.manage / areas.manage
--       Officers (admin/founder/president/general_secretary) get all;
--       team_leader gets teams+attendance. The moderator set is
--       intentionally unchanged (founder decision, permission-drift).
--    8. SECURITY DEFINER RPCs for every module (tables are RPC-only:
--       RLS on, no direct grants). Public surfaces are limited to
--       get_public_meetings() and get_meeting_by_checkin_token().
-- =============================================================

-- ---------------------------------------------------------------
-- 1) org_areas — district / upazila / union / branch registry
-- ---------------------------------------------------------------
create table if not exists public.org_areas (
  id         uuid primary key default gen_random_uuid(),
  level      text not null check (level in ('district','upazila','union','branch')),
  name_bn    text not null,
  name_en    text,
  parent_id  uuid references public.org_areas(id) on delete set null,
  is_branch  boolean not null default false,
  is_active  boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists org_areas_parent_idx on public.org_areas(parent_id, level);
create index if not exists org_areas_name_idx on public.org_areas(name_bn);

insert into public.org_areas(level, name_bn, name_en, sort_order)
select 'district', v.bn, v.en, v.so
from (values
  ('সুনামগঞ্জ','Sunamganj',1),
  ('সিলেট','Sylhet',2),
  ('হবিগঞ্জ','Habiganj',3),
  ('মৌলভীবাজার','Moulvibazar',4)
) as v(bn,en,so)
where not exists (
  select 1 from public.org_areas a where a.level='district' and a.name_bn=v.bn
);

insert into public.org_areas(level, name_bn, name_en, parent_id, sort_order)
select 'upazila', v.bn, v.en, d.id, v.so
from (values
  ('সুনামগঞ্জ','সুনামগঞ্জ সদর','Sunamganj Sadar',1),
  ('সুনামগঞ্জ','ছাতক','Chhatak',2),
  ('সুনামগঞ্জ','জগন্নাথপুর','Jagannathpur',3),
  ('সুনামগঞ্জ','দোয়ারাবাজার','Dowarabazar',4),
  ('সুনামগঞ্জ','বিশ্বম্ভরপুর','Bishwambarpur',5),
  ('সুনামগঞ্জ','তাহিরপুর','Tahirpur',6),
  ('সুনামগঞ্জ','জামালগঞ্জ','Jamalganj',7),
  ('সুনামগঞ্জ','দিরাই','Derai',8),
  ('সুনামগঞ্জ','সুল্লা','Shalla',9),
  ('সুনামগঞ্জ','ধর্মপাশা','Dharmapasha',10),
  ('সুনামগঞ্জ','দক্ষিণ সুনামগঞ্জ','South Sunamganj',11),
  ('সিলেট','সিলেট সদর','Sylhet Sadar',1),
  ('সিলেট','বালাগঞ্জ','Balaganj',2),
  ('সিলেট','বিয়ানিবাজার','Beanibazar',3),
  ('সিলেট','বোয়ালখালী','Boalkhali',4),
  ('সিলেট','কোম্পানীগঞ্জ','Companyganj',5),
  ('সিলেট','ফেঞ্চুগঞ্জ','Fenchuganj',6),
  ('সিলেট','গোলাপগঞ্জ','Golapganj',7),
  ('সিলেট','গোয়াইনঘাট','Gowainghat',8),
  ('সিলেট','জৈন্তাপুর','Jaintiapur',9),
  ('সিলেট','কানাইঘাট','Kanaighat',10),
  ('সিলেট','ওসমানীনগর','Osmaninagar',11),
  ('সিলেট','দক্ষিণ সুরমা','Dakshin Surma',12),
  ('সিলেট','জকিগঞ্জ','Zakiganj',13),
  ('হবিগঞ্জ','হবিগঞ্জ সদর','Habiganj Sadar',1),
  ('হবিগঞ্জ','আজমিরীগঞ্জ','Ajmeriganj',2),
  ('হবিগঞ্জ','বাহুবল','Bahubal',3),
  ('হবিগঞ্জ','চুনারুঘাট','Chunarughat',4),
  ('হবিগঞ্জ','নবীগঞ্জ','Nabiganj',5),
  ('হবিগঞ্জ','বানিয়াচং','Baniyachong',6),
  ('হবিগঞ্জ','শায়েস্তাগঞ্জ','Shayestaganj',7),
  ('হবিগঞ্জ','মাধবপুর','Madhabpur',8),
  ('হবিগঞ্জ','লাখাই','Lakhai',9),
  ('মৌলভীবাজার','মৌলভীবাজার সদর','Moulvibazar Sadar',1),
  ('মৌলভীবাজার','বড়লেখা','Barlekha',2),
  ('মৌলভীবাজার','কমলগঞ্জ','Kamalganj',3),
  ('মৌলভীবাজার','কুলাউড়া','Kulaura',4),
  ('মৌলভীবাজার','রাজনগর','Rajnagar',5),
  ('মৌলভীবাজার','শ্রীমঙ্গল','Sreemangal',6),
  ('মৌলভীবাজার','জুড়ী','Juri',7)
) as v(district_bn,bn,en,so)
join public.org_areas d on d.level='district' and d.name_bn=v.district_bn
where not exists (
  select 1 from public.org_areas a where a.parent_id=d.id and a.name_bn=v.bn
);

-- ---------------------------------------------------------------
-- 2) volunteers — richer profile + lifecycle
--    status values: pending | active | suspended | inactive
--    ('active' stays the approved value the public view expects)
-- ---------------------------------------------------------------
alter table public.volunteers
  add column if not exists profile_id      uuid references public.profiles(id) on delete set null,
  add column if not exists photo_url       text,
  add column if not exists blood_group     text,
  add column if not exists district        text,
  add column if not exists skills          text,
  add column if not exists availability    text,
  add column if not exists responsibilities text,
  add column if not exists area_id         uuid references public.org_areas(id) on delete set null,
  add column if not exists updated_at      timestamptz not null default now();

alter table public.volunteers alter column status set default 'pending';

-- The pre-existing check only allowed ('active','inactive'); the new
-- lifecycle needs 'pending' (new application) and 'suspended'.
alter table public.volunteers drop constraint if exists volunteers_status_check;
alter table public.volunteers add constraint volunteers_status_check
  check (status in ('pending','active','suspended','inactive'));

-- Public directory lists approved volunteers only (the view previously
-- showed every non-deleted row, including inactive ones).
create or replace view public.public_volunteers as
  select id, full_name, upazila, role, status, created_at
  from public.volunteers
  where deleted_at is null and status = 'active';

-- Public applications: column-level INSERT grants for the new form
-- fields (status is NOT grantable — the column default 'pending' and
-- the policy below decide it, so nobody can self-approve).
grant insert (blood_group, district, skills, availability)
  on public.volunteers to anon, authenticated;

-- The old policy forced status='active' (self-approval). Applications
-- are now 'pending' until an officer approves them.
drop policy if exists "Anyone apply volunteer" on public.volunteers;
create policy "Anyone apply volunteer" on public.volunteers
  for insert to anon, authenticated
  with check (deleted_at is null and status = 'pending');

-- Direct table access (PostgREST) follows the same permission as the
-- RPCs: officers with volunteers.manage — not every staff role. This
-- protects volunteer phone/email (spec: restricted contact access).
drop policy if exists "Staff volunteers read" on public.volunteers;
create policy "Officers read volunteers" on public.volunteers
  for select to authenticated using (public.has_permission('volunteers.manage', null));

drop policy if exists "Staff manage volunteers" on public.volunteers;
create policy "Officers manage volunteers" on public.volunteers
  for update to authenticated
  using (public.has_permission('volunteers.manage', null))
  with check (public.has_permission('volunteers.manage', null));

drop policy if exists "Staff volunteers delete" on public.volunteers;
create policy "Officers delete volunteers" on public.volunteers
  for delete to authenticated using (public.has_permission('volunteers.manage', null));

-- ---------------------------------------------------------------
-- 3) Teams
-- ---------------------------------------------------------------
create table if not exists public.org_teams (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  name_en     text,
  description text,
  leader_id   uuid references public.profiles(id) on delete set null,
  area_id     uuid references public.org_areas(id) on delete set null,
  district    text,
  upazila     text,
  status      text not null default 'active' check (status in ('active','archived')),
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);

create table if not exists public.org_team_members (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid not null references public.org_teams(id) on delete cascade,
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  member_name text,
  joined_at   date not null default current_date,
  created_at  timestamptz not null default now(),
  unique (team_id, profile_id)
);
create index if not exists org_team_members_profile_idx on public.org_team_members(profile_id);

create table if not exists public.org_team_assignments (
  id           uuid primary key default gen_random_uuid(),
  team_id      uuid not null references public.org_teams(id) on delete cascade,
  campaign_id  uuid references public.campaigns(id) on delete set null,
  title        text not null,
  details      text,
  status       text not null default 'assigned' check (status in ('assigned','completed','cancelled')),
  due_date     date,
  completed_at timestamptz,
  completed_by uuid references public.profiles(id) on delete set null,
  created_by   uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists org_team_assignments_team_idx on public.org_team_assignments(team_id, status);

-- Volunteer assignment to a campaign/event (individuals, not teams)
create table if not exists public.org_event_volunteers (
  id          uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  volunteer_id uuid not null references public.volunteers(id) on delete cascade,
  task        text,
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  unique (campaign_id, volunteer_id)
);

-- ---------------------------------------------------------------
-- 4) Meetings
-- ---------------------------------------------------------------
create table if not exists public.org_meetings (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  starts_at     timestamptz not null,
  location      text,
  notice        text,
  agenda        text,
  minutes       text,
  decisions     text,
  documents     jsonb not null default '[]'::jsonb,
  is_published  boolean not null default false,
  checkin_token text not null default gen_random_uuid()::text,
  created_by    uuid references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz
);
create index if not exists org_meetings_starts_idx on public.org_meetings(starts_at) where deleted_at is null;

-- ---------------------------------------------------------------
-- 5) Attendance — only ever written by a person (admin entry or
--    QR self check-in). No cron, no auto-absent.
-- ---------------------------------------------------------------
create table if not exists public.attendance_records (
  id             uuid primary key default gen_random_uuid(),
  profile_id     uuid not null references public.profiles(id) on delete cascade,
  activity_kind  text not null check (activity_kind in
                   ('monthly_meeting','meeting','campaign','volunteer_event','training','special_program')),
  activity_id    uuid,
  activity_title text,
  activity_date  date not null,
  status         text not null check (status in ('present','absent','excused')),
  checkin_method text not null default 'admin' check (checkin_method in ('admin','qr')),
  recorded_by    uuid references public.profiles(id) on delete set null,
  note           text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists attendance_profile_date_idx on public.attendance_records(profile_id, activity_date desc);
create index if not exists attendance_activity_idx on public.attendance_records(activity_kind, activity_id);

-- ---------------------------------------------------------------
-- 6) Lock the new tables down: RLS on, RPC-only access
-- ---------------------------------------------------------------
alter table public.org_areas            enable row level security;
alter table public.org_teams            enable row level security;
alter table public.org_team_members     enable row level security;
alter table public.org_team_assignments enable row level security;
alter table public.org_event_volunteers enable row level security;
alter table public.org_meetings         enable row level security;
alter table public.attendance_records   enable row level security;

revoke all on public.org_areas, public.org_teams, public.org_team_members,
  public.org_team_assignments, public.org_event_volunteers,
  public.org_meetings, public.attendance_records
  from anon, authenticated;

-- ---------------------------------------------------------------
-- 7) Permissions — catalog + role grants
--    (permission-drift.test.ts parses these exact statements)
-- ---------------------------------------------------------------
insert into public.permission_catalog(permission_key, description) values
  ('volunteers.manage', 'স্বেচ্ছাসেবক অনুমোদন, স্থগিত ও প্রোফাইল ব্যবস্থাপনা'),
  ('teams.manage',      'দল তৈরি, নেতা ও সদস্য নিয়োগ, দলীয় কাজ বরাদ্দ'),
  ('attendance.manage', 'উপস্থিতি রেকর্ড ও রিপোর্ট'),
  ('meetings.manage',   'সভা আয়োজন, নোটিশ, এজেন্ডা, মিনিট ও সিদ্ধান্ত'),
  ('areas.manage',      'এলাকা ও শাখা ব্যবস্থাপনা')
on conflict (permission_key) do nothing;

insert into public.role_permissions(role, permission_key) values
  ('admin','volunteers.manage'),('founder','volunteers.manage'),
  ('president','volunteers.manage'),('general_secretary','volunteers.manage'),
  ('admin','meetings.manage'),('founder','meetings.manage'),
  ('president','meetings.manage'),('general_secretary','meetings.manage'),
  ('admin','areas.manage'),('founder','areas.manage'),
  ('president','areas.manage'),('general_secretary','areas.manage')
on conflict do nothing;

insert into public.role_permissions(role, permission_key) values
  ('admin','teams.manage'),('founder','teams.manage'),
  ('president','teams.manage'),('general_secretary','teams.manage'),
  ('team_leader','teams.manage'),
  ('admin','attendance.manage'),('founder','attendance.manage'),
  ('president','attendance.manage'),('general_secretary','attendance.manage'),
  ('team_leader','attendance.manage')
on conflict do nothing;

-- ---------------------------------------------------------------
-- 8) Areas & branches RPCs
-- ---------------------------------------------------------------
create or replace function public.get_org_areas()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then
    raise exception 'লগইন আবশ্যক' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(to_jsonb(a) order by
      case a.level when 'district' then 1 when 'upazila' then 2 when 'union' then 3 else 4 end,
      a.sort_order, a.name_bn)
    from public.org_areas a
  ), '[]'::jsonb);
end $$;

create or replace function public.save_org_area(
  p_id uuid, p_level text, p_name_bn text, p_name_en text,
  p_parent_id uuid, p_is_branch boolean
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid;
begin
  if not public.has_permission('areas.manage', null) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  if p_level not in ('district','upazila','union','branch') then
    raise exception 'অবস্থানের ধরন সঠিক নয়' using errcode = '22023';
  end if;
  if coalesce(trim(p_name_bn),'') = '' then
    raise exception 'নাম আবশ্যক' using errcode = '22023';
  end if;
  if p_level = 'district' then p_parent_id := null; end if;
  if p_id is null then
    insert into public.org_areas(level, name_bn, name_en, parent_id, is_branch)
    values (p_level, trim(p_name_bn), nullif(trim(p_name_en),''), p_parent_id, coalesce(p_is_branch,false))
    returning id into v_id;
  else
    update public.org_areas a
    set level = p_level, name_bn = trim(p_name_bn), name_en = nullif(trim(p_name_en),''),
        parent_id = p_parent_id, is_branch = coalesce(p_is_branch,false)
    where a.id = p_id
    returning a.id into v_id;
    if v_id is null then raise exception 'এলাকা পাওয়া যায়নি' using errcode = '22023'; end if;
  end if;
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

create or replace function public.archive_org_area(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_permission('areas.manage', null) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  update public.org_areas a set is_active = false where a.id = p_id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.get_area_stats()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not (public.is_staff() or public.has_permission('areas.manage', null)) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  return coalesce((
    with base as (
      select a.id, a.level, a.name_bn, a.name_en, a.parent_id, a.is_branch, a.is_active,
        case a.level when 'district' then 1 when 'upazila' then 2 when 'union' then 3 else 4 end as level_rank,
        a.sort_order
      from public.org_areas a
    )
    select jsonb_agg(to_jsonb(b) || jsonb_build_object(
      'donors', (select count(*) from public.donors d
        where d.deleted_at is null and (
          (b.level='district' and (d.district=b.name_bn or d.district=b.name_en)) or
          (b.level='upazila'  and (d.upazila=b.name_bn or d.upazila=b.name_en)))),
      'volunteers', (select count(*) from public.volunteers v
        where v.deleted_at is null and (v.area_id=b.id or
          (b.level='district' and (v.district=b.name_bn or v.district=b.name_en)) or
          (b.level='upazila'  and (v.upazila=b.name_bn or v.upazila=b.name_en)))),
      'requests', (select count(*) from public.blood_requests r
        where r.deleted_at is null and (
          (b.level='district' and (r.district=b.name_bn or r.district=b.name_en)) or
          (b.level='upazila'  and (r.upazila=b.name_bn or r.upazila=b.name_en)))),
      'donations', (select count(*) from public.donations dn
        join public.donors d2 on d2.id = dn.donor_id
        where d2.deleted_at is null and (
          (b.level='district' and (d2.district=b.name_bn or d2.district=b.name_en)) or
          (b.level='upazila'  and (d2.upazila=b.name_bn or d2.upazila=b.name_en)))),
      'campaigns', (select count(*) from public.campaigns c
        where c.deleted_at is null and (
          (b.level='district' and (c.district=b.name_bn or c.district=b.name_en)) or
          (b.level='upazila'  and (c.upazila=b.name_bn or c.upazila=b.name_en)))),
      'teams', (select count(*) from public.org_teams t
        where t.deleted_at is null and t.area_id=b.id)
    ) order by b.level_rank, b.sort_order, b.name_bn)
    from base b
  ), '[]'::jsonb);
end $$;

-- ---------------------------------------------------------------
-- 9) Volunteers RPCs
-- ---------------------------------------------------------------
create or replace function public.set_volunteer_status(p_volunteer_id uuid, p_status text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_profile uuid;
  v_name text;
begin
  if not public.has_permission('volunteers.manage', null) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  if p_status not in ('pending','active','suspended','inactive') then
    raise exception 'অবস্থা সঠিক নয়' using errcode = '22023';
  end if;
  update public.volunteers v
  set status = p_status, updated_at = now()
  where v.id = p_volunteer_id and v.deleted_at is null
  returning v.profile_id, v.full_name into v_profile, v_name;
  if not found then raise exception 'স্বেচ্ছাসেবক পাওয়া যায়নি' using errcode = '22023'; end if;
  if v_profile is not null and v_profile <> v_uid then
    perform public.scbs_notify_user(
      v_profile, 'volunteer_status',
      'আপনার স্বেচ্ছাসেবক অবস্থা পরিবর্তন হয়েছে',
      'আপনার স্বেচ্ছাসেবক আবেদনের বর্তমান অবস্থা: ' || p_status,
      '/volunteer', v_uid,
      jsonb_build_object('volunteer_id', p_volunteer_id, 'status', p_status));
  end if;
  return jsonb_build_object('ok', true, 'id', p_volunteer_id, 'status', p_status);
end $$;

create or replace function public.update_volunteer_profile(
  p_volunteer_id uuid, p_profile_id uuid, p_photo_url text, p_blood_group text,
  p_district text, p_upazila text, p_role text, p_skills text,
  p_availability text, p_responsibilities text, p_area_id uuid
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_permission('volunteers.manage', null) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  update public.volunteers v set
    profile_id = p_profile_id,
    photo_url = nullif(trim(coalesce(p_photo_url,'')), ''),
    blood_group = nullif(trim(coalesce(p_blood_group,'')), ''),
    district = nullif(trim(coalesce(p_district,'')), ''),
    upazila = nullif(trim(coalesce(p_upazila,'')), ''),
    role = nullif(trim(coalesce(p_role,'')), ''),
    skills = nullif(trim(coalesce(p_skills,'')), ''),
    availability = nullif(trim(coalesce(p_availability,'')), ''),
    responsibilities = nullif(trim(coalesce(p_responsibilities,'')), ''),
    area_id = p_area_id,
    updated_at = now()
  where v.id = p_volunteer_id and v.deleted_at is null;
  if not found then raise exception 'স্বেচ্ছাসেবক পাওয়া যায়নি' using errcode = '22023'; end if;
  return jsonb_build_object('ok', true, 'id', p_volunteer_id);
end $$;

create or replace function public.get_volunteer_activity(p_volunteer_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_result jsonb;
begin
  if not (public.is_staff() or public.has_permission('volunteers.manage', null)) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'attendance_present', (select count(*) from public.attendance_records ar
      where ar.profile_id = v.profile_id and ar.status = 'present'),
    'attendance_total', (select count(*) from public.attendance_records ar
      where ar.profile_id = v.profile_id),
    'event_assignments', (select count(*) from public.org_event_volunteers ev
      where ev.volunteer_id = v.id),
    'teams', (select coalesce(jsonb_agg(t.name), '[]'::jsonb)
      from public.org_team_members tm
      join public.org_teams t on t.id = tm.team_id and t.deleted_at is null
      where tm.profile_id = v.profile_id)
  ) into v_result
  from public.volunteers v
  where v.id = p_volunteer_id and v.deleted_at is null;
  if v_result is null then raise exception 'স্বেচ্ছাসেবক পাওয়া যায়নি' using errcode = '22023'; end if;
  return v_result;
end $$;

-- Member picker shared by teams / attendance / meetings / volunteer linking
create or replace function public.get_org_member_options()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then
    raise exception 'লগইন আবশ্যক' using errcode = '42501';
  end if;
  if not (
    public.has_permission('teams.manage', null) or
    public.has_permission('attendance.manage', null) or
    public.has_permission('meetings.manage', null) or
    public.is_staff()
  ) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id, 'full_name', coalesce(p.full_name,''), 'role', p.role
    ) order by p.full_name)
    from (
      select pr.id, pr.full_name, pr.role
      from public.profiles pr
      where pr.is_active
      order by pr.full_name
      limit 1000
    ) p
  ), '[]'::jsonb);
end $$;

-- ---------------------------------------------------------------
-- 10) Organization dashboard stats (real counts only)
-- ---------------------------------------------------------------
create or replace function public.get_org_dashboard_stats()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_month_start date := date_trunc('month', current_date)::date;
begin
  if not public.is_staff() then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'total_members', (select count(*) from public.profiles p where p.is_active),
    'verified_donors', (select count(*) from public.donors d
      where d.is_verified and d.deleted_at is null),
    'active_volunteers', (select count(*) from public.volunteers v
      where v.status = 'active' and v.deleted_at is null),
    'pending_volunteers', (select count(*) from public.volunteers v
      where v.status = 'pending' and v.deleted_at is null),
    'total_donations', (select count(*) from public.donations dn),
    'active_requests', (select count(*) from public.blood_requests r
      where r.deleted_at is null and r.status in ('approved','responding')),
    'completed_requests', (select count(*) from public.blood_requests r
      where r.deleted_at is null and r.status in ('completed','fulfilled')),
    'upcoming_campaigns', (select count(*) from public.campaigns c
      where c.deleted_at is null and c.starts_at >= now()),
    'upcoming_meetings', (select count(*) from public.org_meetings m
      where m.deleted_at is null and m.is_published and m.starts_at >= now()),
    'active_teams', (select count(*) from public.org_teams t
      where t.deleted_at is null and t.status = 'active'),
    'team_tasks_completed_30d', (select count(*) from public.org_team_assignments a
      where a.status = 'completed' and a.completed_at >= now() - interval '30 days'),
    'finance_month_income', (select coalesce(sum(f.amount),0) from public.finance_transactions f
      where f.deleted_at is null and f.voided_at is null and f.txn_type = 'income'
        and f.txn_date >= v_month_start),
    'finance_month_expense', (select coalesce(sum(f.amount),0) from public.finance_transactions f
      where f.deleted_at is null and f.voided_at is null and f.txn_type = 'expense'
        and f.txn_date >= v_month_start)
  );
end $$;

-- ---------------------------------------------------------------
-- 11) Teams RPCs
-- ---------------------------------------------------------------
create or replace function public.get_org_teams()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_permission('teams.manage', null) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', t.id, 'name', t.name, 'name_en', t.name_en, 'description', t.description,
      'leader_id', t.leader_id,
      'leader_name', (select p.full_name from public.profiles p where p.id = t.leader_id),
      'area_id', t.area_id,
      'area_name', (select a.name_bn from public.org_areas a where a.id = t.area_id),
      'district', t.district, 'upazila', t.upazila, 'status', t.status,
      'member_count', (select count(*) from public.org_team_members tm where tm.team_id = t.id),
      'assigned_count', (select count(*) from public.org_team_assignments ta
        where ta.team_id = t.id and ta.status = 'assigned'),
      'completed_count', (select count(*) from public.org_team_assignments ta
        where ta.team_id = t.id and ta.status = 'completed'),
      'created_at', t.created_at
    ) order by t.created_at desc)
    from public.org_teams t
    where t.deleted_at is null
  ), '[]'::jsonb);
end $$;

create or replace function public.save_org_team(
  p_id uuid, p_name text, p_name_en text, p_description text,
  p_leader_id uuid, p_area_id uuid, p_district text, p_upazila text, p_status text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if not public.has_permission('teams.manage', null) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  if coalesce(trim(p_name),'') = '' then
    raise exception 'দলের নাম আবশ্যক' using errcode = '22023';
  end if;
  if p_status is not null and p_status not in ('active','archived') then
    raise exception 'অবস্থা সঠিক নয়' using errcode = '22023';
  end if;
  if p_id is null then
    insert into public.org_teams(name, name_en, description, leader_id, area_id, district, upazila, status, created_by)
    values (trim(p_name), nullif(trim(p_name_en),''), nullif(trim(p_description),''),
      p_leader_id, p_area_id, nullif(trim(p_district),''), nullif(trim(p_upazila),''),
      coalesce(p_status,'active'), v_uid)
    returning id into v_id;
  else
    update public.org_teams t set
      name = trim(p_name), name_en = nullif(trim(p_name_en),''),
      description = nullif(trim(p_description),''),
      leader_id = p_leader_id, area_id = p_area_id,
      district = nullif(trim(p_district),''), upazila = nullif(trim(p_upazila),''),
      status = coalesce(p_status, t.status), updated_at = now()
    where t.id = p_id and t.deleted_at is null
    returning t.id into v_id;
    if v_id is null then raise exception 'দল পাওয়া যায়নি' using errcode = '22023'; end if;
  end if;
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

create or replace function public.archive_org_team(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_permission('teams.manage', null) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  update public.org_teams t
  set status = 'archived', deleted_at = now(), updated_at = now()
  where t.id = p_id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.get_team_members(p_team_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_uid uuid := auth.uid();
begin
  if not (
    public.has_permission('teams.manage', null) or
    exists (select 1 from public.org_teams t where t.id = p_team_id and t.leader_id = v_uid)
  ) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', tm.id, 'profile_id', tm.profile_id,
      'full_name', coalesce(p.full_name, tm.member_name, ''),
      'role', p.role, 'joined_at', tm.joined_at,
      'present_90d', (select count(*) from public.attendance_records ar
        where ar.profile_id = tm.profile_id and ar.status = 'present'
          and ar.activity_date >= current_date - 90)
    ) order by coalesce(p.full_name, tm.member_name, ''))
    from public.org_team_members tm
    left join public.profiles p on p.id = tm.profile_id
    where tm.team_id = p_team_id
  ), '[]'::jsonb);
end $$;

create or replace function public.set_team_member(p_team_id uuid, p_profile_id uuid, p_add boolean)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
begin
  if not (
    public.has_permission('teams.manage', null) or
    exists (select 1 from public.org_teams t where t.id = p_team_id and t.leader_id = v_uid)
  ) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  if p_add then
    select p.full_name into v_name from public.profiles p where p.id = p_profile_id;
    if not found then raise exception 'সদস্য পাওয়া যায়নি' using errcode = '22023'; end if;
    insert into public.org_team_members(team_id, profile_id, member_name)
    values (p_team_id, p_profile_id, v_name)
    on conflict (team_id, profile_id) do nothing;
  else
    delete from public.org_team_members tm
    where tm.team_id = p_team_id and tm.profile_id = p_profile_id;
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.get_team_dashboard(p_team_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_result jsonb;
begin
  if not (
    public.has_permission('teams.manage', null) or
    exists (select 1 from public.org_teams t where t.id = p_team_id and t.leader_id = v_uid)
  ) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'team_id', t.id, 'name', t.name, 'status', t.status,
    'members', (select count(*) from public.org_team_members tm where tm.team_id = t.id),
    'active_members', (
      select count(distinct tm.profile_id)
      from public.org_team_members tm
      join public.attendance_records ar
        on ar.profile_id = tm.profile_id and ar.status = 'present'
       and ar.activity_date >= current_date - 90
      where tm.team_id = t.id),
    'assigned_open', (select count(*) from public.org_team_assignments a
      where a.team_id = t.id and a.status = 'assigned'),
    'completed', (select count(*) from public.org_team_assignments a
      where a.team_id = t.id and a.status = 'completed'),
    'recent_assignments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'title', a.title, 'completed_at', a.completed_at,
        'campaign_title', (select c.title from public.campaigns c where c.id = a.campaign_id)
      ) order by a.completed_at desc)
      from (
        select * from public.org_team_assignments a2
        where a2.team_id = t.id and a2.status = 'completed'
        order by a2.completed_at desc limit 5
      ) a
    ), '[]'::jsonb),
    'recent_attendance', coalesce((
      select jsonb_agg(jsonb_build_object(
        'member', coalesce(p.full_name, ''), 'activity_title', ar.activity_title,
        'activity_date', ar.activity_date
      ) order by ar.activity_date desc)
      from (
        select ar2.* from public.attendance_records ar2
        join public.org_team_members tm2 on tm2.profile_id = ar2.profile_id
        where tm2.team_id = t.id and ar2.status = 'present'
          and ar2.activity_date >= current_date - 30
        order by ar2.activity_date desc limit 5
      ) ar
      left join public.profiles p on p.id = ar.profile_id
    ), '[]'::jsonb)
  ) into v_result
  from public.org_teams t
  where t.id = p_team_id and t.deleted_at is null;
  if v_result is null then raise exception 'দল পাওয়া যায়নি' using errcode = '22023'; end if;
  return v_result;
end $$;

create or replace function public.get_team_assignments(p_team_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_uid uuid := auth.uid();
begin
  if not (
    public.has_permission('teams.manage', null) or
    exists (select 1 from public.org_teams t where t.id = p_team_id and t.leader_id = v_uid)
  ) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', a.id, 'team_id', a.team_id, 'campaign_id', a.campaign_id,
      'campaign_title', (select c.title from public.campaigns c where c.id = a.campaign_id),
      'title', a.title, 'details', a.details, 'status', a.status,
      'due_date', a.due_date, 'completed_at', a.completed_at, 'created_at', a.created_at
    ) order by a.created_at desc)
    from public.org_team_assignments a
    where a.team_id = p_team_id
  ), '[]'::jsonb);
end $$;

create or replace function public.save_team_assignment(
  p_id uuid, p_team_id uuid, p_campaign_id uuid,
  p_title text, p_details text, p_due_date date
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if not (
    public.has_permission('teams.manage', null) or
    exists (select 1 from public.org_teams t where t.id = p_team_id and t.leader_id = v_uid)
  ) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  if coalesce(trim(p_title),'') = '' then
    raise exception 'কাজের শিরোনাম আবশ্যক' using errcode = '22023';
  end if;
  if p_id is null then
    insert into public.org_team_assignments(team_id, campaign_id, title, details, due_date, created_by)
    values (p_team_id, p_campaign_id, trim(p_title), nullif(trim(p_details),''), p_due_date, v_uid)
    returning id into v_id;
  else
    update public.org_team_assignments a set
      campaign_id = p_campaign_id, title = trim(p_title),
      details = nullif(trim(p_details),''), due_date = p_due_date,
      updated_at = now()
    where a.id = p_id and a.team_id = p_team_id
    returning a.id into v_id;
    if v_id is null then raise exception 'কাজ পাওয়া যায়নি' using errcode = '22023'; end if;
  end if;
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

create or replace function public.set_team_assignment_status(p_assignment_id uuid, p_status text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_team uuid;
begin
  if p_status not in ('assigned','completed','cancelled') then
    raise exception 'অবস্থা সঠিক নয়' using errcode = '22023';
  end if;
  select a.team_id into v_team from public.org_team_assignments a where a.id = p_assignment_id;
  if not found then raise exception 'কাজ পাওয়া যায়নি' using errcode = '22023'; end if;
  if not (
    public.has_permission('teams.manage', null) or
    exists (select 1 from public.org_teams t where t.id = v_team and t.leader_id = v_uid)
  ) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  update public.org_team_assignments a set
    status = p_status,
    completed_at = case when p_status = 'completed' then now() else null end,
    completed_by = case when p_status = 'completed' then v_uid else null end,
    updated_at = now()
  where a.id = p_assignment_id;
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------
-- 12) Campaign volunteer assignment
-- ---------------------------------------------------------------
create or replace function public.get_campaign_volunteers(p_campaign_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not (
    public.has_permission('campaigns.manage', null) or
    public.has_permission('teams.manage', null)
  ) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', ev.id, 'campaign_id', ev.campaign_id, 'volunteer_id', ev.volunteer_id,
      'campaign_title', (select c.title from public.campaigns c where c.id = ev.campaign_id),
      'full_name', v.full_name, 'phone', v.phone, 'status', v.status, 'task', ev.task
    ) order by v.full_name)
    from public.org_event_volunteers ev
    join public.volunteers v on v.id = ev.volunteer_id
    where ev.campaign_id = p_campaign_id and v.deleted_at is null
  ), '[]'::jsonb);
end $$;

create or replace function public.assign_volunteer_to_campaign(
  p_campaign_id uuid, p_volunteer_id uuid, p_task text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_uid uuid := auth.uid();
begin
  if not (
    public.has_permission('campaigns.manage', null) or
    public.has_permission('teams.manage', null)
  ) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  insert into public.org_event_volunteers(campaign_id, volunteer_id, task, created_by)
  values (p_campaign_id, p_volunteer_id, nullif(trim(p_task),''), v_uid)
  on conflict (campaign_id, volunteer_id)
  do update set task = excluded.task;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.remove_campaign_volunteer(p_assignment_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not (
    public.has_permission('campaigns.manage', null) or
    public.has_permission('teams.manage', null)
  ) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  delete from public.org_event_volunteers ev where ev.id = p_assignment_id;
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------
-- 13) Meetings RPCs
-- ---------------------------------------------------------------
create or replace function public.get_public_meetings()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', m.id, 'title', m.title, 'starts_at', m.starts_at,
      'location', m.location, 'notice', m.notice, 'agenda', m.agenda
    ) order by m.starts_at)
    from public.org_meetings m
    where m.deleted_at is null and m.is_published
      and m.starts_at >= now() - interval '30 days'
      and m.starts_at <= now() + interval '120 days'
  ), '[]'::jsonb);
end $$;

create or replace function public.get_my_meetings()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then
    raise exception 'লগইন আবশ্যক' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', m.id, 'title', m.title, 'starts_at', m.starts_at,
      'location', m.location, 'notice', m.notice, 'agenda', m.agenda
    ) order by m.starts_at)
    from public.org_meetings m
    where m.deleted_at is null and m.is_published
      and m.starts_at >= now() - interval '90 days'
      and m.starts_at <= now() + interval '120 days'
  ), '[]'::jsonb);
end $$;

create or replace function public.get_admin_meetings()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_permission('meetings.manage', null) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', m.id, 'title', m.title, 'starts_at', m.starts_at,
      'location', m.location, 'notice', m.notice, 'agenda', m.agenda,
      'minutes', m.minutes, 'decisions', m.decisions, 'documents', m.documents,
      'is_published', m.is_published, 'checkin_token', m.checkin_token,
      'attendance_present', (select count(*) from public.attendance_records ar
        where ar.activity_kind = 'meeting' and ar.activity_id = m.id and ar.status = 'present'),
      'created_at', m.created_at
    ) order by m.starts_at desc)
    from public.org_meetings m
    where m.deleted_at is null
  ), '[]'::jsonb);
end $$;

create or replace function public.save_org_meeting(
  p_id uuid, p_title text, p_starts_at timestamptz, p_location text,
  p_notice text, p_agenda text, p_minutes text, p_decisions text,
  p_documents jsonb, p_is_published boolean
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_token text;
  v_notified integer := 0;
  v_row record;
begin
  if not public.has_permission('meetings.manage', null) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  if coalesce(trim(p_title),'') = '' or p_starts_at is null then
    raise exception 'সভার শিরোনাম ও সময় আবশ্যক' using errcode = '22023';
  end if;
  if p_documents is not null and jsonb_typeof(p_documents) <> 'array' then
    raise exception 'নথি তালিকা সঠিক নয়' using errcode = '22023';
  end if;
  if p_id is null then
    insert into public.org_meetings(title, starts_at, location, notice, agenda, minutes, decisions, documents, is_published, created_by)
    values (trim(p_title), p_starts_at, nullif(trim(p_location),''), nullif(trim(p_notice),''),
      nullif(trim(p_agenda),''), nullif(trim(p_minutes),''), nullif(trim(p_decisions),''),
      coalesce(p_documents, '[]'::jsonb), coalesce(p_is_published, false), v_uid)
    returning id, checkin_token into v_id, v_token;
    if coalesce(p_is_published, false) then
      for v_row in
        select p.id as pid from public.profiles p
        where p.is_active and p.role <> 'partner_org' and p.id <> v_uid
      loop
        perform public.scbs_notify_user(
          v_row.pid, 'meeting_scheduled', trim(p_title),
          'সংগঠনের সভার নোটিশ প্রকাশ হয়েছে। সময়সূচি দেখুন।',
          '/meetings', v_uid,
          jsonb_build_object('meeting_id', v_id));
        v_notified := v_notified + 1;
      end loop;
    end if;
  else
    update public.org_meetings m set
      title = trim(p_title), starts_at = p_starts_at,
      location = nullif(trim(p_location),''), notice = nullif(trim(p_notice),''),
      agenda = nullif(trim(p_agenda),''), minutes = nullif(trim(p_minutes),''),
      decisions = nullif(trim(p_decisions),''),
      documents = coalesce(p_documents, '[]'::jsonb),
      is_published = coalesce(p_is_published, m.is_published),
      updated_at = now()
    where m.id = p_id and m.deleted_at is null
    returning m.checkin_token into v_token;
    v_id := p_id;
    if v_token is null then raise exception 'সভা পাওয়া যায়নি' using errcode = '22023'; end if;
  end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'checkin_token', v_token, 'notified', v_notified);
end $$;

create or replace function public.archive_org_meeting(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_permission('meetings.manage', null) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  update public.org_meetings m set deleted_at = now(), updated_at = now() where m.id = p_id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.get_meeting_attendance(p_meeting_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not (
    public.has_permission('meetings.manage', null) or
    public.has_permission('attendance.manage', null)
  ) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', ar.id, 'profile_id', ar.profile_id,
      'full_name', coalesce(p.full_name,''),
      'status', ar.status, 'checkin_method', ar.checkin_method,
      'note', ar.note, 'activity_date', ar.activity_date
    ) order by coalesce(p.full_name,''))
    from public.attendance_records ar
    left join public.profiles p on p.id = ar.profile_id
    where ar.activity_kind = 'meeting' and ar.activity_id = p_meeting_id
  ), '[]'::jsonb);
end $$;

-- ---------------------------------------------------------------
-- 14) Attendance RPCs
-- ---------------------------------------------------------------
create or replace function public.record_attendance(
  p_profile_id uuid, p_kind text, p_activity_id uuid, p_title text,
  p_date date, p_status text, p_note text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_zero uuid := '00000000-0000-0000-0000-000000000000'::uuid;
begin
  if not public.has_permission('attendance.manage', null) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  if p_kind not in ('monthly_meeting','meeting','campaign','volunteer_event','training','special_program') then
    raise exception 'কার্যক্রমের ধরন সঠিক নয়' using errcode = '22023';
  end if;
  if p_status not in ('present','absent','excused') then
    raise exception 'উপস্থিতির অবস্থা সঠিক নয়' using errcode = '22023';
  end if;
  if p_profile_id is null or p_date is null then
    raise exception 'সদস্য ও তারিখ আবশ্যক' using errcode = '22023';
  end if;
  delete from public.attendance_records ar
  where ar.profile_id = p_profile_id
    and ar.activity_kind = p_kind
    and ar.activity_date = p_date
    and coalesce(ar.activity_id, v_zero) = coalesce(p_activity_id, v_zero);
  insert into public.attendance_records(profile_id, activity_kind, activity_id, activity_title, activity_date, status, checkin_method, recorded_by, note)
  values (p_profile_id, p_kind, p_activity_id, nullif(trim(coalesce(p_title,'')),''), p_date, p_status, 'admin', v_uid, nullif(trim(coalesce(p_note,'')), ''))
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

create or replace function public.bulk_record_attendance(p_rows jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_row jsonb;
  v_count integer := 0;
begin
  if not public.has_permission('attendance.manage', null) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then
    raise exception 'সারি তালিকা সঠিক নয়' using errcode = '22023';
  end if;
  for v_row in select value from jsonb_array_elements(p_rows) value loop
    perform public.record_attendance(
      (v_row->>'profile_id')::uuid,
      v_row->>'kind',
      nullif(v_row->>'activity_id','')::uuid,
      v_row->>'activity_title',
      (v_row->>'activity_date')::date,
      v_row->>'status',
      v_row->>'note');
    v_count := v_count + 1;
  end loop;
  return jsonb_build_object('ok', true, 'count', v_count);
end $$;

create or replace function public.get_meeting_by_checkin_token(p_token text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_result jsonb;
begin
  select jsonb_build_object(
    'id', m.id, 'title', m.title, 'starts_at', m.starts_at, 'location', m.location
  ) into v_result
  from public.org_meetings m
  where m.checkin_token = p_token and m.is_published and m.deleted_at is null
    and m.starts_at between now() - interval '1 day' and now() + interval '1 day';
  return coalesce(v_result, 'null'::jsonb);
end $$;

create or replace function public.check_in_with_token(p_token text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_title text;
  v_starts timestamptz;
  v_date date;
  v_zero uuid := '00000000-0000-0000-0000-000000000000'::uuid;
begin
  if v_uid is null then
    raise exception 'লগইন আবশ্যক' using errcode = '42501';
  end if;
  select m.id, m.title, m.starts_at into v_id, v_title, v_starts
  from public.org_meetings m
  where m.checkin_token = p_token and m.is_published and m.deleted_at is null
    and m.starts_at between now() - interval '1 day' and now() + interval '1 day';
  if not found then
    raise exception 'চেক-ইন টোকেন সঠিক নয় বা সময় শেষ' using errcode = '22023';
  end if;
  v_date := (v_starts at time zone 'Asia/Dhaka')::date;
  delete from public.attendance_records ar
  where ar.profile_id = v_uid and ar.activity_kind = 'meeting'
    and ar.activity_date = v_date
    and coalesce(ar.activity_id, v_zero) = v_id;
  insert into public.attendance_records(profile_id, activity_kind, activity_id, activity_title, activity_date, status, checkin_method, recorded_by, note)
  values (v_uid, 'meeting', v_id, v_title, v_date, 'present', 'qr', v_uid, null);
  return jsonb_build_object('ok', true, 'meeting_title', v_title, 'starts_at', v_starts);
end $$;

create or replace function public.get_attendance_history(
  p_profile_id uuid, p_from date, p_to date
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not (public.has_permission('attendance.manage', null) or auth.uid() = p_profile_id) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', ar.id, 'activity_kind', ar.activity_kind, 'activity_id', ar.activity_id,
      'activity_title', ar.activity_title, 'activity_date', ar.activity_date,
      'status', ar.status, 'checkin_method', ar.checkin_method, 'note', ar.note
    ) order by ar.activity_date desc)
    from (
      select * from public.attendance_records ar2
      where ar2.profile_id = p_profile_id
        and (p_from is null or ar2.activity_date >= p_from)
        and (p_to is null or ar2.activity_date <= p_to)
      order by ar2.activity_date desc
      limit 300
    ) ar
  ), '[]'::jsonb);
end $$;

create or replace function public.get_monthly_attendance_report(p_year integer, p_month integer)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not (public.has_permission('attendance.manage', null) or public.is_staff()) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  if p_year is null or p_month is null or p_month not between 1 and 12 then
    raise exception 'বছর ও মাস সঠিক নয়' using errcode = '22023';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'profile_id', x.profile_id, 'full_name', x.full_name, 'kind', x.kind,
      'present', x.present, 'absent', x.absent, 'excused', x.excused
    ) order by x.full_name, x.kind)
    from (
      select ar.profile_id,
        coalesce(p.full_name,'') as full_name,
        ar.activity_kind as kind,
        count(*) filter (where ar.status = 'present')::int as present,
        count(*) filter (where ar.status = 'absent')::int as absent,
        count(*) filter (where ar.status = 'excused')::int as excused
      from public.attendance_records ar
      join public.profiles p on p.id = ar.profile_id
      where ar.activity_date >= make_date(p_year, p_month, 1)
        and ar.activity_date < (make_date(p_year, p_month, 1) + interval '1 month')::date
      group by ar.profile_id, p.full_name, ar.activity_kind
    ) x
  ), '[]'::jsonb);
end $$;

-- ---------------------------------------------------------------
-- 15) Execute grants (tables stay RPC-only)
-- ---------------------------------------------------------------
grant execute on function
  public.get_org_dashboard_stats(),
  public.get_org_areas(),
  public.save_org_area(uuid, text, text, text, uuid, boolean),
  public.archive_org_area(uuid),
  public.get_area_stats(),
  public.set_volunteer_status(uuid, text),
  public.update_volunteer_profile(uuid, uuid, text, text, text, text, text, text, text, text, uuid),
  public.get_volunteer_activity(uuid),
  public.get_org_member_options(),
  public.get_org_teams(),
  public.save_org_team(uuid, text, text, text, uuid, uuid, text, text, text),
  public.archive_org_team(uuid),
  public.get_team_members(uuid),
  public.set_team_member(uuid, uuid, boolean),
  public.get_team_dashboard(uuid),
  public.get_team_assignments(uuid),
  public.save_team_assignment(uuid, uuid, uuid, text, text, date),
  public.set_team_assignment_status(uuid, text),
  public.get_campaign_volunteers(uuid),
  public.assign_volunteer_to_campaign(uuid, uuid, text),
  public.remove_campaign_volunteer(uuid),
  public.get_my_meetings(),
  public.get_admin_meetings(),
  public.save_org_meeting(uuid, text, timestamptz, text, text, text, text, text, jsonb, boolean),
  public.archive_org_meeting(uuid),
  public.get_meeting_attendance(uuid),
  public.record_attendance(uuid, text, uuid, text, date, text, text),
  public.bulk_record_attendance(jsonb),
  public.check_in_with_token(text),
  public.get_attendance_history(uuid, date, date),
  public.get_monthly_attendance_report(integer, integer)
to authenticated;

grant execute on function public.get_public_meetings() to anon, authenticated;
grant execute on function public.get_meeting_by_checkin_token(text) to anon, authenticated;

-- ---------------------------------------------------------------
-- 16) set_member_role_scoped — role whitelist extended with
--     team_leader / volunteer (officers only may assign them).
--     Body is the live phase13 definition with only the whitelist
--     and one guard changed; seat logic untouched.
-- ---------------------------------------------------------------
create or replace function public.set_member_role_scoped(p_target uuid, p_new_role text, p_org_id uuid default null::uuid)
returns boolean language plpgsql security definer set search_path to 'public', 'extensions' as $function$
declare
  v_actor_role text;
  v_old_role text;
  v_target_active boolean;
  v_org_type text;
  v_count integer;
begin
  if not public.has_permission('members.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  select role into v_actor_role from public.profiles where id = auth.uid() and is_active;
  if p_target is null or p_target = auth.uid() then
    raise exception 'Cannot change your own role' using errcode = '42501';
  end if;
  -- Phase 27: team_leader / volunteer login roles are appointable here
  -- (officers only, checked below). Seat limits do not apply to them.
  if p_new_role is null or p_new_role not in ('member','moderator','cashier','general_secretary','president','founder','partner_org','team_leader','volunteer') then
    raise exception 'Invalid role' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(7941202606);
  select role, is_active into v_old_role, v_target_active
  from public.profiles where id = p_target for update;
  if v_old_role is null then raise exception 'Member not found' using errcode = 'P0002'; end if;
  if not v_target_active then
    raise exception 'Activate the account before assigning a role' using errcode = '22023';
  end if;
  if v_old_role in ('admin','founder') and p_new_role not in ('admin','founder') then
    raise exception 'Founder seats require the founder succession process' using errcode = '42501';
  end if;
  if p_new_role = 'founder' and v_actor_role not in ('admin','founder') then
    raise exception 'Only a founder can assign founder access' using errcode = '42501';
  end if;
  if (p_new_role in ('president','general_secretary') or v_old_role in ('president','general_secretary'))
     and v_actor_role not in ('admin','founder','president') then
    raise exception 'Only a founder or the president may change senior roles' using errcode = '42501';
  end if;
  if p_new_role in ('team_leader','volunteer')
     and v_actor_role not in ('admin','founder','president','general_secretary') then
    raise exception 'Only officers may assign team leader or volunteer roles' using errcode = '42501';
  end if;
  if p_new_role = 'partner_org' then
    if p_org_id is null then raise exception 'Select a partner organization' using errcode = '22023'; end if;
    select type into v_org_type from public.organizations where id = p_org_id and status = 'active';
    if v_org_type is distinct from 'partner' then
      raise exception 'Active partner organization not found' using errcode = 'P0002';
    end if;
  elsif p_org_id is not null then
    raise exception 'Only partner representatives may have an organization scope' using errcode = '22023';
  end if;
  if p_new_role in ('admin','founder') then
    select count(*) into v_count from public.profiles where id <> p_target and role in ('admin','founder');
    if v_count >= 4 then raise exception 'The four founder seats are already assigned' using errcode = '23514'; end if;
  elsif p_new_role = 'president' then
    select count(*) into v_count from public.profiles where id <> p_target and is_active and role = 'president';
    if v_count >= 1 then raise exception 'Only one active president may be assigned' using errcode = '23514'; end if;
  elsif p_new_role = 'cashier' then
    select count(*) into v_count from public.profiles where id <> p_target and is_active and role = 'cashier';
    if v_count >= 2 then raise exception 'The two cashier seats are already assigned' using errcode = '23514'; end if;
  end if;
  update public.profiles p
  set role = p_new_role,
      org_id = case when p_new_role = 'partner_org' then p_org_id else null end,
      updated_at = now()
  where p.id = p_target;
  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'set_member_role',
    'target=' || p_target::text || '; new_role=' || p_new_role || '; old_role=' || coalesce(v_old_role,''));
  return true;
end;
$function$;

-- profiles.role check gains the two new login roles (live constraint
-- extended identically; verified by assigning roles in a rolled-back
-- transaction).
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role = any(array[
    'user','donor','admin','member','moderator','cashier',
    'general_secretary','president','founder','partner_org',
    'team_leader','volunteer']));

-- ---------------------------------------------------------------
-- 17) Picker RPCs for teams/attendance pages (campaigns +
--     approved volunteers). Needed because team_leader is not in
--     the staff tier and cannot read those tables directly.
-- ---------------------------------------------------------------
create or replace function public.get_org_campaign_options()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not (
    public.has_permission('campaigns.manage', null) or
    public.has_permission('teams.manage', null) or
    public.has_permission('attendance.manage', null)
  ) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', c.id, 'title', c.title, 'starts_at', c.starts_at,
      'venue', c.venue, 'status', c.status
    ) order by c.starts_at desc)
    from (
      select * from public.campaigns c2
      where c2.deleted_at is null
      order by c2.starts_at desc
      limit 100
    ) c
  ), '[]'::jsonb);
end $$;

create or replace function public.get_approved_volunteers()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not (
    public.has_permission('campaigns.manage', null) or
    public.has_permission('teams.manage', null)
  ) then
    raise exception 'এই কাজের অনুমতি নেই' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', v.id, 'full_name', v.full_name, 'status', v.status, 'upazila', v.upazila
    ) order by v.full_name)
    from public.volunteers v
    where v.deleted_at is null and v.status = 'active'
  ), '[]'::jsonb);
end $$;

grant execute on function public.get_org_campaign_options(), public.get_approved_volunteers()
to authenticated;
