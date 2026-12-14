-- =====================================================================
--  PHASE 7 — founder decisions applied (2026-12-12)
--  ---------------------------------------------------------------------
--  চালানোর আগে: schema.sql → … → phase6-* সব, তারপর এই ফাইল।
--  নিরাপদে বারবার চালানো যায় (idempotent)।
--
--  প্রতিষ্ঠাতার সিদ্ধান্ত (১২ ডিসেম্বর ২০২৬) থেকে যা বদলেছে:
--   1. মডারেটর ডোনার তালিকা **এবং** ফোন নম্বর দেখতে পারবে।
--      → `donor.contact.read` ডিফল্টেই মডারেটরের; ডিফল্ট-ভিত্তিক
--        (role_permissions) অনুমতির জন্য আলাদা গ্র্যান্ট আর লাগবে না।
--   2. সদস্য নিজের ফোন নম্বর বদলাবে **অনুমোদনের মাধ্যমে** (SMS/OTP নেই)।
--   3. সাধারণ সম্পাদকের আসন-সীমা **সীমাহীন** (আগে ১ জন) — পদ বদল ও
--      আমন্ত্রণ, দুই পথেই।
--   4. চাঁদা মাসে একবার পূর্ণ — অপরিবর্তিত, এখানে কিছু বদলায় না।
--
--  ⚠️ যা বদলায় না: প্রতিষ্ঠাতার ৪ আসন, সভাপতির ১ আসন, ক্যাশিয়ারের ২ আসন।
--     প্রতিষ্ঠাতা-সিটের সুরক্ষা ও succession নিয়ম অপরিবর্তিত।
-- =====================================================================

-- ---------------------------------------------------------------------
-- ১) মডারেটরের ডোনার-ফোন অনুমতি (ডিফল্ট)
-- ---------------------------------------------------------------------
-- `set_donor_contact_permission()` আগে শুধু *অতিরিক্ত* গ্র্যান্ট দিত। এখন
-- মডারেটরের জন্য এটি ডিফল্ট অনুমতি, তাই ওই ফাংশনটি শুধু ডিফল্ট থেকে
-- **বাদ** দিতে পারবে (কেউ চাইলে নির্দিষ্ট মডারেটরের ফোন-অ্যাক্সেস বন্ধ
-- করতে পারবেন)। বাস্তব সীমা এখনো `has_permission()`-এ, RLS/UI-তে নয়।
insert into public.role_permissions (role, permission_key)
values ('moderator', 'donor.contact.read')
on conflict (role, permission_key) do nothing;

-- পাবলিক/অননুমোদিত কেউ যেন এই অনুমতি না পায় — নিশ্চিত করা।
delete from public.role_permissions
where permission_key = 'donor.contact.read'
  and role not in ('admin','founder','president','general_secretary','cashier','moderator','partner_org');

-- ---------------------------------------------------------------------
-- ২) সাধারণ সম্পাদকের আসন-সীমা: ১ → সীমাহীন
-- ---------------------------------------------------------------------
-- দুই জায়গায় দৃঢ় করা ছিল: `set_member_role_scoped()` (দল বদল) এবং
-- `accept_invitation()` (আমন্ত্রণ গ্রহণ)। দুইটিই পুনরায় সংজ্ঞায়িত করা
-- হচ্ছে — শুধু ওই `elsif` শাখাটি বাদ দিয়ে। প্রতিষ্ঠাতা/সভাপতি/ক্যাশিয়ার
-- শাখা হুবহু আগের মতোই রাখা হয়েছে, যাতে সীমা না বদলায়।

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
  -- ⚠️ লাইভ (phase4) সংস্করণের সাথে হুবহু মিল: চেকটি capability-ভিত্তিক
  --    (`members.manage`), রোল-তালিকা নয়। ভিন্ন চেক বসালে হয় অনুমতি
  --    বেড়ে যায়, নাহয় বৈধ প্রশাসক আটকে যায়।
  if not public.has_permission('members.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  select role into v_actor_role
  from public.profiles where id = auth.uid() and is_active;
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
  elsif p_new_role = 'cashier' then
    select count(*) into v_count from public.profiles
    where id <> p_target and is_active and role = 'cashier';
    if v_count >= 2 then
      raise exception 'The two cashier seats are already assigned' using errcode = '23514';
    end if;
  end if;
  -- সাধারণ সম্পাদক: সীমাহীন (প্রতিষ্ঠাতার সিদ্ধান্ত, ২০২৬-১২-১২)

  update public.profiles
  set role = p_new_role,
      org_id = case when p_new_role = 'partner_org' then p_org_id else null end,
      updated_at = now()
  where id = p_target;
  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'set_member_role',
          'target=' || p_target::text || '; new_role=' || p_new_role
          || '; old_role=' || coalesce(v_old_role, ''));
  return true;
