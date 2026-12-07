-- =====================================================================
-- PHASE 4 — scoped permissions, explicit donor consent, private raw ledger,
--           public-safe finance projection, atomic dues and audit trail
-- Run after phase3-roles-finance.sql. Additive; preserves Phase 3 tables and
-- the existing dues_payments(member_id, year, month) unique constraint.
-- Re-runnable. This migration is not applied automatically by the frontend.
-- =====================================================================

begin;

create extension if not exists pgcrypto;

create or replace function public.scbs_normalize_bd_phone(p_phone text)
returns text
language plpgsql immutable
set search_path = ''
as $$
declare
  v_digits text := regexp_replace(
    translate(coalesce(p_phone, ''), '০১২৩৪৫৬৭৮৯', '0123456789'),
    '[^0-9]', '', 'g'
  );
begin
  if left(v_digits, 5) = '00880' then
    v_digits := substr(v_digits, 3);
  end if;
  if left(v_digits, 3) = '880' then
    v_digits := '0' || substr(v_digits, 4);
  elsif length(v_digits) = 10 and left(v_digits, 1) = '1' then
    v_digits := '0' || v_digits;
  end if;
  if v_digits !~ '^01[0-9]{9}$' then
    return null;
  end if;
  return v_digits;
end;
$$;
revoke all on function public.scbs_normalize_bd_phone(text) from public;
grant execute on function public.scbs_normalize_bd_phone(text) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- 1) Donor public consent: false by default and explicit consent metadata.
--    Existing donors are opted out once because the previous checkbox did
--    not capture a separate, explicit public-directory choice.
-- ---------------------------------------------------------------------
alter table public.donors alter column public_visible set default false;

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'donors'
      and column_name = 'public_consent_at'
  ) then
    alter table public.donors add column public_consent_at timestamptz;
    alter table public.donors add column public_consent_by uuid
      references public.profiles(id) on delete set null;

    update public.donors
       set public_visible = false,
           public_consent_at = null,
           public_consent_by = null;
  else
    alter table public.donors add column if not exists public_consent_by uuid
      references public.profiles(id) on delete set null;
  end if;
end;
$$;

create or replace function public.scbs_guard_donor_registration()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.phone := public.scbs_normalize_bd_phone(new.phone);
    if new.phone is null then
      raise exception 'Invalid Bangladesh phone number' using errcode = '22023';
    end if;
    if current_user in ('anon', 'authenticated') and not public.is_staff() then
      new.user_id := auth.uid();
      new.approved := false;
      new.is_verified := false;
      new.deleted_at := null;
    end if;

    -- The submitted boolean is the explicit consent choice. A signed-in
    -- staff member cannot opt another person's record in on their behalf.
    new.public_visible := coalesce(new.public_visible, false);
    if new.public_visible then
      if auth.uid() is not null and new.user_id is distinct from auth.uid() then
        raise exception 'The donor must provide their own public-directory consent' using errcode = '42501';
      end if;
      new.public_consent_at := now();
      new.public_consent_by := auth.uid();
    else
      new.public_consent_at := null;
      new.public_consent_by := null;
    end if;
  elsif tg_op = 'UPDATE' and current_user in ('anon', 'authenticated') then
    if not public.is_staff() and (
      new.id is distinct from old.id
      or new.user_id is distinct from old.user_id
      or new.org_id is distinct from old.org_id
      or new.approved is distinct from old.approved
      or new.is_verified is distinct from old.is_verified
      or new.deleted_at is distinct from old.deleted_at
    ) then
      raise exception 'Protected donor fields' using errcode = '42501';
    end if;

    if new.public_visible is distinct from old.public_visible
       or new.public_consent_at is distinct from old.public_consent_at
       or new.public_consent_by is distinct from old.public_consent_by then
      raise exception 'Use set_donor_public_consent' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.scbs_guard_donor_registration() from public, anon, authenticated;
drop trigger if exists scbs_guard_donor_registration on public.donors;
create trigger scbs_guard_donor_registration
before insert or update on public.donors
for each row execute function public.scbs_guard_donor_registration();

-- Replace the old wider public projection. This safe allow-list intentionally
-- matches the consent copy (name, blood group, district, and upazila) and keeps
-- age, gender, photo, availability, donation history, and verification state
-- out of every public response.
drop view if exists public.public_donors;
create view public.public_donors as
select id, full_name, blood_group, district, upazila
from public.donors
where approved
  and deleted_at is null
  and public_visible is true;
revoke all on public.public_donors from public;
grant select on public.public_donors to anon, authenticated;

create or replace function public.get_blood_group_counts()
returns table (blood_group text, donor_count bigint)
language sql stable security definer
set search_path = public, extensions
as $$
  select d.blood_group, count(*)::bigint
  from public.donors d
  -- Group totals are aggregated, non-identifying data; public_visible controls
  -- inclusion in the named directory, not whether a donor contributes to a count.
  where d.approved
    and d.deleted_at is null
  group by d.blood_group;
$$;
revoke all on function public.get_blood_group_counts() from public;
grant execute on function public.get_blood_group_counts() to anon, authenticated;

create or replace function public.get_available_blood_group_counts()
returns table (blood_group text, donor_count bigint)
language sql stable security definer
set search_path = public, extensions
as $$
  select d.blood_group, count(*)::bigint
  from public.donors d
  where d.approved and d.is_available and d.deleted_at is null
  group by d.blood_group;
$$;
revoke all on function public.get_available_blood_group_counts() from public;
grant execute on function public.get_available_blood_group_counts() to anon, authenticated;

-- Per-donor donation totals/rankings are not part of the donor's directory consent.
revoke all on function public.get_donor_donation_count(uuid) from public, anon, authenticated;
revoke all on function public.get_donor_leaderboard(integer) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 2) Named capabilities and scoped, admin-managed donor-contact grants.
--    Partner defaults are always constrained to the partner's active org.
-- ---------------------------------------------------------------------
create table if not exists public.permission_catalog (
  permission_key text primary key,
  description text not null
);

insert into public.permission_catalog (permission_key, description) values
  ('donor.contact.read', 'Reveal donor phone numbers through audited RPCs'),
  ('donors.manage', 'Create and manage donor records in the permitted scope'),
  ('finance.read', 'Read the internal finance ledger and reports'),
  ('finance.manage', 'Record and void internal finance entries'),
  ('dues.manage', 'Record and void member dues'),
  ('members.manage', 'Manage member roles and status'),
  ('site.identity.manage', 'Manage important site identity and settings'),
  ('organizations.manage', 'Manage partner organizations')
on conflict (permission_key) do nothing;

create table if not exists public.role_permissions (
  role text not null,
  permission_key text not null references public.permission_catalog(permission_key) on delete restrict,
  primary key (role, permission_key)
);

insert into public.role_permissions (role, permission_key)
select v.role, v.permission_key
from (values
  ('admin', 'donor.contact.read'), ('founder', 'donor.contact.read'),
  ('president', 'donor.contact.read'), ('general_secretary', 'donor.contact.read'),
  ('cashier', 'donor.contact.read'), ('partner_org', 'donor.contact.read'),
  ('admin', 'donors.manage'), ('founder', 'donors.manage'),
  ('president', 'donors.manage'), ('general_secretary', 'donors.manage'),
  ('cashier', 'donors.manage'), ('moderator', 'donors.manage'),
  ('partner_org', 'donors.manage'),
  ('admin', 'finance.read'), ('founder', 'finance.read'),
  ('president', 'finance.read'), ('general_secretary', 'finance.read'),
  ('cashier', 'finance.read'),
  ('admin', 'finance.manage'), ('founder', 'finance.manage'),
  ('president', 'finance.manage'), ('general_secretary', 'finance.manage'),
  ('cashier', 'finance.manage'),
  ('admin', 'dues.manage'), ('founder', 'dues.manage'),
  ('president', 'dues.manage'), ('general_secretary', 'dues.manage'),
  ('cashier', 'dues.manage'),
  ('admin', 'members.manage'), ('founder', 'members.manage'), ('president', 'members.manage'),
  ('admin', 'site.identity.manage'), ('founder', 'site.identity.manage'),
  ('president', 'site.identity.manage'),
  ('admin', 'organizations.manage'), ('founder', 'organizations.manage'),
  ('president', 'organizations.manage'), ('partner_org', 'organizations.manage')
) as v(role, permission_key)
on conflict (role, permission_key) do nothing;

