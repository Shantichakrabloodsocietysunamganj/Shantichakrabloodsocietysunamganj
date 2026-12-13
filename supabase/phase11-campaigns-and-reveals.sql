-- =====================================================================
--  PHASE 11 — ক্যাম্পেইন, দাতা-তালিকা (খাতার বদলে) ও নম্বর-অনুরোধ
--  ---------------------------------------------------------------------
--  চালানোর আগে: schema.sql → … → phase10-content-permission.sql, তারপর এই ফাইল।
--  নিরাপদে বারবার চালানো যায় (idempotent)।
--
--  প্রতিষ্ঠাতার নির্দেশ (১২ ডিসেম্বর ২০২৬):
--    ১) "বিভিন্ন ক্যাম্পেইন (যেমন ব্লাড গ্রুপিং) কখন হবে — অনুমতিধারীরা
--        অ্যাডমিন প্যানেল থেকে তারিখ/সময়সহ ঠিক করে রাখতে পারবেন। ক্যাম্পেইন
--        চলাকালীন ওয়েবসাইটে দেখাবে যে ক্যাম্পেইন চলছে।"
--    ২) "ক্যাম্পেইনের সময় কাগজের খাতায় যে দাতা-তালিকা লেখা হয়, সেটা আর
--        হারাবে না — অনুমতিধারীরা নাম ও নম্বরসহ তালিকা যোগ করবেন, আর ওই
--        নামগুলো পাবলিক দাতা-তালিকায় দেখা যাবে।"
--    ৩) "তবে নম্বর পুরোটা প্রকাশ্যে নয়। কেউ নাম্বার চাইলে অনুরোধ পাঠাবে;
--        অনুমোদন পেলে নির্দিষ্ট সময়ের জন্য (আমাদের সেটিং: ৩ মিনিট) পুরো
--        নম্বর দেখতে পাবে — তারপর আবার ঢাকা পড়বে।"
--
--  নীতি (আগের ধাপগুলো অটুট):
--    • কোনো টেবিলেই ফোন নম্বর পাবলিক রো-তে রাখা হয় না; ভিউ থেকে ঢাকা
--      (`০১৭••••••৭৮`) রূপই যায়।
--    • পুরো নম্বর আসে একমাত্র `get_contact_reveal()` থেকে, যা দেখে
--      অনুমোদন আছে কি না আর সময় শেষ হয়েছে কি না।
--    • প্রতিটি নম্বর-প্রকাশ নতুন করে অডিট-লগে (`contact_reveal_events`) যায়।
--
--  নতুন অনুমতি:
--    campaigns.manage      — ক্যাম্পেইন তৈরি/সম্পাদনা/বন্ধ
--    roster.manage         — দাতা-তালিকা (খাতার বদলে) যোগ/মুছা
--    contact.request.review — নম্বর-অনুরোধ অনুমোদন/প্রত্যাখ্যান
--  ডিফল্ট: প্রতিষ্ঠাতা, admin, সভাপতি, সাধারণ সম্পাদক। বাকিদের কেবল
--  ব্যক্তি-ভিত্তিক গ্র্যান্ট (user_permission_grants)।
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- ১) নতুন অনুমতির কী
-- ---------------------------------------------------------------------
insert into public.permission_catalog (permission_key, description) values
  ('campaigns.manage', 'Schedule and manage blood-grouping and donation campaigns'),
  ('roster.manage', 'Add and remove donors collected on paper during campaigns'),
  ('contact.request.review', 'Approve or reject requests to reveal a donor phone number')
on conflict (permission_key) do update set description = excluded.description;

insert into public.role_permissions (role, permission_key)
select r, k
from unnest(array['admin', 'founder', 'president', 'general_secretary']) as r
cross join unnest(array['campaigns.manage', 'roster.manage', 'contact.request.review']) as k
on conflict do nothing;