end;
$$;

revoke all on function public.set_member_role_scoped(uuid, text, uuid) from public, anon;
grant execute on function public.set_member_role_scoped(uuid, text, uuid) to authenticated;
-- পুরোনো সংস্করণের সিগনেচারও ঠিক থাকে (কিছু জায়গায় এখনো ডাকা হয়)
revoke all on function public.set_member_role(uuid, text) from public, anon;
grant execute on function public.set_member_role(uuid, text) to authenticated;

-- `set_member_status()`-এর পুনরায় সক্রিয় করার শাখাতেও সাধারণ সম্পাদকের
-- সীমা ছিল; সেটিও বাদ। বাকি অংশ অপরিবর্তিত।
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
  -- লাইভের মতো capability-চেক (রোল-তালিকা নয়)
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
    elsif v_role = 'cashier' then
      select count(*) into v_count from public.profiles
      where id <> p_target and is_active and role = 'cashier';
      if v_count >= 2 then raise exception 'The two cashier seats are already assigned' using errcode = '23514'; end if;
    end if;
    -- সাধারণ সম্পাদক: সীমাহীন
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

revoke all on function public.set_member_status(uuid, boolean, boolean) from public, anon;
grant execute on function public.set_member_status(uuid, boolean, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- ৩) ফোন নম্বর পরিবর্তন — অনুমোদনের মাধ্যমে (SMS/OTP নয়)
-- ---------------------------------------------------------------------
-- সদস্য আবেদন করবেন → প্রতিষ্ঠাতা/সভাপতি অনুমোদন দেবেন। অনুমোদনের মুহূর্তেই
-- নম্বর বদলে যাবে (atomic), আর প্রতিটি ধাপ activity_logs-এ থাকবে।
--
-- নিরাপত্তার শর্ত:
--   • নিজের জন্য ছাড়া কেউ আবেদন করতে পারবে না
--   • একসাথে একটির বেশি pending আবেদন নয়
--   • নম্বর অবশ্যই বৈধ বাংলাদেশি ফোন হতে হবে (`scbs_normalize_bd_phone`)
--   • শুধু প্রতিষ্ঠাতা/সভাপতি অনুমোদন বা প্রত্যাখ্যান করতে পারবেন
--   • সিদ্ধান্ত একবারই — পুনরায় অনুমোদন দিলে ব্যর্থ হয়

create or replace function public.request_phone_change(p_phone text)
returns uuid
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_clean text := public.scbs_normalize_bd_phone(p_phone);
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = v_uid and is_active) then
    raise exception 'Active profile not found' using errcode = 'P0002';
  end if;
  if v_clean is null then
    raise exception 'Enter a valid Bangladesh mobile number' using errcode = '22023';
  end if;
  if v_clean = (select phone from public.profiles where id = v_uid) then
    raise exception 'This is already your current number' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.approval_requests
    where requested_by = v_uid and request_type = 'phone_change' and status = 'pending'
  ) then
    raise exception 'A phone change request is already pending' using errcode = '23505';
  end if;

  -- অর্ধ-সম্পূর্ণ বা অসংগত request_type থাকলে সেটিও আটকাবে
  insert into public.approval_requests (requested_by, request_type, payload)
  values (v_uid, 'phone_change', jsonb_build_object('phone', v_clean))
  returning id into v_id;

  insert into public.activity_logs (actor, action, detail)
  values (v_uid::text, 'phone_change_requested', 'request_id=' || v_id::text);
  return v_id;
end;
$$;

revoke all on function public.request_phone_change(text) from public, anon;
grant execute on function public.request_phone_change(text) to authenticated;

create or replace function public.review_phone_change(
  p_request_id uuid,
  p_approve boolean,
  p_note text default null
) returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_actor text;
  v_req public.approval_requests%rowtype;
  v_clean text;