alter table public.permission_catalog enable row level security;
alter table public.role_permissions enable row level security;
revoke all on table public.permission_catalog from public, anon, authenticated;
revoke all on table public.role_permissions from public, anon, authenticated;

create table if not exists public.user_permission_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  permission_key text not null references public.permission_catalog(permission_key) on delete restrict,
  org_id uuid references public.organizations(id) on delete cascade,
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists user_permission_grants_unique_scope_idx
  on public.user_permission_grants
    (user_id, permission_key, coalesce(org_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index if not exists user_permission_grants_user_idx
  on public.user_permission_grants (user_id, permission_key);

alter table public.user_permission_grants enable row level security;
drop policy if exists "Own or admin permission grant read" on public.user_permission_grants;
create policy "Own or admin permission grant read" on public.user_permission_grants
  for select using (user_id = auth.uid() or public.is_admin());
revoke all on table public.user_permission_grants from public, anon, authenticated;
grant select on table public.user_permission_grants to authenticated;

create or replace function public.has_permission(
  p_permission_key text,
  p_org_id uuid default null
) returns boolean
language sql stable security definer
set search_path = public, extensions
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_active
      and (
        exists (
          select 1
          from public.role_permissions rp
          where rp.role = p.role
            and rp.permission_key = p_permission_key
            and (
              p.role <> 'partner_org'
              or (
                p.org_id is not null
                and p.org_id = p_org_id
                and exists (
                  select 1 from public.organizations o
                  where o.id = p.org_id and o.type = 'partner' and o.status = 'active'
                )
              )
            )
        )
        or exists (
          select 1
          from public.user_permission_grants g
          where g.user_id = p.id
            and g.permission_key = p_permission_key
            and g.org_id is not distinct from p_org_id
            and (
              p.role <> 'partner_org'
              or (
                p.org_id = p_org_id
                and exists (
                  select 1 from public.organizations o
                  where o.id = p.org_id and o.type = 'partner' and o.status = 'active'
                )
              )
            )
        )
      )
  );
$$;
revoke all on function public.has_permission(text, uuid) from public, anon;
grant execute on function public.has_permission(text, uuid) to authenticated;

-- Activity rows are part of the audit trail, not a client-writable feed.
alter table public.activity_logs enable row level security;
drop policy if exists "Auth insert activity" on public.activity_logs;
drop policy if exists "Admin activity read" on public.activity_logs;
drop policy if exists "Staff activity read" on public.activity_logs;
create policy "Staff activity read" on public.activity_logs
  for select using (public.is_staff());
revoke all on table public.activity_logs from public, anon, authenticated;
revoke all privileges (id, actor, action, detail, created_at)
  on table public.activity_logs from public, anon, authenticated;
grant select on table public.activity_logs to authenticated;

create or replace function public.log_activity_event(
  p_action text,
  p_detail text default null
) returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not public.is_staff() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_action is null or length(trim(p_action)) not between 1 and 120
     or length(coalesce(p_detail, '')) > 500 then
    raise exception 'Invalid activity event' using errcode = '22023';
  end if;
  insert into public.activity_logs (actor, action, detail)
  values (v_uid::text, trim(p_action), nullif(trim(coalesce(p_detail, '')), ''));
  return true;
end;
$$;
revoke all on function public.log_activity_event(text, text) from public, anon;
grant execute on function public.log_activity_event(text, text) to authenticated;

create or replace function public.set_donor_contact_permission(
  p_user_id uuid,
  p_enabled boolean
) returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_role text;
begin
  if not public.has_permission('members.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  select role into v_role
  from public.profiles
  where id = p_user_id and is_active;
  if v_role is distinct from 'moderator' then
    raise exception 'Contact-read grants are available only for active moderators' using errcode = '22023';
  end if;

  if p_enabled then
    insert into public.user_permission_grants (user_id, permission_key, org_id, granted_by)
    values (p_user_id, 'donor.contact.read', null, auth.uid())
    on conflict (user_id, permission_key, (coalesce(org_id, '00000000-0000-0000-0000-000000000000'::uuid)))
    do update set granted_by = excluded.granted_by, created_at = now();
  else
    delete from public.user_permission_grants
    where user_id = p_user_id and permission_key = 'donor.contact.read' and org_id is null;
  end if;

  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'donor_contact_permission',
          'user_id=' || p_user_id::text || '; enabled=' || p_enabled::text);
  return true;
end;
$$;
revoke all on function public.set_donor_contact_permission(uuid, boolean) from public, anon;
grant execute on function public.set_donor_contact_permission(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- 3) Donor contact: phone is never selected from the raw table by clients.
-- ---------------------------------------------------------------------
create or replace function public.get_donor_phone(p_donor_id uuid)
returns text
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_phone text;
  v_uid uuid := auth.uid();
  v_recent integer;
begin
  if v_uid is null or not exists (
    select 1 from public.profiles where id = v_uid and is_active
  ) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  select count(*) into v_recent
  from public.donor_contact_events
  where accessed_by = v_uid and created_at > now() - interval '1 hour';
  if v_recent >= 100 then
    raise exception 'Too many contact requests' using errcode = '42900';
  end if;

  select d.phone into v_phone
  from public.donors d
  where d.id = p_donor_id
    and d.deleted_at is null
    and (
      d.user_id = v_uid
      or public.has_permission('donor.contact.read', d.org_id)
    );
  if v_phone is null then
    raise exception 'Donor not found' using errcode = 'P0002';
  end if;

  insert into public.donor_contact_events (donor_id, channel, ip_hash, accessed_by)
  values (p_donor_id, 'view', 'staff-dashboard', v_uid);
  return v_phone;
end;
$$;

create or replace function public.get_donor_contact(
  p_donor_id uuid,
  p_channel text,
  p_ip_hash text
) returns text
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_phone text;
  v_recent_ip integer;
  v_recent_user integer;
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not exists (
    select 1 from public.profiles where id = v_uid and is_active
  ) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_channel not in ('call', 'whatsapp')
     or length(coalesce(p_ip_hash, '')) < 32
     or length(coalesce(p_ip_hash, '')) > 128 then
    raise exception 'Invalid contact request' using errcode = '22023';
  end if;

  select count(*) into v_recent_user
  from public.donor_contact_events
  where accessed_by = v_uid and created_at > now() - interval '1 hour';
  select count(*) into v_recent_ip
  from public.donor_contact_events
  where ip_hash = p_ip_hash and created_at > now() - interval '1 hour';
  if v_recent_user >= 100 or v_recent_ip >= 60 then
    raise exception 'Too many contact requests' using errcode = '42900';
  end if;

  select d.phone into v_phone
  from public.donors d
  where d.id = p_donor_id
    and d.approved
    and d.is_available
    and d.deleted_at is null
    and public.has_permission('donor.contact.read', d.org_id);
  if v_phone is null then
    raise exception 'Donor not found' using errcode = 'P0002';
  end if;

  insert into public.donor_contact_events (donor_id, channel, ip_hash, accessed_by)
  values (p_donor_id, p_channel, p_ip_hash, v_uid);
  return v_phone;
end;
$$;

create or replace function public.update_donor_phone(p_donor_id uuid, p_phone text)
returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_org_id uuid;
  v_uid uuid := auth.uid();
  v_normalized text := public.scbs_normalize_bd_phone(p_phone);
begin
  if v_uid is null or not exists (
    select 1 from public.profiles where id = v_uid and is_active
  ) or v_normalized is null then
    raise exception 'Invalid Bangladesh phone number or inactive account' using errcode = '22023';
  end if;

  select org_id into v_org_id
  from public.donors
  where id = p_donor_id and deleted_at is null
  for update;
  if not found then
    raise exception 'Donor not found' using errcode = 'P0002';
  end if;
  if not public.has_permission('donors.manage', v_org_id) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  update public.donors set phone = v_normalized where id = p_donor_id;
  insert into public.activity_logs (actor, action, detail)
  values (v_uid::text, 'donor_phone_update', 'donor_id=' || p_donor_id::text);
  return true;
end;
$$;

create or replace function public.set_donor_public_consent(
  p_donor_id uuid,
  p_public_visible boolean
) returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_org_id uuid;
  v_user_id uuid;
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not exists (
    select 1 from public.profiles where id = v_uid and is_active
  ) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  select org_id, user_id into v_org_id, v_user_id
  from public.donors
  where id = p_donor_id and deleted_at is null
  for update;
  if not found then
    raise exception 'Donor not found' using errcode = 'P0002';
  end if;
  if coalesce(p_public_visible, false) and v_user_id is distinct from v_uid then
    raise exception 'Only the donor can opt in to the public directory' using errcode = '42501';
  end if;
  if v_user_id is distinct from v_uid
     and not public.has_permission('donors.manage', v_org_id) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  update public.donors
  set public_visible = coalesce(p_public_visible, false),
      public_consent_at = case when coalesce(p_public_visible, false) then now() else null end,
      public_consent_by = case when coalesce(p_public_visible, false) then v_uid else null end
  where id = p_donor_id;
  insert into public.activity_logs (actor, action, detail)
  values (v_uid::text, 'donor_public_consent',
          'donor_id=' || p_donor_id::text || '; public_visible=' || coalesce(p_public_visible, false)::text);
  return true;
end;
$$;

revoke all on function public.get_donor_phone(uuid) from public, anon;
grant execute on function public.get_donor_phone(uuid) to authenticated;
revoke all on function public.get_donor_contact(uuid, text, text) from public, anon;
grant execute on function public.get_donor_contact(uuid, text, text) to authenticated;
revoke all on function public.update_donor_phone(uuid, text) from public, anon;
grant execute on function public.update_donor_phone(uuid, text) to authenticated;
revoke all on function public.set_donor_public_consent(uuid, boolean) from public, anon;
grant execute on function public.set_donor_public_consent(uuid, boolean) to authenticated;

-- Remove legacy anonymous INSERT policies and keep tenant scope at the DB edge.
-- Keep anon and authenticated rules separate: the anonymous public-registration
-- policy must not invoke authenticated-only permission helpers.
drop policy if exists "Anyone can register as donor" on public.donors;
drop policy if exists "Anyone register donor" on public.donors;
drop policy if exists "Public or scoped donor registration" on public.donors;
drop policy if exists "Anonymous donor registration" on public.donors;
drop policy if exists "Authenticated donor registration" on public.donors;
create policy "Anonymous donor registration" on public.donors
  for insert to anon
  with check (auth.uid() is null and user_id is null and org_id is null);
create policy "Authenticated donor registration" on public.donors
  for insert to authenticated
  with check (
    auth.uid() is not null
    and (user_id is null or user_id = auth.uid() or public.has_permission('donors.manage', org_id))
    and (
      (public.is_partner() and org_id = public.my_org_id())
      or (not public.is_partner() and org_id is null)
    )
  );

drop policy if exists "Own or staff donor read" on public.donors;
drop policy if exists "Donor or staff update" on public.donors;
drop policy if exists "Own or permitted donor read" on public.donors;
drop policy if exists "Own or permitted donor update" on public.donors;
drop policy if exists "Permitted donor delete" on public.donors;
drop policy if exists "Partner donor org scope" on public.donors;
drop policy if exists "Staff donors delete" on public.donors;
create policy "Own or permitted donor read" on public.donors
  for select using (
    user_id = auth.uid()
    or public.has_permission('donors.manage', org_id)
  );
create policy "Own or permitted donor update" on public.donors
  for update using (
    user_id = auth.uid()
    or public.has_permission('donors.manage', org_id)
  ) with check (
    user_id = auth.uid()
    or public.has_permission('donors.manage', org_id)
  );
create policy "Permitted donor delete" on public.donors
  for delete using (public.has_permission('donors.manage', org_id));
create policy "Partner donor org scope" on public.donors
  as restrictive for all
  using (
    not public.is_partner()
    or (public.my_org_id() is not null and org_id = public.my_org_id())
    or (org_id is null and user_id = auth.uid())
  )
  with check (
    not public.is_partner()
    or (public.my_org_id() is not null and org_id = public.my_org_id())
    or (org_id is null and user_id = auth.uid())
  );

-- The phone column is deliberately absent from raw SELECT grants.
revoke all on table public.donors from public, anon, authenticated;
revoke all privileges (
  id, full_name, phone, blood_group, gender, age, district, upazila, area,
  photo_url, last_donation_date, is_available, notes, created_at, user_id,
  union_name, is_verified, deleted_at, approved, public_visible, org_id,
  public_consent_at, public_consent_by
) on table public.donors from public, anon, authenticated;
grant select (
  id, full_name, blood_group, gender, age, district, upazila, area, photo_url,
  last_donation_date, is_available, notes, created_at, user_id, union_name,
  is_verified, deleted_at, approved, public_visible, org_id,
  public_consent_at, public_consent_by
) on table public.donors to authenticated;
grant insert (
  full_name, phone, blood_group, gender, age, district, upazila, area, photo_url,
  last_donation_date, is_available, notes, public_visible
) on table public.donors to anon;
grant insert (
  user_id, org_id, full_name, phone, blood_group, gender, age, district, upazila,
  area, photo_url, last_donation_date, is_available, notes, public_visible
) on table public.donors to authenticated;
grant update (
  full_name, blood_group, gender, age, district, upazila, area, photo_url,
  last_donation_date, is_available, notes, is_verified, approved, deleted_at
) on table public.donors to authenticated;
grant delete on table public.donors to authenticated;

create index if not exists donors_public_consent_idx
  on public.donors (blood_group, upazila)
  where public_visible is true and approved and deleted_at is null;

-- ---------------------------------------------------------------------
-- 4) Profile identity/phone edits and role assignment guardrails.
-- ---------------------------------------------------------------------
revoke all on table public.profiles from public, anon, authenticated;
revoke all privileges (
  id, full_name, phone, avatar_url, role, is_verified, created_at, updated_at,
  org_id, member_no, blood_group, address, upazila, joined_at, is_active
) on table public.profiles from public, anon, authenticated;
-- Profile phone is duplicated contact data; do not let any client role read
-- it from profiles (including staff). Phone changes remain OTP-verified and
-- are performed by the owner-scoped update_my_profile_phone RPC.
grant select (
  id, full_name, avatar_url, role, is_verified, created_at, updated_at,
  org_id, member_no, blood_group, address, upazila, joined_at, is_active
) on table public.profiles to authenticated;
drop policy if exists "Own or staff profile read" on public.profiles;
create policy "Own or staff profile read" on public.profiles
  for select using (id = auth.uid() or public.is_staff());
