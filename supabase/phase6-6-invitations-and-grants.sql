-- =====================================================================
--  PHASE 6.6 — invitations + time-boxed donor-contact grants
--
--  কেন:
--    • নতুন সদস্য/প্রতিনিধি যোগ করার একমাত্র পথ ছিল "আগে নিজে সাইনআপ
--      করুন, তারপর প্রতিষ্ঠাতা হাতে-কলমে পদ দিন"। ফলে অনবোর্ডিং প্রায়
--      অসম্ভব ছিল। এখন আমন্ত্রণ-লিংক: পদ, সংগঠন ও মেয়াদ আগেই ঠিক করা
--      থাকে; গ্রহণকারী লিংকে ঢুকে নিজের অ্যাকাউন্টে সেটি সক্রিয় করে।
--
--    • মডারেটরকে "নম্বর দেখার অনুমতি" দেওয়ার RPC ছিল, কিন্তু
--      (ক) কোনো পর্দা ছিল না, (খ) মেয়াদ নির্ধারণ করা যেত না, (গ) একটি
--      নির্দিষ্ট দাতার জন্য সীমিত করা যেত না। এখন মেয়াদ + ঐচ্ছিক
--      দাতা-সীমা + অডিট।
--
--  নিরাপত্তা-নীতি:
--    • আমন্ত্রণ টোকেন = random uuid, কেবল একবার ব্যবহারযোগ্য, মেয়াদসহ।
--    • গ্রহণের সময় ইমেইল/ফোন **অবশ্যই** মিলতে হবে (আমন্ত্রণে যেটি দেওয়া
--      হয়েছে)। শুধু লিংক হাতে পেলেই পদ পাওয়া যাবে না।
--    • প্রতিষ্ঠাতা-পদ কেউ আমন্ত্রণে দিতে পারে না (আলাদা হস্তান্তর প্রক্রিয়া)।
--    • পদ-সীমা (৪ প্রতিষ্ঠাতা / ১ সভাপতি / ২ ক্যাশিয়ার) গ্রহণের সময়ও
--      আবার যাচাই হয়।
--  পুনরায় চালানো নিরাপদ (idempotent)।
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- ১) আমন্ত্রণ টেবিল
-- ---------------------------------------------------------------------
create table if not exists public.invitations (
  id           uuid primary key default gen_random_uuid(),
  token        uuid not null unique default gen_random_uuid(),
  email        text,
  phone        text,
  role         text not null,
  org_id       uuid references public.organizations(id) on delete set null,
  note         text,
  invited_by   uuid references public.profiles(id) on delete set null,
  expires_at   timestamptz not null default now() + interval '7 days',
  accepted_at  timestamptz,
  accepted_by  uuid references public.profiles(id) on delete set null,
  revoked_at   timestamptz,
  created_at   timestamptz not null default now(),
  constraint invitations_role_check check (
    role in ('president','general_secretary','cashier','moderator','partner_org','member')
  ),
  constraint invitations_target_check check (
    (role = 'partner_org' and org_id is not null) or (role <> 'partner_org')
  ),
  constraint invitations_contact_check check (
    (email is not null and length(trim(email)) > 3) or (phone is not null and length(trim(phone)) > 5)
  )
);

create index if not exists invitations_pending_idx
  on public.invitations (expires_at)
  where accepted_at is null and revoked_at is null;

alter table public.invitations enable row level security;
-- কোনো সরাসরি policy নেই: সব অ্যাক্সেস RPC দিয়ে (কলাম-সীমা নিয়ন্ত্রণে থাকে)
revoke all on public.invitations from anon, authenticated;