delete from public.role_permissions
where permission_key in ('campaigns.manage', 'roster.manage', 'contact.request.review')
  and role in ('cashier', 'moderator', 'partner_org', 'member');

-- ---------------------------------------------------------------------
-- ২) ক্যাম্পেইন — কখন শুরু, কখন শেষ, কোথায়
-- ---------------------------------------------------------------------
create table if not exists public.campaigns (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (length(trim(title)) between 3 and 120),
  kind        text not null default 'blood_grouping'
              check (kind in ('blood_grouping', 'donation_drive', 'awareness', 'other')),
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  venue       text check (venue is null or length(venue) <= 160),
  district    text check (district is null or length(district) <= 60),
  upazila     text check (upazila is null or length(upazila) <= 60),
  details     text check (details is null or length(details) <= 1000),
  is_public   boolean not null default true,
  created_by  uuid,
  created_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  constraint campaigns_time_order check (ends_at > starts_at)
);

create index if not exists campaigns_running_idx
  on public.campaigns (starts_at, ends_at)
  where deleted_at is null and is_public;

alter table public.campaigns enable row level security;

drop policy if exists "Public campaigns read" on public.campaigns;
create policy "Public campaigns read" on public.campaigns
  for select using (deleted_at is null and (is_public or public.is_staff()));

drop policy if exists "Campaign managers write" on public.campaigns;
create policy "Campaign managers write" on public.campaigns
  for insert with check (public.has_permission('campaigns.manage', null));
drop policy if exists "Campaign managers update" on public.campaigns;
create policy "Campaign managers update" on public.campaigns
  for update using (public.has_permission('campaigns.manage', null))
  with check (public.has_permission('campaigns.manage', null));
drop policy if exists "Campaign managers delete" on public.campaigns;
create policy "Campaign managers delete" on public.campaigns
  for delete using (public.has_permission('campaigns.manage', null));

revoke all on public.campaigns from anon, authenticated;
grant select on public.campaigns to anon, authenticated;
grant insert (title, kind, starts_at, ends_at, venue, district, upazila, details, is_public, created_by)
  on public.campaigns to authenticated;
grant update (title, kind, starts_at, ends_at, venue, district, upazila, details, is_public, deleted_at)
  on public.campaigns to authenticated;
grant delete on public.campaigns to authenticated;

-- ---------------------------------------------------------------------
-- ৩) ক্যাম্পেইনে তোলা দাতা-তালিকা (কাগজের খাতার বদলে)
-- ---------------------------------------------------------------------
create table if not exists public.campaign_donors (
  id          uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.campaigns(id) on delete set null,
  full_name   text not null check (length(trim(full_name)) between 2 and 80),
  phone       text not null check (phone ~ '^[0-9+ -]{6,20}$'),
  blood_group text check (blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  upazila     text check (upazila is null or length(upazila) <= 60),
  note        text check (note is null or length(note) <= 200),
  added_by    uuid,
  created_at  timestamptz not null default now(),
  deleted_at  timestamptz
);

create index if not exists campaign_donors_public_idx
  on public.campaign_donors (blood_group, upazila)
  where deleted_at is null;

alter table public.campaign_donors enable row level security;

-- পাবলিক পড়া ভিউ দিয়েই — বেস টেবিলে ফোন আছে, তাই সরাসরি SELECT নেই।
revoke all on public.campaign_donors from anon, authenticated;

drop policy if exists "Roster staff read" on public.campaign_donors;
create policy "Roster staff read" on public.campaign_donors
  for select using (public.has_permission('roster.manage', null));

drop policy if exists "Roster managers write" on public.campaign_donors;
create policy "Roster managers write" on public.campaign_donors
  for insert with check (public.has_permission('roster.manage', null));
drop policy if exists "Roster managers update" on public.campaign_donors;
create policy "Roster managers update" on public.campaign_donors
  for update using (public.has_permission('roster.manage', null))
  with check (public.has_permission('roster.manage', null));
drop policy if exists "Roster managers delete" on public.campaign_donors;
create policy "Roster managers delete" on public.campaign_donors
  for delete using (public.has_permission('roster.manage', null));

grant select on public.campaign_donors to authenticated;
grant insert (campaign_id, full_name, phone, blood_group, upazila, note, added_by)
  on public.campaign_donors to authenticated;
grant update (campaign_id, full_name, blood_group, upazila, note, deleted_at)
  on public.campaign_donors to authenticated;
grant delete on public.campaign_donors to authenticated;

-- ---------------------------------------------------------------------
-- ৪) ফোন ঢাকার কাজ — এক জায়গায়, যাতে সব পর্দায় একই রূপ
--    ০১৭১২৩৪৫৬৭৮ → ০১৭••••••৭৮  (শেষ দুই অঙ্ক থাকে)
-- ---------------------------------------------------------------------
create or replace function public.mask_phone(p_phone text)
returns text
language sql
immutable
as $$
  select case
    when coalesce(p_phone, '') = '' then '••••••'
    else regexp_replace(p_phone, '[0-9]', '', 'g')
         || left(regexp_replace(p_phone, '[^0-9]', '', 'g'), 3)
         || '•••••' ||
         right(regexp_replace(p_phone, '[^0-9]', '', 'g'), 2)
  end;