drop policy if exists "Own profile update" on public.profiles;

create or replace function public.update_my_profile(
  p_full_name text,
  p_blood_group text,
  p_address text,
  p_upazila text
) returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles where id = auth.uid() and is_active
  ) then
    raise exception 'Not authenticated or inactive' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_full_name, ''))) not between 2 and 120 then
    raise exception 'Name must be 2–120 characters' using errcode = '22023';
  end if;
  if nullif(trim(coalesce(p_blood_group, '')), '') is not null
     and trim(p_blood_group) not in ('A+','A-','B+','B-','AB+','AB-','O+','O-') then
    raise exception 'Invalid blood group' using errcode = '22023';
  end if;

  update public.profiles
  set full_name = trim(p_full_name),
      blood_group = nullif(trim(coalesce(p_blood_group, '')), ''),
      address = nullif(trim(coalesce(p_address, '')), ''),
      upazila = nullif(trim(coalesce(p_upazila, '')), ''),
      updated_at = now()
  where id = auth.uid() and is_active;

  update public.donors
  set full_name = trim(p_full_name),
      blood_group = coalesce(nullif(trim(coalesce(p_blood_group, '')), ''), blood_group),
      upazila = coalesce(nullif(trim(coalesce(p_upazila, '')), ''), upazila)
  where user_id = auth.uid() and deleted_at is null;
  return true;