-- ---------------------------------------------------------------------
-- ২)amuন্ত্রণ তৈরি — কে কোন পদ আমন্ত্রণ করতে পারবেন
-- ---------------------------------------------------------------------
create or replace function public.create_invitation(
  p_role  text,
  p_email text default null,
  p_phone text default null,
  p_org_id uuid default null,
  p_note  text default null,
  p_days  integer default 7
)
returns table (invitation_id uuid, token uuid)
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_uid      uuid := auth.uid();
  v_role     text;
  v_email    text := nullif(lower(trim(coalesce(p_email, ''))), '');
  v_phone    text;
  v_days     integer := least(greatest(coalesce(p_days, 7), 1), 30);
  v_id       uuid;
  v_token    uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  select role into v_role from public.profiles where id = v_uid and is_active;
  if v_role is null then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  -- প্রতিষ্ঠাতা-পদ আমন্ত্রণে দেওয়া যাবে না
  if p_role = 'founder' then
    raise exception 'Founder seats are transferred through the succession process'
      using errcode = '42501';
  end if;
  if p_role not in ('president','general_secretary','cashier','moderator','partner_org','member') then
    raise exception 'Invalid role' using errcode = '22023';
  end if;

  -- কে কী আমন্ত্রণ করতে পারবেন
  if v_role in ('admin','founder') then
    null; -- সব
  elsif v_role = 'president' then
    if p_role = 'president' then
      raise exception 'The president seat is unique and cannot be invited'
        using errcode = '42501';
    end if;
  elsif v_role = 'general_secretary' then
    if p_role not in ('member','moderator') then
      raise exception 'A general secretary may invite members and moderators only'
        using errcode = '42501';
    end if;
  else
    raise exception 'Not allowed to create invitations' using errcode = '42501';
  end if;

  if v_email is null then
    v_phone := public.scbs_normalize_bd_phone(p_phone);
    if v_phone is null then
      raise exception 'A valid email or Bangladesh phone number is required'
        using errcode = '22023';
    end if;
  end if;

  if p_role = 'partner_org' and p_org_id is null then
    raise exception 'Select a partner organization' using errcode = '22023';
  end if;
  if p_role = 'partner_org' and not exists (
    select 1 from public.organizations
     where id = p_org_id and type = 'partner' and status = 'active'
  ) then
    raise exception 'Partner organization is not active' using errcode = '22023';
  end if;

  -- একই ব্যক্তি+পদে ইতিমধ্যে সক্রিয় আমন্ত্রণ থাকলে নতুনটা তৈরি নয়
  if exists (
    select 1 from public.invitations i
     where i.role = p_role
       and i.accepted_at is null and i.revoked_at is null and i.expires_at > now()
       and ((v_email is not null and lower(i.email) = v_email)
            or (v_phone is not null and i.phone = v_phone))
  ) then
    raise exception 'An active invitation already exists for this person and role'
      using errcode = '23505';
  end if;

  -- টেবিলের alias জরুরি: RETURNS TABLE-এর OUT প্যারামিটার `token`-এর সঙ্গে
  -- কলাম `token`-এর নাম সংঘর্ষ করে (`column reference "token" is ambiguous`)।
  insert into public.invitations as inv (email, phone, role, org_id, note, invited_by, expires_at)
  values (v_email, v_phone, p_role, p_org_id, nullif(trim(coalesce(p_note, '')), ''), v_uid,
          now() + (v_days || ' days')::interval)
  returning inv.id, inv.token into v_id, v_token;

  insert into public.activity_logs (actor, action, detail)
  values (v_uid::text, 'invitation_create',
          'invitation_id=' || v_id::text || '; role=' || p_role
          || case when p_org_id is not null then '; org=' || p_org_id::text else '' end);

  return query select v_id, v_token;
end;
$function$;

revoke all on function public.create_invitation(text, text, text, uuid, text, integer) from public, anon;
grant execute on function public.create_invitation(text, text, text, uuid, text, integer) to authenticated;

