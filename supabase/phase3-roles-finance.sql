-- =====================================================================
--  PHASE 3 — RBAC + ORGANIZATIONS + DUES + FINANCE (single migration)
--  Run AFTER: schema.sql, donor-privacy.sql, requester-followup.sql,
--             phase2-privacy.sql, phase2-consent-retention.sql
--  Safe to re-run (idempotent).
--
--  What this adds:
--   • 7-tier roles: founder, president, general_secretary, cashier,
--     moderator, partner_org, member  (legacy 'admin' = founder-level)
--   • organizations table (partner-org link-up; own org seeded)
--   • profiles: org_id / member_no / blood_group / address / is_active ...
--   • dues_payments (মাসিক চাঁদা) + finance_transactions (ভাউচার/আয়-ব্যয়)
--   • approval_requests (গুরুত্বপূর্ণ পরিবর্তনের অনুমোদন প্রক্রিয়া)
--   • Helper functions: is_staff/is_admin updated, is_officer/is_finance/
--     is_partner/my_org_id/has_role, set_member_role, set_member_status
--   • Donor phone lockdown: get_donor_contact is now staff/partner-only
--     (visitors can no longer reveal numbers), + get_donor_phone for
--     dashboards. Every reveal logged with accessed_by.
--   • Privilege-escalation fix: profiles INSERT/UPDATE column lockdown.
-- =====================================================================

create extension if not exists "pgcrypto";

-- =====================================================================
-- 1) ORGANIZATIONS — টেবিল (প্রথমে, কারণ profiles-এর FK এটিকে রেফার করে)
-- =====================================================================
create table if not exists public.organizations (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  slug          text not null unique,
  logo_url      text,
  contact_name  text,
  contact_phone text,
  address       text,
  type          text not null default 'partner' check (type in ('own','partner')),
  status        text not null default 'active' check (status in ('active','suspended')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- =====================================================================
-- 2) PROFILES — নতুন রোল + সদস্য তথ্য (হেল্পার ফাংশনের আগে লাগবে)
-- =====================================================================
alter table public.profiles add column if not exists org_id      uuid references public.organizations(id) on delete set null;
alter table public.profiles add column if not exists member_no   text unique;
alter table public.profiles add column if not exists blood_group text;
alter table public.profiles add column if not exists address     text;
alter table public.profiles add column if not exists upazila     text;
alter table public.profiles add column if not exists joined_at   date not null default current_date;
alter table public.profiles add column if not exists is_active   boolean not null default true;

-- role check constraint পুনর্গঠন (পুরনো user/donor/admin + নতুন ৭ রোল)
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.profiles'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) like '%role%'
  loop
    execute format('alter table public.profiles drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.profiles add constraint profiles_role_check
  check (role in ('user','donor','admin',                          -- legacy
                  'member','moderator','cashier',                  -- new
                  'general_secretary','president','founder',       -- new
                  'partner_org'));                                 -- new (সহযোগী সংগঠন)

alter table public.profiles alter column role set default 'member';

-- লিগেসি রোল ম্যাপিং: user/donor → member ('admin' থাকবে = founder-level)
update public.profiles set role = 'member' where role in ('user','donor');

-- নতুন সাইনআপে ডিফল্ট রোল 'member'
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.raw_user_meta_data->>'phone',
    'member'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- সদস্য নং স্বয়ংক্রিয়: SC-2026-0001
create sequence if not exists public.member_no_seq start 1;
create or replace function public.gen_member_no()
returns trigger language plpgsql as $$
begin
  if new.member_no is null then
    new.member_no := 'SC-' || to_char(now(), 'YYYY') || '-'
                     || lpad(nextval('public.member_no_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;
drop trigger if exists trg_member_no on public.profiles;
create trigger trg_member_no before insert on public.profiles
  for each row execute function public.gen_member_no();

-- =====================================================================
-- 3) HELPER FUNCTIONS — রোল পরীক্ষা (পলিসির আগে তৈরি হতে হবে)
-- =====================================================================

-- is_admin: গুরুত্বপূর্ণ কাজ (সেটিংস, রোল, অনুমোদন) — প্রতিষ্ঠাতা/সভাপতি/লিগেসি admin
create or replace function public.is_admin()
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active
      and role in ('admin','founder','president')
  );
$$;

-- is_staff: দৈনন্দিন ব্যবস্থাপনা (ডোনার, ইভেন্ট, কনটেন্ট) — মডারেটর+ক্যাশিয়ার+সা.সম্পাদক+উপরে
create or replace function public.is_staff()
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active
      and role in ('admin','founder','president','general_secretary','cashier','moderator')
  );
$$;

-- is_officer: ব্যবস্থাপনা পর্যায় (সদস্য তালিকা, সহযোগী সংগঠন) — সা.সম্পাদক+উপরে
create or replace function public.is_officer()
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active
      and role in ('admin','founder','president','general_secretary')
  );