begin
  select role into v_actor
  from public.profiles where id = auth.uid() and is_active;
  if v_actor is null or v_actor not in ('admin','founder','president') then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(7941202607);
  select * into v_req from public.approval_requests where id = p_request_id for update;
  if v_req.id is null then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;
  if v_req.request_type <> 'phone_change' then
    raise exception 'Not a phone change request' using errcode = '22023';
  end if;
  if v_req.status <> 'pending' then
    raise exception 'This request was already reviewed' using errcode = '23514';
  end if;

  if p_approve then
    v_clean := public.scbs_normalize_bd_phone(v_req.payload->>'phone');
    if v_clean is null then
      raise exception 'Stored phone number is invalid' using errcode = '22023';
    end if;
    -- একই সময়ে অন্য কেউ ওই নম্বর ব্যবহার করছে কি না — সতর্কবার্তা নয়, বাধা
    if exists (
      select 1 from public.profiles
      where phone = v_clean and id <> v_req.requested_by
    ) then
      raise exception 'This number is already registered to another account' using errcode = '23505';
    end if;

    update public.profiles
       set phone = v_clean, updated_at = now()
     where id = v_req.requested_by and is_active;
    if not found then
      raise exception 'Member account is not active' using errcode = 'P0002';
    end if;
    update public.donors
       set phone = v_clean
     where user_id = v_req.requested_by and deleted_at is null;
  end if;

  update public.approval_requests
     set status = case when p_approve then 'approved' else 'rejected' end,
         reviewed_by = auth.uid(),
         review_note = nullif(trim(coalesce(p_note, '')), ''),
         reviewed_at = now()
   where id = p_request_id;

  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'phone_change_reviewed',
          'request_id=' || p_request_id::text || '; approved=' || p_approve::text);
  return true;
end;
$$;

revoke all on function public.review_phone_change(uuid, boolean, text) from public, anon;
grant execute on function public.review_phone_change(uuid, boolean, text) to authenticated;

-- পুরোনো OTP-ভিত্তিক ফাংশন আর ব্যবহার হবে না। ভুল করে কেউ ডাকলে যেন
-- ফাঁকা সাফল্য না পায় — স্পষ্ট বার্তা দিয়ে বন্ধ।
create or replace function public.update_my_profile_phone(p_phone text)
returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
begin
  raise exception
    'Self-service phone change is disabled. Use request_phone_change() and wait for approval.'
    using errcode = '42501';
end;
$$;

-- ---------------------------------------------------------------------
-- ৪) অনুরোধ তৈরির অনুমতি — শুধু স্টাফ নয়, সাধারণ সদস্যও
-- ---------------------------------------------------------------------
-- ⚠️ লাইভ নীতি ছিল `is_staff() and requested_by = auth.uid()`। ফলে সাধারণ
--    সদস্য (member) কখনোই নিজের ফোন-পরিবর্তনের অনুরোধ তৈরি করতে পারতেন না।
--    শুধু ওই একটি ক্ষেত্রে অনুমতি যোগ করা হচ্ছে — না হলে অন্য কেউ ইচ্ছেমতো
--    অনুরোধ ঢুকিয়ে দিতে পারবে।
alter table public.approval_requests enable row level security;

drop policy if exists "Staff approval request" on public.approval_requests;
create policy "Staff approval request" on public.approval_requests
  for insert with check (public.is_staff() and requested_by = auth.uid());

drop policy if exists "Own phone change request" on public.approval_requests;
create policy "Own phone change request" on public.approval_requests
  for insert with check (request_type = 'phone_change' and requested_by = auth.uid());

grant select, insert on public.approval_requests to authenticated;

-- ---------------------------------------------------------------------
-- ৫) পুরোনো কাউন্টার-ফাংশন canonical নিয়মে আনা
-- ---------------------------------------------------------------------
-- `get_blood_group_counts()` ও `get_available_blood_group_counts()` ছিল
-- security definer এবং anon-এর জন্য খোলা, কিন্তু এদের কোনো org-filter ছিল
-- না — অর্থাৎ কোনো পার্টনার-সংস্থার দাতা যোগ হলেই তার সংখ্যা পাবলিক মোটে
-- চলে আসত। `get_donor_group_overview()` সঠিকভাবে `org_id is null` দেখে।
-- এখন তিনটি একই নিয়ম মানে; পুরোনো দুইটি deprecated (কিন্তু ভাঙা নয়)।
comment on function public.get_donor_group_overview() is
  'Canonical public donor aggregate: approved, not deleted, org_id IS NULL (own-org donors only).';