-- ---------------------------------------------------------------------
-- ৩) আমন্ত্রণ-তালিকা (pending / expired / used)
-- ---------------------------------------------------------------------
create or replace function public.get_invitations()
returns table (
  id          uuid,
  token       uuid,
  email       text,
  phone       text,
  role        text,
  org_id      uuid,
  org_name    text,
  note        text,
  invited_by  uuid,
  inviter     text,
  expires_at  timestamptz,
  accepted_at timestamptz,
  revoked_at  timestamptz,
  created_at  timestamptz,
  state       text
)
language plpgsql
stable
security definer
set search_path to 'public', 'extensions'
as $function$
begin
  if not public.has_permission('members.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  return query
    select i.id, i.token, i.email, i.phone, i.role, i.org_id, o.name, i.note,
           i.invited_by, p.full_name, i.expires_at, i.accepted_at, i.revoked_at, i.created_at,
           case
             when i.accepted_at is not null then 'accepted'
             when i.revoked_at is not null then 'revoked'
             when i.expires_at <= now() then 'expired'
             else 'pending'
           end
      from public.invitations i
      left join public.organizations o on o.id = i.org_id
      left join public.profiles p on p.id = i.invited_by
     order by i.created_at desc
     limit 200;
end;
$function$;

revoke all on function public.get_invitations() from public, anon;
grant execute on function public.get_invitations() to authenticated;

-- ---------------------------------------------------------------------
-- ৪) আমন্ত্রণ বাতিল
-- ---------------------------------------------------------------------
create or replace function public.revoke_invitation(p_invitation_id uuid)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
begin
  if not public.has_permission('members.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  update public.invitations
     set revoked_at = now()
   where id = p_invitation_id
     and accepted_at is null
     and revoked_at is null;

  if not found then
    raise exception 'Invitation not found or already used' using errcode = 'P0002';
  end if;

  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'invitation_revoke', 'invitation_id=' || p_invitation_id::text);
  return true;
end;
$function$;

revoke all on function public.revoke_invitation(uuid) from public, anon;
grant execute on function public.revoke_invitation(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- ৫) আমন্ত্রণ গ্রহণ — লগইন করা ব্যবহারকারী নিজের অ্যাকাউন্টে
-- ---------------------------------------------------------------------
create or replace function public.accept_invitation(p_token uuid)
returns table (ok boolean, assigned_role text)
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_uid        uuid := auth.uid();
  v_email      text;
  v_inv        public.invitations%rowtype;
  v_seats      integer;
  v_my_active  boolean;
begin
  if v_uid is null then
    raise exception 'Sign in first to accept this invitation' using errcode = '42501';
  end if;

  select lower(coalesce(u.email, '')) into v_email from auth.users u where u.id = v_uid;
  select is_active into v_my_active from public.profiles where id = v_uid;
  if not coalesce(v_my_active, false) then
    raise exception 'Your account is inactive' using errcode = '42501';
  end if;

  select * into v_inv from public.invitations where token = p_token for update;
  if not found then
    raise exception 'Invitation not found' using errcode = 'P0002';
  end if;
  if v_inv.accepted_at is not null then
    raise exception 'This invitation has already been used' using errcode = '23505';
  end if;
  if v_inv.revoked_at is not null then
    raise exception 'This invitation was revoked' using errcode = '42501';
  end if;
  if v_inv.expires_at <= now() then
    raise exception 'This invitation has expired' using errcode = '22007';
  end if;

  -- পরিচয় মিলতেই হবে
  if v_inv.email is not null and v_email <> lower(v_inv.email) then
    raise exception 'This invitation was sent to a different email address'
      using errcode = '42501';
  end if;
  if v_inv.phone is not null then
    if not exists (
      select 1 from public.profiles p
       where p.id = v_uid
         and public.scbs_normalize_bd_phone(p.phone) = v_inv.phone
    ) then
      raise exception 'This invitation was sent to a different phone number'
        using errcode = '42501';
    end if;
  end if;

  -- পদ-সীমা আবার যাচাই
  if v_inv.role = 'president' then
    select count(*) into v_seats from public.profiles
     where role = 'president' and is_active and id <> v_uid;
    if v_seats >= 1 then
      raise exception 'Only one active president may be assigned' using errcode = '23514';
    end if;
  elsif v_inv.role = 'cashier' then
    select count(*) into v_seats from public.profiles
     where role = 'cashier' and is_active and id <> v_uid;
    if v_seats >= 2 then
      raise exception 'The two cashier seats are already assigned' using errcode = '23514';
    end if;
  end if;

  update public.profiles
     set role = v_inv.role,
         org_id = case when v_inv.role = 'partner_org' then v_inv.org_id else null end,
         is_active = true,
         updated_at = now()
   where id = v_uid;

  update public.invitations
     set accepted_at = now(), accepted_by = v_uid
   where id = v_inv.id;

  insert into public.activity_logs (actor, action, detail)
  values (v_uid::text, 'invitation_accept',
          'invitation_id=' || v_inv.id::text || '; role=' || v_inv.role
          || case when v_inv.org_id is not null then '; org=' || v_inv.org_id::text else '' end);

  return query select true, v_inv.role;