$$;

-- পাবলিক দাতা-তালিকা: নাম, গ্রুপ, এলাকা + **ঢাকা** নম্বর
drop view if exists public.public_campaign_donors;
create view public.public_campaign_donors as
select
  d.id,
  d.campaign_id,
  d.full_name,
  d.blood_group,
  d.upazila,
  public.mask_phone(d.phone) as phone_masked,
  d.created_at
from public.campaign_donors d
where d.deleted_at is null;

revoke all on public.public_campaign_donors from public;
grant select on public.public_campaign_donors to anon, authenticated;

-- কে কোন ক্যাম্পেইনে কতজন — সংখ্যা মাত্র (পাবলিক)
create or replace function public.get_campaign_overview()
returns table (campaign_id uuid, donor_count bigint)
language sql
stable
security definer
set search_path = 'public', 'extensions'
as $$
  select d.campaign_id, count(*)::bigint
  from public.campaign_donors d
  where d.deleted_at is null
  group by d.campaign_id;
$$;
revoke all on function public.get_campaign_overview() from public;
grant execute on function public.get_campaign_overview() to anon, authenticated;

-- ---------------------------------------------------------------------
-- ৫) নম্বর-অনুরোধ — ব্যবহারকারী পাঠায়, অনুমতিধারী অনুমোদন দেন
-- ---------------------------------------------------------------------
create table if not exists public.contact_reveal_requests (
  id                uuid primary key default gen_random_uuid(),
  target_kind       text not null check (target_kind in ('campaign_donor')),
  campaign_donor_id uuid not null references public.campaign_donors(id) on delete cascade,
  requester_name    text not null check (length(trim(requester_name)) between 2 and 80),
  requester_phone   text not null check (requester_phone ~ '^[0-9+ -]{6,20}$'),
  reason            text check (reason is null or length(reason) <= 300),
  status            text not null default 'pending'
                    check (status in ('pending', 'approved', 'rejected')),
  access_token      uuid not null default gen_random_uuid(),
  reviewed_by       uuid,
  reviewed_at       timestamptz,
  reveal_until      timestamptz,
  created_at        timestamptz not null default now()
);

create index if not exists contact_reveal_pending_idx
  on public.contact_reveal_requests (created_at desc)
  where status = 'pending';
create unique index if not exists contact_reveal_token_idx
  on public.contact_reveal_requests (access_token);

alter table public.contact_reveal_requests enable row level security;
revoke all on public.contact_reveal_requests from anon, authenticated;