create or replace function public.get_blood_group_counts()
returns table (blood_group text, donor_count bigint)
language sql stable security definer set search_path = public, extensions as $$
  select d.blood_group, count(*)::bigint
    from public.donors d
   where d.approved and d.deleted_at is null and d.org_id is null
   group by d.blood_group;
$$;

create or replace function public.get_available_blood_group_counts()
returns table (blood_group text, donor_count bigint)
language sql stable security definer set search_path = public, extensions as $$
  select d.blood_group, count(*)::bigint
    from public.donors d
   where d.approved and d.is_available and d.deleted_at is null and d.org_id is null
   group by d.blood_group;
$$;

comment on function public.get_blood_group_counts() is
  'DEPRECATED 2026-12-12: use get_donor_group_overview(). Totals now match it (partner-org donors excluded).';
comment on function public.get_available_blood_group_counts() is
  'DEPRECATED 2026-12-12: use get_donor_group_overview().available_count. Partner-org donors excluded.';

-- ---------------------------------------------------------------------
-- ৫-ক) আমন্ত্রণের পথেও সাধারণ সম্পাদকের সীমা বাদ
-- ---------------------------------------------------------------------
-- ⚠️ সাধারণ সম্পাদকের ১-আসন সীমা **দুই জায়গায়** ছিল: `set_member_role_scoped()`
--    আর `accept_invitation()`। উপরে শুধু প্রথমটির কথা বলা হয়েছিল; লাইভ
--    ফাংশনটি পড়ে দেখা গেল দ্বিতীয়টিতেও ওই শাখাটি আছে — অর্থাৎ দুইজন
--    সাধারণ সম্পাদককে আমন্ত্রণ পাঠালে দ্বিতীয়টি "Only one active general
--    secretary may be assigned" বলে ব্যর্থ হতো। এখন বাদ।
--
-- প্রতিষ্ঠাতা ৪ / সভাপতি ১ / ক্যাশিয়ার ২ — তিনটিই অপরিবর্তিত।
create or replace function public.accept_invitation(p_token uuid)
returns table(ok boolean, assigned_role text)
language plpgsql security definer set search_path to 'public', 'extensions'
as $function$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_inv public.invitations%rowtype;
  v_seats integer;
  v_my_active boolean;