end;
$$;

create or replace function public.update_my_profile_phone(p_phone text)
returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_auth_phone text;
  v_auth_normalized text;
  v_clean_phone text := public.scbs_normalize_bd_phone(p_phone);
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  select phone into v_auth_phone
  from auth.users
  where id = auth.uid() and phone_confirmed_at is not null;
  v_auth_normalized := public.scbs_normalize_bd_phone(v_auth_phone);
  if v_clean_phone is null or v_auth_normalized is null
     or v_auth_normalized <> v_clean_phone then
    raise exception 'Verify this Bangladesh phone number through Supabase OTP first' using errcode = '42501';
  end if;

  update public.profiles set phone = v_clean_phone, updated_at = now()
  where id = auth.uid() and is_active;
  if not found then
    raise exception 'Active profile not found' using errcode = 'P0002';
  end if;
  update public.donors set phone = v_clean_phone
  where user_id = auth.uid() and deleted_at is null;
  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'profile_phone_verified', 'phone changed after Supabase OTP verification');
  return true;
end;
$$;
revoke all on function public.update_my_profile(text, text, text, text) from public, anon;
grant execute on function public.update_my_profile(text, text, text, text) to authenticated;
revoke all on function public.update_my_profile_phone(text) from public, anon;
grant execute on function public.update_my_profile_phone(text) to authenticated;

create or replace function public.set_member_role_scoped(
  p_target uuid,
  p_new_role text,
  p_org_id uuid default null
) returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_actor_role text;
  v_old_role text;
  v_target_active boolean;
  v_org_type text;
  v_count integer;
begin
  select role into v_actor_role
  from public.profiles where id = auth.uid() and is_active;
  if v_actor_role is null or v_actor_role not in ('admin','founder','president') then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_target is null or p_target = auth.uid() then
    raise exception 'Cannot change your own role' using errcode = '42501';
  end if;
  if p_new_role is null or p_new_role not in (
    'member','moderator','cashier','general_secretary','president','founder','partner_org'
  ) then
    raise exception 'Invalid role' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(7941202606);
  select role, is_active into v_old_role, v_target_active
  from public.profiles where id = p_target for update;
  if v_old_role is null then
    raise exception 'Member not found' using errcode = 'P0002';
  end if;
  if not v_target_active then
    raise exception 'Activate the account before assigning a role' using errcode = '22023';
  end if;
  if v_old_role in ('admin','founder') and p_new_role not in ('admin','founder') then
    raise exception 'Founder seats require the founder succession process' using errcode = '42501';
  end if;
  if p_new_role = 'founder' and v_actor_role not in ('admin','founder') then
    raise exception 'Only a founder can assign founder access' using errcode = '42501';
  end if;

  if p_new_role = 'partner_org' then
    if p_org_id is null then
      raise exception 'Select a partner organization' using errcode = '22023';
    end if;
    select type into v_org_type from public.organizations
    where id = p_org_id and status = 'active';
    if v_org_type is distinct from 'partner' then
      raise exception 'Active partner organization not found' using errcode = 'P0002';
    end if;
  elsif p_org_id is not null then
    raise exception 'Only partner representatives may have an organization scope' using errcode = '22023';
  end if;

  if p_new_role in ('admin','founder') then
    select count(*) into v_count from public.profiles
    where id <> p_target and role in ('admin','founder');
    if v_count >= 4 then
      raise exception 'The four founder seats are already assigned' using errcode = '23514';
    end if;
  elsif p_new_role = 'president' then
    select count(*) into v_count from public.profiles
    where id <> p_target and is_active and role = 'president';
    if v_count >= 1 then
      raise exception 'Only one active president may be assigned' using errcode = '23514';
    end if;
  elsif p_new_role = 'general_secretary' then
    select count(*) into v_count from public.profiles
    where id <> p_target and is_active and role = 'general_secretary';
    if v_count >= 1 then
      raise exception 'Only one active general secretary may be assigned' using errcode = '23514';
    end if;
  elsif p_new_role = 'cashier' then
    select count(*) into v_count from public.profiles
    where id <> p_target and is_active and role = 'cashier';
    if v_count >= 2 then
      raise exception 'The two cashier seats are already assigned' using errcode = '23514';
    end if;
  end if;

  update public.profiles
  set role = p_new_role,
      org_id = case when p_new_role = 'partner_org' then p_org_id else null end,
      updated_at = now()
  where id = p_target;
  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'role_change',
    coalesce(v_old_role, 'unknown') || ' -> ' || p_new_role || ' for ' || p_target::text
    || case when p_new_role = 'partner_org' then ' org=' || p_org_id::text else '' end);
  return true;
end;
$$;

create or replace function public.set_member_role(p_target uuid, p_new_role text)
returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
begin
  if p_new_role = 'partner_org' then
    raise exception 'Use set_member_role_scoped and select a partner organization' using errcode = '22023';
  end if;
  return public.set_member_role_scoped(p_target, p_new_role, null);
end;
$$;

create or replace function public.set_member_status(
  p_target uuid,
  p_is_active boolean,
  p_is_verified boolean default null
) returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_role text;
  v_was_active boolean;
  v_count integer;
begin
  if not public.has_permission('members.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_target is null or p_target = auth.uid() then
    raise exception 'Cannot change your own account status' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(7941202606);
  select role, is_active into v_role, v_was_active
  from public.profiles where id = p_target for update;
  if v_role is null then
    raise exception 'Member not found' using errcode = 'P0002';
  end if;
  if v_role in ('admin','founder') and p_is_active is false then
    raise exception 'Founder accounts require the founder succession process' using errcode = '42501';
  end if;
  if p_is_active and not v_was_active then
    if v_role = 'president' then
      select count(*) into v_count from public.profiles
      where id <> p_target and is_active and role = 'president';
      if v_count >= 1 then raise exception 'Only one active president may be assigned' using errcode = '23514'; end if;
    elsif v_role = 'general_secretary' then
      select count(*) into v_count from public.profiles
      where id <> p_target and is_active and role = 'general_secretary';
      if v_count >= 1 then raise exception 'Only one active general secretary may be assigned' using errcode = '23514'; end if;
    elsif v_role = 'cashier' then
      select count(*) into v_count from public.profiles
      where id <> p_target and is_active and role = 'cashier';
      if v_count >= 2 then raise exception 'The two cashier seats are already assigned' using errcode = '23514'; end if;
    end if;
  end if;

  update public.profiles
  set is_active = p_is_active,
      is_verified = coalesce(p_is_verified, is_verified),
      updated_at = now()
  where id = p_target;
  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'member_status', p_target::text || ' active=' || p_is_active::text);
  return true;
end;
$$;

revoke all on function public.set_member_role_scoped(uuid, text, uuid) from public, anon;
grant execute on function public.set_member_role_scoped(uuid, text, uuid) to authenticated;
revoke all on function public.set_member_role(uuid, text) from public, anon;
grant execute on function public.set_member_role(uuid, text) to authenticated;
revoke all on function public.set_member_status(uuid, boolean, boolean) from public, anon;
grant execute on function public.set_member_status(uuid, boolean, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- 5) Organization privacy and scoped profile update RPCs.
-- ---------------------------------------------------------------------
alter table public.organizations enable row level security;
drop policy if exists "Public organizations read" on public.organizations;
drop policy if exists "Officer organizations write" on public.organizations;
drop policy if exists "Officer or own org update" on public.organizations;
drop policy if exists "Officer organizations delete" on public.organizations;
drop policy if exists "Admin creates partner organizations" on public.organizations;
drop policy if exists "Admin or own partner org update" on public.organizations;
drop policy if exists "Admin archives partner organizations" on public.organizations;
create policy "Public organizations read" on public.organizations
  for select using (true);
create policy "Admin creates partner organizations" on public.organizations
  for insert with check (public.has_permission('organizations.manage', null) and type = 'partner');