-- অনুরোধ পাঠানো শুধু RPC দিয়ে; সরাসরি পড়া বা লেখা কোনোটাই নেই।
drop policy if exists "Reviewers read requests" on public.contact_reveal_requests;
create policy "Reviewers read requests" on public.contact_reveal_requests
  for select using (public.has_permission('contact.request.review', null));

-- কোন নম্বর কখন প্রকাশ পেল — অডিট
create table if not exists public.contact_reveal_events (
  id          bigserial primary key,
  request_id  uuid not null references public.contact_reveal_requests(id) on delete cascade,
  donor_id    uuid,
  channel     text not null default 'reveal',
  created_at  timestamptz not null default now()
);
alter table public.contact_reveal_events enable row level security;
revoke all on public.contact_reveal_events from anon, authenticated;

/**
 * নাগরিক/অতিথি নম্বর চাইবে। পাবলিক পর্দাগুলো এই একটাই ফাংশন ডাকে।
 * ফেরত: টোকেন — ওই টোকেন দিয়েই অনুমোদনের পর নম্বর দেখা যায়।
 */
create or replace function public.request_contact_reveal(
  p_campaign_donor_id uuid,
  p_name text,
  p_phone text,
  p_reason text default null
) returns uuid
language plpgsql
security definer
set search_path = 'public', 'extensions'
as $$
declare
  v_token uuid;
  v_recent integer;
begin
  if p_campaign_donor_id is null then
    raise exception 'Donor not specified' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.campaign_donors d
    where d.id = p_campaign_donor_id and d.deleted_at is null
  ) then
    raise exception 'Donor not found' using errcode = 'P0002';
  end if;
  if length(trim(coalesce(p_name, ''))) < 2
     or length(trim(coalesce(p_phone, ''))) < 6 then
    raise exception 'Your name and number are needed' using errcode = '22023';
  end if;

  -- একই নম্বর থেকে ঘণ্টায় ১০টির বেশি নয় (স্প্যাম ঠেকাতে)
  select count(*) into v_recent
  from public.contact_reveal_requests r
  where r.requester_phone = trim(p_phone)
    and r.created_at > now() - interval '1 hour';
  if v_recent >= 10 then
    raise exception 'Too many requests from this number' using errcode = '42900';
  end if;

  insert into public.contact_reveal_requests (
    target_kind, campaign_donor_id, requester_name, requester_phone, reason
  ) values (
    'campaign_donor', p_campaign_donor_id, trim(p_name), trim(p_phone),
    nullif(trim(coalesce(p_reason, '')), '')
  )
  returning access_token into v_token;

  return v_token;
end;
$$;
revoke all on function public.request_contact_reveal(uuid, text, text, text) from public;
grant execute on function public.request_contact_reveal(uuid, text, text, text) to anon, authenticated;

/**
 * অনুমোদন — প্রতিষ্ঠাতা/সভাপতি/অ্যাডমিন/সাধারণ সম্পাদক (contact.request.review)।
 * নম্বর কতক্ষণ দেখা যাবে তা `p_minutes` (ডিফল্ট ৩ মিনিট, সর্বোচ্চ ১৪৪০)।
 */
create or replace function public.review_contact_reveal(
  p_request_id uuid,
  p_approve boolean,
  p_minutes integer default 3
) returns boolean
language plpgsql
security definer
set search_path = 'public', 'extensions'
as $$
declare
  v_minutes integer := least(greatest(coalesce(p_minutes, 3), 1), 1440);
begin
  if not public.has_permission('contact.request.review', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.contact_reveal_requests where id = p_request_id
  ) then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;

  update public.contact_reveal_requests
     set status = case when p_approve then 'approved' else 'rejected' end,
         reviewed_by = auth.uid(),
         reviewed_at = now(),
         reveal_until = case when p_approve then now() + make_interval(mins => v_minutes) else null end
   where id = p_request_id
     and status = 'pending';

  if not found then
    raise exception 'This request was already reviewed' using errcode = '23514';
  end if;

  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'contact_reveal_reviewed',
          'request_id=' || p_request_id::text || '; approved=' || p_approve::text);
  return true;