$$;

-- is_finance: আর্থিক (ভাউচার, চাঁদা) — ক্যাশিয়ার+উপরে (মডারেটর নয়)
create or replace function public.is_finance()
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active
      and role in ('admin','founder','president','general_secretary','cashier')
  );
$$;

-- is_partner: সহযোগী সংগঠনের প্রতিনিধি
create or replace function public.is_partner()
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active and role = 'partner_org'
  );
$$;

-- my_org_id: বর্তমান ইউজারের সংগঠন
create or replace function public.my_org_id()
returns uuid language sql security definer stable as $$
  select org_id from public.profiles where id = auth.uid();
$$;

-- has_role: নির্দিষ্ট রোল আছে কিনা
create or replace function public.has_role(p_role text)
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active and role = p_role
  );
$$;

-- =====================================================================
-- 4) ORGANIZATIONS — RLS + grants + আমাদের সংগঠন (seed)
-- =====================================================================
alter table public.organizations enable row level security;

drop policy if exists "Public organizations read" on public.organizations;
create policy "Public organizations read" on public.organizations
  for select using (true);
drop policy if exists "Officer organizations write" on public.organizations;
create policy "Officer organizations write" on public.organizations
  for insert with check (public.is_officer());
drop policy if exists "Officer or own org update" on public.organizations;
create policy "Officer or own org update" on public.organizations
  for update using (public.is_officer() or (public.is_partner() and id = public.my_org_id()))
  with check (public.is_officer() or (public.is_partner() and id = public.my_org_id()));
drop policy if exists "Officer organizations delete" on public.organizations;
create policy "Officer organizations delete" on public.organizations
  for delete using (public.is_officer());

grant select on public.organizations to anon, authenticated;
grant insert, update, delete on public.organizations to authenticated;

-- আমাদের নিজের সংগঠন (seed)
insert into public.organizations (name, slug, type)
values ('শান্তিচক্র রক্তদান সমিতি', 'shantichakra', 'own')
on conflict (slug) do nothing;

-- =====================================================================
-- 5) DUES_PAYMENTS — মাসিক চাঁদা
-- =====================================================================
create table if not exists public.dues_payments (
  id          uuid primary key default gen_random_uuid(),
  member_id   uuid not null references public.profiles(id) on delete cascade,
  year        int  not null,
  month       int  not null check (month between 1 and 12),
  amount      numeric(10,2) not null check (amount >= 0),
  paid_on     date not null default current_date,
  method      text not null default 'cash' check (method in ('cash','bkash','nagad','bank','other')),
  note        text,
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  unique (member_id, year, month)
);
alter table public.dues_payments enable row level security;

drop policy if exists "Own or finance dues read" on public.dues_payments;
create policy "Own or finance dues read" on public.dues_payments
  for select using (member_id = auth.uid() or public.is_finance());
drop policy if exists "Finance dues write" on public.dues_payments;
create policy "Finance dues write" on public.dues_payments
  for insert with check (public.is_finance());
drop policy if exists "Finance dues update" on public.dues_payments;
create policy "Finance dues update" on public.dues_payments
  for update using (public.is_finance()) with check (public.is_finance());
drop policy if exists "Finance dues delete" on public.dues_payments;
create policy "Finance dues delete" on public.dues_payments
  for delete using (public.is_finance());

revoke all on public.dues_payments from anon;
grant select, insert, update, delete on public.dues_payments to authenticated;