create policy "Admin or own partner org update" on public.organizations
  for update using (
    public.has_permission('organizations.manage', null)
    or (public.is_partner() and id = public.my_org_id() and type = 'partner')
  ) with check (
    public.has_permission('organizations.manage', null)
    or (public.is_partner() and id = public.my_org_id() and type = 'partner')
  );
create policy "Admin archives partner organizations" on public.organizations
  for delete using (public.has_permission('organizations.manage', null) and type = 'partner');

revoke all on table public.organizations from public, anon, authenticated;
revoke all privileges (
  id, name, slug, logo_url, contact_name, contact_phone, address,
  type, status, created_at, updated_at
) on table public.organizations from public, anon, authenticated;
grant select (id, name, slug, logo_url, type, status, created_at, updated_at)
  on table public.organizations to anon, authenticated;

create or replace function public.create_partner_organization(
  p_name text,
  p_slug text,
  p_logo_url text default null
) returns uuid
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
begin
  if not public.has_permission('organizations.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_name, ''))) not between 2 and 120
     or p_slug is null
     or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'Invalid organization name or slug' using errcode = '22023';
  end if;
  insert into public.organizations (name, slug, logo_url, type, status)
  values (trim(p_name), p_slug, nullif(trim(coalesce(p_logo_url, '')), ''), 'partner', 'active')
  returning id into v_id;
  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'organization_create', 'organization_id=' || v_id::text);
  return v_id;
end;
$$;

create or replace function public.update_organization_profile(
  p_org_id uuid,
  p_name text,
  p_logo_url text default null
) returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_type text;
begin
  select type into v_type from public.organizations where id = p_org_id;
  if v_type is null then
    raise exception 'Organization not found' using errcode = 'P0002';
  end if;
  if not public.has_permission('organizations.manage', null)
     and not (public.is_partner() and public.my_org_id() = p_org_id and v_type = 'partner') then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_name, ''))) not between 2 and 120 then
    raise exception 'Invalid organization name' using errcode = '22023';
  end if;
  update public.organizations
  set name = trim(p_name),
      logo_url = nullif(trim(coalesce(p_logo_url, '')), ''),
      updated_at = now()
  where id = p_org_id;
  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'organization_profile_update', 'organization_id=' || p_org_id::text);
  return true;
end;
$$;

create or replace function public.set_partner_organization_status(
  p_org_id uuid,
  p_status text
) returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
begin
  if not public.has_permission('organizations.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_status not in ('active', 'suspended') then
    raise exception 'Invalid organization status' using errcode = '22023';
  end if;
  update public.organizations set status = p_status, updated_at = now()
  where id = p_org_id and type = 'partner';
  if not found then
    raise exception 'Partner organization not found' using errcode = 'P0002';
  end if;
  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'organization_status', 'organization_id=' || p_org_id::text || '; status=' || p_status);
  return true;
end;
$$;
revoke all on function public.create_partner_organization(text, text, text) from public, anon;
grant execute on function public.create_partner_organization(text, text, text) to authenticated;
revoke all on function public.update_organization_profile(uuid, text, text) from public, anon;
grant execute on function public.update_organization_profile(uuid, text, text) to authenticated;
revoke all on function public.set_partner_organization_status(uuid, text) from public, anon;
grant execute on function public.set_partner_organization_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- 6) Effective-dated dues rates. Existing paid rows retain their stored amount.
-- ---------------------------------------------------------------------
create table if not exists public.dues_rate_history (
  id uuid primary key default gen_random_uuid(),
  effective_from date not null unique,
  monthly_amount numeric(10,2) not null check (monthly_amount >= 0),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.dues_rate_history enable row level security;
drop policy if exists "Finance read dues rates" on public.dues_rate_history;
create policy "Finance read dues rates" on public.dues_rate_history
  for select using (public.is_finance());
revoke all on table public.dues_rate_history from public, anon, authenticated;
grant select on table public.dues_rate_history to authenticated;

-- The first known rate starts at the current month. Older unrecorded rates
-- are intentionally left unknown; no historical dues amounts are rewritten.
insert into public.dues_rate_history (effective_from, monthly_amount)
select date_trunc('month', current_date)::date,
       coalesce((select monthly_dues_amount from public.site_settings where id = 1), 50)
on conflict (effective_from) do nothing;

create or replace function public.get_monthly_dues_rate(p_for_date date)
returns numeric
language sql stable security definer
set search_path = public, extensions
as $$
  select r.monthly_amount
  from public.dues_rate_history r
  where p_for_date is not null and r.effective_from <= p_for_date
  order by r.effective_from desc
  limit 1;
$$;

create or replace function public.get_monthly_dues_rates(p_year integer)
returns table (month integer, monthly_amount numeric)
language plpgsql stable security definer
set search_path = public, extensions
as $$
begin
  if not public.has_permission('finance.read', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_year is null or p_year < 1900 or p_year > 9998 then
    raise exception 'Invalid year' using errcode = '22023';
  end if;
  return query
  select m.month::integer,
         (select r.monthly_amount from public.dues_rate_history r
          where r.effective_from <= make_date(p_year, m.month::integer, 1)
          order by r.effective_from desc limit 1)
  from generate_series(1, 12) as m(month)
  order by m.month;
end;
$$;

create or replace function public.set_monthly_dues_amount(
  p_amount numeric,
  p_effective_from date default (date_trunc('month', current_date)::date)
) returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
begin
  if not public.has_permission('site.identity.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_amount is null or p_amount < 0 or p_amount > 100000
     or p_effective_from is null
     or p_effective_from <> date_trunc('month', p_effective_from)::date
     or p_effective_from < date_trunc('month', current_date)::date then
    raise exception 'Invalid dues amount or effective month' using errcode = '22023';
  end if;

  insert into public.dues_rate_history (effective_from, monthly_amount, created_by)
  values (p_effective_from, p_amount, auth.uid())
  on conflict (effective_from) do update
    set monthly_amount = excluded.monthly_amount,
        created_by = excluded.created_by,
        created_at = now();

  if p_effective_from <= date_trunc('month', current_date)::date then
    update public.site_settings
    set monthly_dues_amount = p_amount, updated_at = now()
    where id = 1;
    if not found then
      insert into public.site_settings (id, monthly_dues_amount) values (1, p_amount);
    end if;
  end if;

  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'dues_rate_change',
          'monthly_amount=' || p_amount::text || '; effective_from=' || p_effective_from::text);
  return true;
end;
$$;
-- Internal lookup used by the SECURITY DEFINER dues RPC only; do not expose
-- historical rate lookup as a general client API.
revoke all on function public.get_monthly_dues_rate(date) from public, anon, authenticated;
revoke all on function public.get_monthly_dues_rates(integer) from public, anon;
grant execute on function public.get_monthly_dues_rates(integer) to authenticated;
revoke all on function public.set_monthly_dues_amount(numeric, date) from public, anon;
grant execute on function public.set_monthly_dues_amount(numeric, date) to authenticated;

-- ---------------------------------------------------------------------
-- 7) Public-safe projection and private, audited raw finance ledger.
-- ---------------------------------------------------------------------
alter table public.finance_transactions
  add column if not exists public_visible boolean not null default false,
  add column if not exists public_category text,
  add column if not exists public_note text,
  add column if not exists voided_at timestamptz,
  add column if not exists voided_by uuid references public.profiles(id) on delete set null,
  add column if not exists void_reason text,
  add column if not exists reversal_of uuid references public.finance_transactions(id) on delete restrict;
alter table public.finance_transactions alter column public_visible set default false;

-- Phase 3 dues table has no deleted_at on the live project. Add it before any
-- RPC references it; keep the existing member/year/month unique constraint.
alter table public.dues_payments add column if not exists deleted_at timestamptz;
alter table public.dues_payments add column if not exists txn_id uuid;
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.dues_payments'::regclass
      and conname = 'dues_payments_txn_id_fkey'
  ) then
    alter table public.dues_payments
      add constraint dues_payments_txn_id_fkey
      foreign key (txn_id) references public.finance_transactions(id) on delete set null;
  end if;
end;
$$;

create unique index if not exists dues_payments_txn_unique_idx
  on public.dues_payments (txn_id) where txn_id is not null;