begin
  if v_uid is null then
    raise exception 'Sign in first to accept this invitation' using errcode='42501';
  end if;
  select lower(coalesce(u.email,'')) into v_email from auth.users u where u.id = v_uid;
  select is_active into v_my_active from public.profiles where id = v_uid;
  if not coalesce(v_my_active,false) then
    raise exception 'Your account is inactive' using errcode='42501';
  end if;

  select * into v_inv from public.invitations where token = p_token for update;
  if not found then raise exception 'Invitation not found' using errcode='P0002'; end if;
  if v_inv.accepted_at is not null then raise exception 'This invitation has already been used' using errcode='23505'; end if;
  if v_inv.revoked_at is not null then raise exception 'This invitation was revoked' using errcode='42501'; end if;
  if v_inv.expires_at <= now() then raise exception 'This invitation has expired' using errcode='22007'; end if;

  if v_inv.email is not null and v_email <> lower(v_inv.email) then
    raise exception 'This invitation was sent to a different email address' using errcode='42501';
  end if;
  if v_inv.phone is not null then
    if not exists (
      select 1 from public.profiles p
       where p.id = v_uid
         and public.scbs_normalize_bd_phone(p.phone) = v_inv.phone
    ) then
      raise exception 'This invitation was sent to a different phone number' using errcode='42501';
    end if;
  end if;

  perform pg_advisory_xact_lock(7941202606);

  if v_inv.role in ('admin','founder') then
    select count(*) into v_seats from public.profiles
     where role in ('admin','founder') and id <> v_uid;
    if v_seats >= 4 then
      raise exception 'The four founder seats are already assigned' using errcode='23514';
    end if;
  elsif v_inv.role = 'president' then
    select count(*) into v_seats from public.profiles
     where role = 'president' and is_active and id <> v_uid;
    if v_seats >= 1 then
      raise exception 'Only one active president may be assigned' using errcode='23514';
    end if;
  elsif v_inv.role = 'cashier' then
    select count(*) into v_seats from public.profiles
     where role = 'cashier' and is_active and id <> v_uid;
    if v_seats >= 2 then
      raise exception 'The two cashier seats are already assigned' using errcode='23514';
    end if;
  end if;
  -- সাধারণ সম্পাদক: সীমাহীন (প্রতিষ্ঠাতার সিদ্ধান্ত, ২০২৬-১২-১২)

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
-- ৬) চাঁদা: "মাসে একবার, পূর্ণ" — ফাঁকটা বন্ধ
-- ---------------------------------------------------------------------
-- প্রতিষ্ঠাতার সিদ্ধান্ত: চাঁদা মাসে একবার, পূর্ণ। কিন্তু `record_dues_payment()`
-- যাচাই করত শুধু `if v_rate is not null`-এর ভেতরে। যেসব মাসের জন্য
-- `dues_rate_history`-তে সারি ছিল না (যেমন ২০২৬-এর জানুয়ারি) সেখানে
-- `v_rate` null → **কোনো যাচাইই হতো না**, আর ৫০ টাকার মাসে ১০ টাকা
-- জমাও হয়ে যেত। লাইভে rollback-করা transaction-এ প্রমাণ করা হয়েছে
-- (৳10 accepted)। এখন:
--   • হার না থাকলে চলতি মাসের হার, নাহয় `site_settings`-এর হার ধরা হয়
--   • তিনটিই না থাকলে জমা আটকে দেওয়া হয় (যাচাই এড়ানোর বদলে)
--   • P_amount অবশ্যই প্রত্যাশিত হারের সমান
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
  v_fallback numeric;
  v_expected numeric;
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
  if v_rate is null then
    v_fallback := public.get_monthly_dues_rate(date_trunc('month', current_date)::date);
    if v_fallback is null then
      select s.monthly_dues_amount into v_fallback from public.site_settings s where s.id = 1;
    end if;
  end if;

  v_expected := coalesce(v_rate, v_fallback);
  if v_expected is null or v_expected <= 0 then
    raise exception
      'Dues amount is not set for %-%: set the monthly rate before recording dues',
      p_year, lpad(p_month::text, 2, '0')
      using errcode = '22023';
  end if;
  if p_amount <> v_expected then
    raise exception
      'Dues must be paid in full: expected %, got %', v_expected, p_amount
      using errcode = '22023';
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
revoke all on function public.record_dues_payment(uuid, integer, integer, numeric, date, text, text) from public, anon;
grant execute on function public.record_dues_payment(uuid, integer, integer, numeric, date, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- ৭) একজন সদস্য = একটি সক্রিয় দাতা-সারি
-- ---------------------------------------------------------------------
-- `/become-donor` ফর্মটি প্রতিবার নতুন সারি `insert` করে, "আগে থেকেই আছে কি
-- না" দেখে না। ফলে লগইন-করা সদস্য ফর্ম দুবার জমা দিলে দুই সারি তৈরি হতো,
-- আর দাতা-সংখ্যা ফুলে যেত। লাইভে M.H.Salman-এর **তিনটি** সারি ছিল
-- (একই নম্বর ০১৮২২০৫৫৯৪৩), আর O+ গ্রুপে ৫টি সারির পেছনে ছিল কেবল ৩ জন।
--
-- আনুমানিক কতটা ফুলেছিল (ডুপ্লিকেট বাদ দেওয়ার আগে):
--   A+ ৪ সারি → ৩ জন,  O- ২ সারি → ১ জন,  O+ ৫ সারি → ৩ জন
--
-- এখানে: পুরোনো সারিটি রেখে বাকিগুলো soft-delete (ফেরানো যায়), তারপর
-- আংশিক unique index — ভবিষ্যতে দ্বিতীয় সারি ঢুকতেই পারবে না।
--
-- ⚠️ পুরোনো ডুপ্লিকেটগুলো ফিরিয়ে আনার দরকার হলে:
--    update public.donors set deleted_at = null where id = '<id>';
--    (index আটকালে আগে index-টি drop করতে হবে)
with ranked as (
  select id, row_number() over (partition by user_id order by created_at, id) rn
    from public.donors
   where user_id is not null and deleted_at is null
)
update public.donors d
   set deleted_at = now()
  from ranked r
 where d.id = r.id and r.rn > 1;