-- =====================================================================
-- 6) FINANCE_TRANSACTIONS — ভাউচার / আয়-ব্যয়
-- =====================================================================
create table if not exists public.finance_transactions (
  id             uuid primary key default gen_random_uuid(),
  txn_type       text not null check (txn_type in ('income','expense')),
  amount         numeric(12,2) not null check (amount > 0),
  category       text not null,
  txn_date       date not null default current_date,
  description    text,
  voucher_no     text unique,
  method         text not null default 'cash' check (method in ('cash','bkash','nagad','bank','other')),
  attachment_url text,
  created_by     uuid references public.profiles(id) on delete set null,
  deleted_at     timestamptz,
  created_at     timestamptz not null default now()
);
alter table public.finance_transactions enable row level security;

-- লগইন করা সদস্য/পদাধিকারীরা দেখতে পারবেন; ভিজিটর পারবে না (সিদ্ধান্ত ২০২৬-১২-০৫)
drop policy if exists "Members finance read" on public.finance_transactions;
create policy "Members finance read" on public.finance_transactions
  for select using (auth.uid() is not null and (deleted_at is null or public.is_finance()));
drop policy if exists "Finance txn write" on public.finance_transactions;
create policy "Finance txn write" on public.finance_transactions
  for insert with check (public.is_finance());
drop policy if exists "Finance txn update" on public.finance_transactions;
create policy "Finance txn update" on public.finance_transactions
  for update using (public.is_finance()) with check (public.is_finance());
drop policy if exists "Finance txn delete" on public.finance_transactions;
create policy "Finance txn delete" on public.finance_transactions
  for delete using (public.is_finance());

revoke all on public.finance_transactions from anon;
grant select, insert, update, delete on public.finance_transactions to authenticated;

-- ভাউচার নম্বর স্বয়ংক্রিয়: VCH-2026-0001
create sequence if not exists public.voucher_seq start 1;
create or replace function public.gen_voucher_no()
returns trigger language plpgsql as $$
begin
  if new.voucher_no is null then
    new.voucher_no := 'VCH-' || to_char(coalesce(new.txn_date, current_date), 'YYYY') || '-'
                      || lpad(nextval('public.voucher_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;
drop trigger if exists trg_voucher_no on public.finance_transactions;
create trigger trg_voucher_no before insert on public.finance_transactions
  for each row execute function public.gen_voucher_no();

-- =====================================================================
-- 7) APPROVAL_REQUESTS — গুরুত্বপূর্ণ পরিবর্তনের অনুমোদন
-- =====================================================================
create table if not exists public.approval_requests (
  id            uuid primary key default gen_random_uuid(),
  requested_by  uuid not null references public.profiles(id) on delete cascade,
  request_type  text not null,
  target_table  text,
  target_id     uuid,
  payload       jsonb not null default '{}'::jsonb,
  status        text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by   uuid references public.profiles(id) on delete set null,
  review_note   text,
  created_at    timestamptz not null default now(),
  reviewed_at   timestamptz
);
alter table public.approval_requests enable row level security;

drop policy if exists "Own or officer approval read" on public.approval_requests;
create policy "Own or officer approval read" on public.approval_requests
  for select using (requested_by = auth.uid() or public.is_officer());
drop policy if exists "Staff approval request" on public.approval_requests;
create policy "Staff approval request" on public.approval_requests
  for insert with check (public.is_staff() and requested_by = auth.uid());
-- অনুমোদন: সভাপতি/প্রতিষ্ঠাতা (is_admin = admin/founder/president)
drop policy if exists "Admin approval review" on public.approval_requests;
create policy "Admin approval review" on public.approval_requests
  for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin or own approval delete" on public.approval_requests;
create policy "Admin or own approval delete" on public.approval_requests
  for delete using (public.is_admin() or requested_by = auth.uid());

revoke all on public.approval_requests from anon;
grant select, insert, update, delete on public.approval_requests to authenticated;

-- =====================================================================
-- 8) রোল/স্ট্যাটাস পরিবর্তন — শুধু সেট ফাংশন দিয়ে (সেলফ-এসকেলেশন বন্ধ)
-- =====================================================================
create or replace function public.set_member_role(p_target uuid, p_new_role text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare
  v_actor_role text;
  v_old_role   text;
begin
  select role into v_actor_role from public.profiles where id = auth.uid();
  if v_actor_role is null or v_actor_role not in ('admin','founder','president') then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_new_role not in ('member','moderator','cashier','general_secretary','president','founder','partner_org') then
    raise exception 'Invalid role' using errcode = '22023';
  end if;
  select role into v_old_role from public.profiles where id = p_target;
  if v_old_role is null then
    raise exception 'Member not found' using errcode = 'P0002';
  end if;
  if p_target = auth.uid() then
    raise exception 'Cannot change your own role' using errcode = '42501';
  end if;
  -- প্রতিষ্ঠাতা পরিবর্তন শুধু প্রতিষ্ঠাতা/লিগেসি admin-ই পারবেন
  if (p_new_role = 'founder' or v_old_role = 'founder') and v_actor_role not in ('admin','founder') then
    raise exception 'Only a founder can change founder roles' using errcode = '42501';
  end if;

  update public.profiles set role = p_new_role, updated_at = now() where id = p_target;
  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'role_change',
          v_old_role || ' -> ' || p_new_role || ' for ' || p_target::text);
  return true;