-- Whitelisted labels only; public_note is a separate, deliberately public field.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.finance_transactions'::regclass
      and conname = 'finance_public_category_check'
  ) then
    alter table public.finance_transactions add constraint finance_public_category_check
      check (public_category is null or public_category in (
        'চাঁদা','দান','সদস্য ফি','ইভেন্ট','অন্যান্য','ইভেন্ট খরচ',
        'ব্যানার/প্রচার','সেবা','অফিস/সামগ্রী','পরিবহন'
      ));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.finance_transactions'::regclass
      and conname = 'finance_public_note_length_check'
  ) then
    alter table public.finance_transactions add constraint finance_public_note_length_check
      check (public_note is null or length(public_note) <= 240);
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.finance_transactions'::regclass
      and conname = 'finance_void_reason_check'
  ) then
    alter table public.finance_transactions add constraint finance_void_reason_check
      check (
        (voided_at is null and void_reason is null)
        or (voided_at is not null and length(trim(coalesce(void_reason, ''))) between 8 and 500)
      );
  end if;
end;
$$;

create table if not exists public.finance_audit_events (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('finance_transaction','dues_payment')),
  entity_id uuid not null,
  action text not null,
  actor_id uuid references public.profiles(id) on delete set null,
  reason text,
  before_state jsonb,
  after_state jsonb,
  created_at timestamptz not null default now()
);
alter table public.finance_audit_events enable row level security;
drop policy if exists "Finance audit read" on public.finance_audit_events;
create policy "Finance audit read" on public.finance_audit_events
  for select using (public.is_finance());
revoke all on table public.finance_audit_events from public, anon, authenticated;
grant select on table public.finance_audit_events to authenticated;
create index if not exists finance_audit_events_entity_idx
  on public.finance_audit_events (entity_type, entity_id, created_at desc);

create or replace function public.audit_finance_transaction_changes()
returns trigger
language plpgsql security definer
set search_path = public, extensions
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.finance_audit_events (entity_type, entity_id, action, actor_id, reason, after_state)
    values ('finance_transaction', new.id, 'insert', auth.uid(), new.void_reason, to_jsonb(new));
    return new;
  elsif tg_op = 'UPDATE' then
    insert into public.finance_audit_events (entity_type, entity_id, action, actor_id, reason, before_state, after_state)
    values ('finance_transaction', new.id, 'update', auth.uid(), new.void_reason, to_jsonb(old), to_jsonb(new));
    return new;
  else
    insert into public.finance_audit_events (entity_type, entity_id, action, actor_id, before_state)
    values ('finance_transaction', old.id, 'delete', auth.uid(), to_jsonb(old));
    return old;
  end if;
end;
$$;
drop trigger if exists trg_audit_finance_transaction_changes on public.finance_transactions;
create trigger trg_audit_finance_transaction_changes
after insert or update or delete on public.finance_transactions
for each row execute function public.audit_finance_transaction_changes();

create or replace function public.audit_dues_payment_changes()
returns trigger
language plpgsql security definer
set search_path = public, extensions
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.finance_audit_events (entity_type, entity_id, action, actor_id, after_state)
    values ('dues_payment', new.id, 'insert', auth.uid(), to_jsonb(new));
    return new;
  elsif tg_op = 'UPDATE' then
    insert into public.finance_audit_events (entity_type, entity_id, action, actor_id, before_state, after_state)
    values ('dues_payment', new.id, 'update', auth.uid(), to_jsonb(old), to_jsonb(new));
    return new;
  else
    insert into public.finance_audit_events (entity_type, entity_id, action, actor_id, before_state)
    values ('dues_payment', old.id, 'delete', auth.uid(), to_jsonb(old));
    return old;
  end if;
end;
$$;
drop trigger if exists trg_audit_dues_payment_changes on public.dues_payments;
create trigger trg_audit_dues_payment_changes
after insert or update or delete on public.dues_payments
for each row execute function public.audit_dues_payment_changes();

alter table public.finance_transactions enable row level security;
drop policy if exists "Members finance read" on public.finance_transactions;
drop policy if exists "Finance staff raw ledger read" on public.finance_transactions;
drop policy if exists "Finance txn write" on public.finance_transactions;
drop policy if exists "Finance txn update" on public.finance_transactions;
drop policy if exists "Finance txn delete" on public.finance_transactions;
create policy "Finance staff raw ledger read" on public.finance_transactions
  for select using (public.has_permission('finance.read', null));
revoke all on table public.finance_transactions from public, anon, authenticated;
revoke all privileges (
  id, txn_type, amount, category, txn_date, description, voucher_no, method,
  attachment_url, created_by, deleted_at, created_at, public_visible,
  public_category, public_note, voided_at, voided_by, void_reason, reversal_of
) on table public.finance_transactions from public, anon, authenticated;
grant select on table public.finance_transactions to authenticated;

create or replace function public.get_public_finance_entries(
  p_year integer default null,
  p_limit integer default 100,
  p_offset integer default 0
) returns table (
  id uuid,
  txn_type text,
  amount numeric,
  txn_date date,
  category text,
  note text,
  is_reversal boolean
)
language sql stable security definer
set search_path = public, extensions
as $$
  select f.id, f.txn_type, f.amount, f.txn_date, f.public_category,
         case when f.reversal_of is not null
              then coalesce(f.public_note, 'বাতিলের বিপরীত এন্ট্রি')
              else f.public_note end,
         f.reversal_of is not null
  from public.finance_transactions f
  where f.public_visible is true
    and f.public_category is not null
    and f.deleted_at is null
    and f.txn_date >= make_date(greatest(1900, least(coalesce(p_year, extract(year from current_date)::integer), 9998)), 1, 1)
    and f.txn_date < make_date(greatest(1900, least(coalesce(p_year, extract(year from current_date)::integer), 9998)) + 1, 1, 1)
  order by f.txn_date desc, f.created_at desc, f.id desc
  limit least(greatest(coalesce(p_limit, 100), 1), 100)
  offset least(greatest(coalesce(p_offset, 0), 0), 100000);
$$;

create or replace function public.get_public_finance_summary(p_year integer default null)
returns table (total_income numeric, total_expense numeric, balance numeric, entry_count bigint)
language sql stable security definer
set search_path = public, extensions
as $$
  select
    coalesce(sum(f.amount) filter (where f.txn_type = 'income'), 0)::numeric,
    coalesce(sum(f.amount) filter (where f.txn_type = 'expense'), 0)::numeric,
    (coalesce(sum(f.amount) filter (where f.txn_type = 'income'), 0)
      - coalesce(sum(f.amount) filter (where f.txn_type = 'expense'), 0))::numeric,
    count(*)::bigint
  from public.finance_transactions f
  where f.public_visible is true
    and f.public_category is not null
    and f.deleted_at is null
    and f.txn_date >= make_date(greatest(1900, least(coalesce(p_year, extract(year from current_date)::integer), 9998)), 1, 1)
    and f.txn_date < make_date(greatest(1900, least(coalesce(p_year, extract(year from current_date)::integer), 9998)) + 1, 1, 1);
$$;

create or replace function public.get_public_finance_monthly(p_year integer default null)
returns table (month integer, income numeric, expense numeric)
language sql stable security definer
set search_path = public, extensions
as $$
  select m.month::integer,
    coalesce(sum(f.amount) filter (where f.txn_type = 'income'), 0)::numeric,
    coalesce(sum(f.amount) filter (where f.txn_type = 'expense'), 0)::numeric
  from generate_series(1, 12) as m(month)
  left join public.finance_transactions f
    on extract(month from f.txn_date)::integer = m.month
   and f.txn_date >= make_date(greatest(1900, least(coalesce(p_year, extract(year from current_date)::integer), 9998)), 1, 1)
   and f.txn_date < make_date(greatest(1900, least(coalesce(p_year, extract(year from current_date)::integer), 9998)) + 1, 1, 1)
   and f.public_visible is true
   and f.public_category is not null
   and f.deleted_at is null
  group by m.month
  order by m.month;
$$;