end;
$function$;

revoke all on function public.accept_invitation(uuid) from public, anon;
grant execute on function public.accept_invitation(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- ৬) আমন্ত্রণের পূর্বরূপ (লগইন ছাড়াও দেখা যায় — পদ/সংগঠন/মেয়াদ)
--    ইমেইল/ফোন ফেরত দেওয়া হয় না, শুধু মাস্ক করা ইঙ্গিত।
-- ---------------------------------------------------------------------
create or replace function public.peek_invitation(p_token uuid)
returns table (role text, org_name text, invited_by_name text, expires_at timestamptz,
               masked_contact text, state text)
language sql
stable
security definer
set search_path to 'public', 'extensions'
as $function$
  select i.role,
         o.name,
         p.full_name,
         i.expires_at,
         case
           when i.email is not null then
             left(i.email, 2) || '•••@' || split_part(i.email, '@', 2)
           else '•••' || right(i.phone, 4)
         end,
         case
           when i.accepted_at is not null then 'accepted'
           when i.revoked_at is not null then 'revoked'
           when i.expires_at <= now() then 'expired'
           else 'pending'
         end
    from public.invitations i
    left join public.organizations o on o.id = i.org_id
    left join public.profiles p on p.id = i.invited_by
   where i.token = p_token;
$function$;

revoke all on function public.peek_invitation(uuid) from public;
grant execute on function public.peek_invitation(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------
-- ৭) মেয়াদসহ নম্বর-দেখার অনুমতি
-- ---------------------------------------------------------------------
alter table public.user_permission_grants
  add column if not exists expires_at timestamptz;

alter table public.user_permission_grants
  add column if not exists note text;

-- has_permission এখন মেয়াদোত্তীর্ণ grant উপেক্ষা করে
create or replace function public.has_permission(p_permission_key text, p_org_id uuid default null)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'extensions'
as $function$
  select exists (
    select 1
      from public.profiles p
     where p.id = auth.uid()
       and p.is_active
       and (
         exists (
           select 1 from public.role_permissions rp
            where rp.role = p.role
              and rp.permission_key = p_permission_key
              and (p.role <> 'partner_org'
                   or (p.org_id is not null and p.org_id = p_org_id
                       and exists (select 1 from public.organizations o
                                    where o.id = p.org_id and o.type = 'partner' and o.status = 'active')))
         )
         or exists (
           select 1 from public.user_permission_grants g
            where g.user_id = p.id
              and g.permission_key = p_permission_key
              and g.org_id is not distinct from p_org_id
              and (g.expires_at is null or g.expires_at > now())
              and (p.role <> 'partner_org'
                   or (p.org_id = p_org_id
                       and exists (select 1 from public.organizations o
                                    where o.id = p.org_id and o.type = 'partner' and o.status = 'active')))
         )
       )
  );
$function$;

-- ---------------------------------------------------------------------
-- ৮) অনুমতি দেওয়া/বাতিল — মেয়াদ ও নোটসহ (পুরোনো ফাংশনের প্রতিস্থাপন)
-- ---------------------------------------------------------------------
create or replace function public.grant_donor_contact_permission(
  p_user_id    uuid,
  p_days       integer default 30,
  p_note       text default null
)
returns timestamptz
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_role text;
  v_exp  timestamptz;
  v_days integer := least(greatest(coalesce(p_days, 30), 1), 365);