end;
$$;
revoke all on function public.review_contact_reveal(uuid, boolean, integer) from public, anon;
grant execute on function public.review_contact_reveal(uuid, boolean, integer) to authenticated;

/**
 * টোকেন হাতে যে কেউ জিজ্ঞেস করে: "নম্বরটা কি এখন দেখা যাবে?"
 * অনুমোদিত + সময় বাকি থাকলেই পুরো নম্বর; নাহলে null।
 * প্রতিবার সফল প্রকাশ লগে যায়।
 */
create or replace function public.get_contact_reveal(p_token uuid)
returns table (
  full_name    text,
  blood_group  text,
  upazila      text,
  phone        text,
  status       text,
  reveal_until timestamptz,
  seconds_left integer
)
language plpgsql
security definer
set search_path = 'public', 'extensions'
as $$
declare
  v_row public.contact_reveal_requests%rowtype;
  v_donor public.campaign_donors%rowtype;
begin
  if p_token is null then return; end if;
  select * into v_row from public.contact_reveal_requests where access_token = p_token;
  if not found then return; end if;

  select * into v_donor from public.campaign_donors
   where id = v_row.campaign_donor_id and deleted_at is null;

  full_name := coalesce(v_donor.full_name, '');
  blood_group := v_donor.blood_group;
  upazila := v_donor.upazila;
  status := v_row.status;
  reveal_until := v_row.reveal_until;

  if v_row.status = 'approved' and v_row.reveal_until > now() then
    phone := v_donor.phone;
    seconds_left := greatest(0, floor(extract(epoch from (v_row.reveal_until - now())))::integer);
    insert into public.contact_reveal_events (request_id, donor_id)
    values (v_row.id, v_row.campaign_donor_id);
  else
    phone := null;
    seconds_left := 0;
  end if;
  return next;
end;
$$;
revoke all on function public.get_contact_reveal(uuid) from public;
grant execute on function public.get_contact_reveal(uuid) to anon, authenticated;

/** অনুমোদনকারীর ইনবক্স — অপেক্ষমাণ অনুরোধ, দাতার নাম ও অনুরোধকারীর তথ্যসহ। */
create or replace function public.list_contact_reveal_requests(p_limit integer default 100)
returns table (
  id              uuid,
  donor_name      text,
  donor_group     text,
  donor_upazila   text,
  requester_name  text,
  requester_phone text,
  reason          text,
  created_at      timestamptz,
  status          text,
  reveal_until    timestamptz
)
language plpgsql
stable
security definer
set search_path = 'public', 'extensions'
as $$
declare v_lim integer := least(greatest(coalesce(p_limit, 100), 1), 300);
begin
  if not public.has_permission('contact.request.review', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return query
    select r.id, d.full_name, d.blood_group, d.upazila,
           r.requester_name, r.requester_phone, r.reason,
           r.created_at, r.status, r.reveal_until
      from public.contact_reveal_requests r
      left join public.campaign_donors d on d.id = r.campaign_donor_id
     order by (r.status = 'pending') desc, r.created_at desc
     limit v_lim;
end;
$$;
revoke all on function public.list_contact_reveal_requests(integer) from public, anon;
grant execute on function public.list_contact_reveal_requests(integer) to authenticated;

-- ---------------------------------------------------------------------
-- ৬) যাচাই — ফলাফলেই দেখা যাবে
-- ---------------------------------------------------------------------
select
  (select string_agg(role, ', ' order by role) from public.role_permissions
    where permission_key = 'campaigns.manage')                       as campaign_roles,
  (select string_agg(role, ', ' order by role) from public.role_permissions
    where permission_key = 'contact.request.review')                 as review_roles,
  public.mask_phone('01712345678')                                   as masked_sample,
  (select count(*) from public.public_campaign_donors)                as public_roster_rows;

commit;