end;
$$;

create or replace function public.set_member_status(p_target uuid, p_is_active boolean, p_is_verified boolean default null)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.is_admin() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  update public.profiles
  set is_active = p_is_active,
      is_verified = coalesce(p_is_verified, is_verified),
      updated_at = now()
  where id = p_target;
  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'member_status',
          p_target::text || ' active=' || p_is_active::text);
  return true;
end;
$$;

revoke all on function public.set_member_role(uuid, text) from public;
grant execute on function public.set_member_role(uuid, text) to authenticated;
revoke all on function public.set_member_status(uuid, boolean, boolean) from public;
grant execute on function public.set_member_status(uuid, boolean, boolean) to authenticated;

-- =====================================================================
-- 9) PROFILES — privilege escalation fix + column lockdown
--    (যেকেউ নিজের role='admin' দিয়ে ইনসার্ট করতে পারত — বন্ধ)
-- =====================================================================
drop policy if exists "Own profile insert" on public.profiles;
create policy "Own profile insert" on public.profiles
  for insert with check (auth.uid() = id);

-- কলাম-লেভেল অনুমতি: নিরাপদ কলামই আপডেট/ইনসার্ট করা যাবে
revoke insert, update on public.profiles from authenticated;
grant insert (id, full_name, phone, avatar_url, blood_group, address, upazila)
  on public.profiles to authenticated;
grant update (full_name, phone, avatar_url, blood_group, address, upazila, updated_at)
  on public.profiles to authenticated;

-- সহযোগী সংগঠন তাদের সদস্যদের প্রোফাইল দেখতে পারবে
drop policy if exists "Own or staff profile read" on public.profiles;
create policy "Own or staff profile read" on public.profiles
  for select using (
    auth.uid() = id or public.is_staff()
    or (public.is_partner() and org_id = public.my_org_id())
  );

-- =====================================================================
-- 10) DONORS — সংগঠন স্কোপ (শুধু নিজের সংগঠন)
-- =====================================================================
alter table public.donors add column if not exists org_id uuid references public.organizations(id) on delete set null;

drop policy if exists "Own or staff donor read" on public.donors;
create policy "Own or staff donor read" on public.donors
  for select using (
    user_id = auth.uid() or public.is_staff()
    or (public.is_partner() and org_id = public.my_org_id())
  );

drop policy if exists "Donor or staff update" on public.donors;
create policy "Donor or staff update" on public.donors
  for update using (
    user_id = auth.uid() or public.is_staff()
    or (public.is_partner() and org_id = public.my_org_id())
  );

drop policy if exists "Staff donors delete" on public.donors;
create policy "Staff donors delete" on public.donors
  for delete using (
    public.is_staff()
    or (public.is_partner() and org_id = public.my_org_id())
  );

-- রেস্ট্রিক্টিভ পলিসি: সহযোগী সংগঠন যেন আমাদের ডোনার (org_id null/অন্য) স্পর্শ করতে না পারে
drop policy if exists "Partner donor org scope" on public.donors;
create policy "Partner donor org scope" on public.donors
  as restrictive for all
  using (
    not public.is_partner()
    or (public.my_org_id() is not null and org_id = public.my_org_id())
    or (org_id is null and user_id = auth.uid())
  );