create or replace function public.get_finance_summary(p_year integer default null)
returns table (total_income numeric, total_expense numeric, balance numeric, entry_count bigint)
language plpgsql stable security definer
set search_path = public, extensions
as $$
declare
  v_year integer := greatest(1900, least(coalesce(p_year, extract(year from current_date)::integer), 9998));
begin
  if not public.has_permission('finance.read', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return query
  select
    coalesce(sum(f.amount) filter (where f.txn_type = 'income'), 0)::numeric,
    coalesce(sum(f.amount) filter (where f.txn_type = 'expense'), 0)::numeric,
    (coalesce(sum(f.amount) filter (where f.txn_type = 'income'), 0)
      - coalesce(sum(f.amount) filter (where f.txn_type = 'expense'), 0))::numeric,
    count(*)::bigint
  from public.finance_transactions f
  where f.deleted_at is null
    and f.txn_date >= make_date(v_year, 1, 1)
    and f.txn_date < make_date(v_year + 1, 1, 1);
end;
$$;

create or replace function public.get_finance_monthly(p_year integer default null)
returns table (month integer, income numeric, expense numeric)
language plpgsql stable security definer
set search_path = public, extensions
as $$
declare
  v_year integer := greatest(1900, least(coalesce(p_year, extract(year from current_date)::integer), 9998));
begin
  if not public.has_permission('finance.read', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return query
  select m.month::integer,
    coalesce(sum(f.amount) filter (where f.txn_type = 'income'), 0)::numeric,
    coalesce(sum(f.amount) filter (where f.txn_type = 'expense'), 0)::numeric
  from generate_series(1, 12) as m(month)
  left join public.finance_transactions f
    on extract(month from f.txn_date)::integer = m.month
   and f.txn_date >= make_date(v_year, 1, 1)
   and f.txn_date < make_date(v_year + 1, 1, 1)
   and f.deleted_at is null
  group by m.month
  order by m.month;
end;
$$;

create or replace function public.record_finance_transaction(
  p_txn_type text,
  p_amount numeric,
  p_category text,
  p_txn_date date default current_date,
  p_description text default null,
  p_method text default 'cash',
  p_public_visible boolean default false,
  p_public_category text default null,
  p_public_note text default null
) returns uuid
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
  v_public_category text := nullif(trim(coalesce(p_public_category, '')), '');
  v_public_note text := nullif(trim(coalesce(p_public_note, '')), '');
begin
  if not public.has_permission('finance.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_txn_type not in ('income', 'expense')
     or p_amount is null or p_amount <= 0 or p_amount > 9999999999.99
     or p_category is null or length(trim(p_category)) not between 1 and 120
     or p_txn_date is null
     or p_method not in ('cash','bkash','nagad','bank','other') then
    raise exception 'Invalid finance transaction' using errcode = '22023';
  end if;
  if coalesce(p_public_visible, false) and (
    v_public_category is null or v_public_category not in (
      'চাঁদা','দান','সদস্য ফি','ইভেন্ট','অন্যান্য','ইভেন্ট খরচ',
      'ব্যানার/প্রচার','সেবা','অফিস/সামগ্রী','পরিবহন'
    ) or length(coalesce(v_public_note, '')) > 240
  ) then
    raise exception 'Public entries need an allow-listed category and a short safe note' using errcode = '22023';
  end if;

  insert into public.finance_transactions (
    txn_type, amount, category, txn_date, description, method, created_by,
    public_visible, public_category, public_note
  ) values (
    p_txn_type, p_amount, trim(p_category), p_txn_date,
    nullif(trim(coalesce(p_description, '')), ''), p_method, auth.uid(),
    coalesce(p_public_visible, false),
    case when coalesce(p_public_visible, false) then v_public_category else null end,
    case when coalesce(p_public_visible, false) then v_public_note else null end
  ) returning id into v_id;

  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'finance_record', 'transaction_id=' || v_id::text);
  return v_id;
end;
$$;

create or replace function public._create_finance_reversal(
  p_transaction_id uuid,
  p_reason text
) returns uuid
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_source public.finance_transactions%rowtype;
  v_reversal_id uuid;
begin
  if not public.has_permission('finance.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_reason, ''))) not between 8 and 500 then
    raise exception 'A correction reason of 8–500 characters is required' using errcode = '22023';
  end if;

  select * into v_source
  from public.finance_transactions
  where id = p_transaction_id and deleted_at is null
  for update;
  if not found then
    raise exception 'Transaction not found' using errcode = 'P0002';
  end if;
  if v_source.reversal_of is not null then
    raise exception 'A reversal entry cannot itself be voided' using errcode = '22023';
  end if;
  if v_source.voided_at is not null then
    select id into v_reversal_id from public.finance_transactions where reversal_of = v_source.id;
    if v_reversal_id is not null then return v_reversal_id; end if;
    raise exception 'Voided transaction has no reversal entry' using errcode = '23514';
  end if;
  if exists (
    select 1 from public.dues_payments
    where txn_id = p_transaction_id and deleted_at is null
  ) then
    raise exception 'Void linked dues from the dues screen' using errcode = '22023';
  end if;

  update public.finance_transactions
  set voided_at = now(), voided_by = auth.uid(), void_reason = trim(p_reason)
  where id = p_transaction_id;

  insert into public.finance_transactions (
    txn_type, amount, category, txn_date, description, method, created_by,
    public_visible, public_category, public_note, reversal_of
  ) values (
    case when v_source.txn_type = 'income' then 'expense' else 'income' end,
    v_source.amount, v_source.category, current_date,
    'বাতিলের বিপরীত এন্ট্রি · ' || coalesce(v_source.voucher_no, v_source.id::text),
    v_source.method, auth.uid(), v_source.public_visible,
    v_source.public_category,
    case when v_source.public_visible then 'বাতিলের বিপরীত এন্ট্রি' else null end,
    v_source.id
  ) returning id into v_reversal_id;

  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'finance_void',
          'transaction_id=' || p_transaction_id::text || '; reversal_id=' || v_reversal_id::text);
  return v_reversal_id;
end;
$$;

create or replace function public.void_finance_transaction(
  p_transaction_id uuid,
  p_reason text
) returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
begin
  perform public._create_finance_reversal(p_transaction_id, p_reason);
  return true;
end;
$$;

create index if not exists finance_transactions_public_idx
  on public.finance_transactions (txn_date desc, created_at desc)
  where public_visible and deleted_at is null and public_category is not null;
create unique index if not exists finance_transactions_reversal_unique_idx
  on public.finance_transactions (reversal_of) where reversal_of is not null;

revoke all on function public.get_public_finance_entries(integer, integer, integer) from public;
grant execute on function public.get_public_finance_entries(integer, integer, integer) to anon, authenticated;
revoke all on function public.get_public_finance_summary(integer) from public;
grant execute on function public.get_public_finance_summary(integer) to anon, authenticated;
revoke all on function public.get_public_finance_monthly(integer) from public;
grant execute on function public.get_public_finance_monthly(integer) to anon, authenticated;
revoke all on function public.get_finance_summary(integer) from public, anon;
grant execute on function public.get_finance_summary(integer) to authenticated;
revoke all on function public.get_finance_monthly(integer) from public, anon;
grant execute on function public.get_finance_monthly(integer) to authenticated;
revoke all on function public.record_finance_transaction(text, numeric, text, date, text, text, boolean, text, text) from public, anon;
grant execute on function public.record_finance_transaction(text, numeric, text, date, text, text, boolean, text, text) to authenticated;
revoke all on function public._create_finance_reversal(uuid, text) from public, anon, authenticated;
revoke all on function public.void_finance_transaction(uuid, text) from public, anon;
grant execute on function public.void_finance_transaction(uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- 8) Dues-to-ledger synchronization: one transaction per dues row, inside
--    the same PostgreSQL transaction. Voids are reversible, never hard-delete.
-- ---------------------------------------------------------------------
create or replace function public.dues_sync_finance()
returns trigger
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_name text;
  v_desc text;
  v_should_create boolean := false;
begin
  if tg_op = 'INSERT' then
    if new.deleted_at is not null then
      raise exception 'A new dues payment cannot be pre-voided' using errcode = '22023';
    end if;
    v_should_create := true;
  elsif tg_op = 'UPDATE' then
    if old.deleted_at is not null and new.deleted_at is null then
      -- Re-using the unique period row creates a fresh finance row; the old
      -- finance row and its reversal remain as an auditable pair.
      v_should_create := true;
    elsif old.deleted_at is null and new.deleted_at is null
      and (new.txn_id is null
        or new.amount is distinct from old.amount
        or new.paid_on is distinct from old.paid_on
        or new.method is distinct from old.method
        or new.year is distinct from old.year
        or new.month is distinct from old.month
        or new.member_id is distinct from old.member_id) then
      v_should_create := new.txn_id is null;
      if not v_should_create then
        select coalesce(full_name, 'সদস্য') into v_name
        from public.profiles where id = new.member_id;
        v_desc := 'মাসিক চাঁদা — ' || v_name || ' (' || new.year || '-' || lpad(new.month::text, 2, '0') || ')';
        update public.finance_transactions
        set amount = new.amount, txn_date = new.paid_on,
            description = v_desc, method = new.method,
            public_visible = true, public_category = 'চাঁদা', public_note = null
        where id = new.txn_id and deleted_at is null;
      end if;
    end if;
  end if;

  if v_should_create then
    select coalesce(full_name, 'সদস্য') into v_name
    from public.profiles where id = new.member_id;
    v_desc := 'মাসিক চাঁদা — ' || v_name || ' (' || new.year || '-' || lpad(new.month::text, 2, '0') || ')';
    insert into public.finance_transactions (
      txn_type, amount, category, txn_date, description, method, created_by,
      public_visible, public_category, public_note
    ) values (
      'income', new.amount, 'চাঁদা', new.paid_on, v_desc, new.method,
      coalesce(new.recorded_by, auth.uid()), true, 'চাঁদা', null
    ) returning id into new.txn_id;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_dues_sync_finance on public.dues_payments;
create trigger trg_dues_sync_finance
before insert or update on public.dues_payments
for each row execute function public.dues_sync_finance();

-- Preserve the Phase 3 hard-delete unlink behavior. An active dues row still
-- soft-deletes its linked finance entry if removed by a trusted cascade. If a
-- dues row was already voided through the atomic RPC, keep its audited source
-- and reversal pair together rather than hiding only the source entry.
create or replace function public.dues_unlink_finance()
returns trigger
language plpgsql security definer
set search_path = public, extensions
as $$
begin
  if old.txn_id is not null and not exists (
    select 1 from public.finance_transactions
    where reversal_of = old.txn_id
  ) then
    update public.finance_transactions
       set deleted_at = now()
     where id = old.txn_id and deleted_at is null;
  end if;
  return old;
end;
$$;
drop trigger if exists trg_dues_unlink_finance on public.dues_payments;
create trigger trg_dues_unlink_finance
after delete on public.dues_payments
for each row execute function public.dues_unlink_finance();

create or replace function public.record_dues_payment(
  p_member_id uuid,
  p_year integer,
  p_month integer,
  p_amount numeric,
  p_paid_on date default current_date,
  p_method text default 'cash',
  p_note text default null
) returns uuid
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
  v_existing public.dues_payments%rowtype;
  v_rate numeric;
begin
  if not public.has_permission('dues.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_member_id is null or p_year is null or p_year < 1900 or p_year > 9998
     or p_month is null or p_month not between 1 and 12
     or p_amount is null or p_amount <= 0 or p_amount > 99999999.99
     or p_paid_on is null
     or p_method not in ('cash','bkash','nagad','bank','other')
     or length(coalesce(p_note, '')) > 1000 then
    raise exception 'Invalid dues payment' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = p_member_id and role <> 'partner_org') then
    raise exception 'Member not found' using errcode = 'P0002';
  end if;

  v_rate := public.get_monthly_dues_rate(make_date(p_year, p_month, 1));
  if v_rate is not null and p_amount <> v_rate then
    raise exception 'Partial or non-standard dues are not supported in this version' using errcode = '22023';
  end if;

  insert into public.dues_payments as existing (
    member_id, year, month, amount, paid_on, method, note, recorded_by, deleted_at
  ) values (
    p_member_id, p_year, p_month, p_amount, p_paid_on, p_method,
    nullif(trim(coalesce(p_note, '')), ''), auth.uid(), null
  )
  on conflict (member_id, year, month) do update
    set amount = excluded.amount,
        paid_on = excluded.paid_on,
        method = excluded.method,
        note = excluded.note,
        recorded_by = excluded.recorded_by,
        deleted_at = null
  where existing.deleted_at is not null
  returning id into v_id;

  if v_id is null then
    select * into v_existing from public.dues_payments
    where member_id = p_member_id and year = p_year and month = p_month
    for update;
    if not found then
      raise exception 'Unable to resolve dues payment' using errcode = '40001';
    end if;
    if v_existing.deleted_at is null
       and v_existing.amount = p_amount
       and v_existing.paid_on = p_paid_on
       and v_existing.method = p_method
       and v_existing.note is not distinct from nullif(trim(coalesce(p_note, '')), '') then
      return v_existing.id;
    end if;
    raise exception 'Dues for this member and month are already recorded' using errcode = '23505';
  end if;
  return v_id;
end;
$$;

create or replace function public.void_dues_payment(
  p_dues_payment_id uuid,
  p_reason text
) returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_txn_id uuid;
  v_deleted_at timestamptz;
begin
  if not public.has_permission('dues.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_reason, ''))) not between 8 and 500 then
    raise exception 'A correction reason of 8–500 characters is required' using errcode = '22023';
  end if;
  select txn_id, deleted_at into v_txn_id, v_deleted_at
  from public.dues_payments where id = p_dues_payment_id for update;
  if not found then
    raise exception 'Dues payment not found' using errcode = 'P0002';
  end if;
  if v_deleted_at is not null then
    return true;
  end if;

  update public.dues_payments set deleted_at = now()
  where id = p_dues_payment_id;
  if v_txn_id is not null then
    perform public._create_finance_reversal(v_txn_id, p_reason);
  end if;
  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'dues_void', 'dues_payment_id=' || p_dues_payment_id::text);
  return true;
end;
$$;

alter table public.dues_payments enable row level security;
drop policy if exists "Own or finance dues read" on public.dues_payments;
drop policy if exists "Finance dues write" on public.dues_payments;
drop policy if exists "Finance dues update" on public.dues_payments;
drop policy if exists "Finance dues delete" on public.dues_payments;
create policy "Own or finance dues read" on public.dues_payments
  for select using ((member_id = auth.uid() and deleted_at is null) or public.has_permission('finance.read', null));
revoke all on table public.dues_payments from public, anon, authenticated;
revoke all privileges (
  id, member_id, year, month, amount, paid_on, method, note, recorded_by,
  created_at, txn_id, deleted_at
) on table public.dues_payments from public, anon, authenticated;
grant select on table public.dues_payments to authenticated;

revoke all on function public.record_dues_payment(uuid, integer, integer, numeric, date, text, text) from public, anon;
grant execute on function public.record_dues_payment(uuid, integer, integer, numeric, date, text, text) to authenticated;
revoke all on function public.void_dues_payment(uuid, text) from public, anon;
grant execute on function public.void_dues_payment(uuid, text) to authenticated;

-- Backfill any existing active dues row that has no linked income entry.
-- The BEFORE trigger performs the finance insert and stores txn_id atomically.
update public.dues_payments
set amount = amount
where txn_id is null and deleted_at is null;

create index if not exists dues_payments_member_idx
  on public.dues_payments (member_id, year desc, month desc);
create index if not exists dues_payments_period_idx
  on public.dues_payments (year, month);

-- Trigger-only helpers do not need client EXECUTE permission.
revoke all on function public.audit_finance_transaction_changes() from public, anon, authenticated;
revoke all on function public.audit_dues_payment_changes() from public, anon, authenticated;
revoke all on function public.dues_sync_finance() from public, anon, authenticated;
revoke all on function public.dues_unlink_finance() from public, anon, authenticated;

commit;