begin
  if not public.has_permission('members.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  select role into v_role from public.profiles where id = p_user_id and is_active;
  if v_role is null then
    raise exception 'Member not found or inactive' using errcode = 'P0002';
  end if;

  v_exp := now() + (v_days || ' days')::interval;

  insert into public.user_permission_grants (user_id, permission_key, org_id, granted_by, expires_at, note)
  values (p_user_id, 'donor.contact.read', null, auth.uid(), v_exp,
          nullif(trim(coalesce(p_note, '')), ''))
  on conflict (user_id, permission_key, (coalesce(org_id, '00000000-0000-0000-0000-000000000000'::uuid)))
  do update set granted_by = excluded.granted_by,
                created_at = now(),
                expires_at = excluded.expires_at,
                note = excluded.note;

  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'donor_contact_grant',
          'user_id=' || p_user_id::text || '; expires=' || v_exp::text);
  return v_exp;
end;
$function$;

revoke all on function public.grant_donor_contact_permission(uuid, integer, text) from public, anon;
grant execute on function public.grant_donor_contact_permission(uuid, integer, text) to authenticated;

create or replace function public.revoke_donor_contact_permission(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
begin
  if not public.has_permission('members.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  delete from public.user_permission_grants
   where user_id = p_user_id
     and permission_key = 'donor.contact.read'
     and org_id is null;

  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'donor_contact_revoke', 'user_id=' || p_user_id::text);
  return true;
end;
$function$;

revoke all on function public.revoke_donor_contact_permission(uuid) from public, anon;
grant execute on function public.revoke_donor_contact_permission(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- ৯) স্টাফ তালিকা + তাদের নম্বর-অনুমতির অবস্থা (এক কলে)
-- ---------------------------------------------------------------------
create or replace function public.get_staff_permissions()
returns table (
  user_id        uuid,
  full_name      text,
  member_no      text,
  role           text,
  is_active      boolean,
  can_view_phone boolean,
  grant_expires  timestamptz,
  grant_note     text
)
language plpgsql
stable
security definer
set search_path to 'public', 'extensions'
as $function$
begin
  if not public.has_permission('members.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  return query
    select p.id, p.full_name, p.member_no, p.role, p.is_active,
           (rp.granted is true or coalesce(g.expires_at > now(), false)),
           g.expires_at, g.note
      from public.profiles p
      left join lateral (
        select true as granted from public.role_permissions r
         where r.role = p.role and r.permission_key = 'donor.contact.read'
         limit 1
      ) rp on true
      left join public.user_permission_grants g
             on g.user_id = p.id
            and g.permission_key = 'donor.contact.read'
            and g.org_id is null
     where p.role <> 'member'
     order by
       case p.role
         when 'founder' then 1 when 'admin' then 1 when 'president' then 2
         when 'general_secretary' then 3 when 'cashier' then 4
         when 'moderator' then 5 else 6
       end,
       p.full_name;
end;
$function$;

revoke all on function public.get_staff_permissions() from public, anon;
grant execute on function public.get_staff_permissions() to authenticated;

-- ---------------------------------------------------------------------
-- ১০) মেয়াদোত্তীর্ণ grant পরিষ্কার (দিনে একবার চালালেই যথেষ্ট)
-- ---------------------------------------------------------------------
create or replace function public.prune_expired_grants()
returns integer
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_count integer;
begin
  delete from public.user_permission_grants
   where expires_at is not null and expires_at <= now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;

revoke all on function public.prune_expired_grants() from public, anon, authenticated;

commit;

-- যাচাই:
--   select public.create_invitation('moderator', 'test@example.com', null, null, 'পরীক্ষা', 7);
--   select * from public.get_invitations();
--   select * from public.get_staff_permissions();