-- =====================================================================
-- 11) DONOR CONTACT — নম্বর শুধু অনুমোদিত পদাধিকারীরা (ভিজিটর নয়!)
-- =====================================================================
alter table public.donor_contact_events add column if not exists accessed_by uuid;

do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.donor_contact_events'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) like '%channel%'
  loop
    execute format('alter table public.donor_contact_events drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.donor_contact_events add constraint donor_contact_events_channel_check
  check (channel in ('call','whatsapp','view'));

-- রিলিজ (কল/WhatsApp) — শুধু স্টাফ বা নিজ সংগঠনের সহযোগী প্রতিনিধি
create or replace function public.get_donor_contact(
  p_donor_id uuid,
  p_channel text,
  p_ip_hash text
) returns text
language plpgsql security definer set search_path = public, extensions
as $$
declare
  v_phone text;
  v_recent integer;
  v_uid uuid := auth.uid();
begin
  if p_channel not in ('call', 'whatsapp') or length(coalesce(p_ip_hash, '')) < 32 then
    raise exception 'Invalid contact request' using errcode = '22023';
  end if;

  -- ভিজিটরদের জন্য সম্পূর্ণ বন্ধ (নতুন নীতি: নম্বর শুধু অনুমোদিত সদস্যরাই দেখবেন)
  if v_uid is null then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  select count(*) into v_recent
  from public.donor_contact_events
  where ip_hash = p_ip_hash and created_at > now() - interval '1 hour';
  if v_recent >= 30 then
    raise exception 'Too many contact requests' using errcode = '42900';
  end if;

  select d.phone into v_phone
  from public.donors d
  where d.id = p_donor_id and d.approved and d.deleted_at is null
    and (public.is_staff()
         or (public.is_partner() and d.org_id = public.my_org_id()));
  if v_phone is null then
    raise exception 'Donor not found' using errcode = 'P0002';
  end if;

  insert into public.donor_contact_events (donor_id, channel, ip_hash, accessed_by)
  values (p_donor_id, p_channel, p_ip_hash, v_uid);
  return v_phone;
end;
$$;

-- ড্যাশবোর্ডে নম্বর দেখা — একই অনুমতি, 'view' ইভেন্ট লগ হয়
create or replace function public.get_donor_phone(p_donor_id uuid)
returns text
language plpgsql security definer set search_path = public, extensions
as $$
declare
  v_phone text;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  select d.phone into v_phone
  from public.donors d
  where d.id = p_donor_id and d.deleted_at is null
    and (public.is_staff()
         or (public.is_partner() and d.org_id = public.my_org_id()));
  if v_phone is null then
    raise exception 'Donor not found' using errcode = 'P0002';
  end if;

  insert into public.donor_contact_events (donor_id, channel, ip_hash, accessed_by)
  values (p_donor_id, 'view', 'staff-dashboard', v_uid);
  return v_phone;
end;
$$;

revoke all on function public.get_donor_contact(uuid, text, text) from public;
grant execute on function public.get_donor_contact(uuid, text, text) to authenticated;
revoke all on function public.get_donor_phone(uuid) from public;
grant execute on function public.get_donor_phone(uuid) to authenticated;

-- =====================================================================
-- 12) SITE SETTINGS — মাসিক চাঁদার পরিমাণ
-- =====================================================================
alter table public.site_settings add column if not exists monthly_dues_amount numeric(10,2) default 50;

-- =====================================================================
-- 13) INDEXES
-- =====================================================================
create index if not exists dues_payments_member_idx on public.dues_payments (member_id, year desc, month desc);
create index if not exists dues_payments_period_idx on public.dues_payments (year, month);
create index if not exists finance_txn_date_idx on public.finance_transactions (txn_date desc);
create index if not exists finance_txn_type_idx on public.finance_transactions (txn_type);
create index if not exists donors_org_idx on public.donors (org_id);
create index if not exists profiles_org_idx on public.profiles (org_id);

-- DONE — Phase 3