create unique index if not exists donors_one_active_per_user_idx
  on public.donors (user_id)
  where user_id is not null and deleted_at is null;

comment on index public.donors_one_active_per_user_idx is
  'একজন সদস্যের একটির বেশি সক্রিয় দাতা-সারি নয় (২০২৬-১২-১২)। ডুপ্লিকেট ফর্ম-জমা donor সংখ্যা ফুলিয়ে দিচ্ছিল।';

-- ---------------------------------------------------------------------
-- ৮) নামের দুই পাশের ফাঁকা জায়গা — ডেটাবেসেই বাদ
-- ---------------------------------------------------------------------
-- লাইভে ৬টি দাতা-সারিতে নাম ছিল `"Rahat Ahmed "`, `" k.M.Hammad Ahmed "`
-- ইত্যাদি। ফর্ম যা-ই পাঠাক, তালিকা/শংসাপত্র/সার্চে নামটা অপরিচ্ছন্ন দেখায়,
-- আর "Rahat Ahmed" দিয়ে সার্চ করলে সারিটা মেলে না।
--
-- কারণ দুই দিকেই ছিল: ফর্ম Zod-এ শুধু দৈর্ঘ্য দেখত, ট্রিম করত না; আর
-- ডেটাবেসে দাতা-সারি স্টাফ-ইমপোর্ট বা RPC-এর পথেও ঢোকে, যেখানে কোনো ফর্মই
-- নেই। তাই ফর্ম (`validation.ts`) এবং ডেটাবেস — দুই জায়গাতেই ঠিক করা হলো।
--
-- ট্রিগার তিনটি টেবিলে: donors, profiles, blood_requests। আগের সারিগুলোও
-- একবারে ট্রিম করা হচ্ছে (নিচের update)।
create or replace function public.scbs_trim_person_names()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.full_name is not null then
    new.full_name := btrim(new.full_name);
  end if;
  return new;
end;
$$;

drop trigger if exists scbs_trim_donor_name on public.donors;
create trigger scbs_trim_donor_name
  before insert or update of full_name on public.donors
  for each row execute function public.scbs_trim_person_names();

drop trigger if exists scbs_trim_profile_name on public.profiles;
create trigger scbs_trim_profile_name
  before insert or update of full_name on public.profiles
  for each row execute function public.scbs_trim_person_names();

create or replace function public.scbs_trim_request_names()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.patient_name is not null then
    new.patient_name := btrim(new.patient_name);
  end if;
  if new.contact_name is not null then
    new.contact_name := btrim(new.contact_name);
  end if;
  return new;
end;
$$;

drop trigger if exists scbs_trim_request_names on public.blood_requests;
create trigger scbs_trim_request_names
  before insert or update of patient_name, contact_name on public.blood_requests
  for each row execute function public.scbs_trim_request_names();

-- পুরোনো সারি (একবারই কাজ করে)
update public.donors set full_name = btrim(full_name)
 where full_name is not null and full_name <> btrim(full_name);
update public.profiles set full_name = btrim(full_name)
 where full_name is not null and full_name <> btrim(full_name);
update public.blood_requests
   set patient_name = btrim(patient_name),
       contact_name = btrim(contact_name)
 where (patient_name is not null and patient_name <> btrim(patient_name))
    or (contact_name is not null and contact_name <> btrim(contact_name));

-- ---------------------------------------------------------------------
-- শেষে: যাচাইয়ের জন্য মনে রাখুন
-- ---------------------------------------------------------------------
-- • moderator-এর donor.contact.read আছে কি:  select has_permission(...) as a moderator
-- • general_secretary-এর একাধিক সক্রিয় সদস্য: seat limit আর বাধা দেবে না
-- • ফোন বদল: request_phone_change() → review_phone_change()
-- • কাউন্টার: get_donor_group_overview() = get_blood_group_counts() (org_id is null)
-- • চাঁদা: হারবিহীন মাসেও আংশিক জমা আটকায় (record_dues_payment)
-- • নাম: insert/update-এ দুই পাশের ফাঁকা বাদ পড়ছে কি
--   select count(*) from public.donors where full_name <> btrim(full_name);  -- 0
