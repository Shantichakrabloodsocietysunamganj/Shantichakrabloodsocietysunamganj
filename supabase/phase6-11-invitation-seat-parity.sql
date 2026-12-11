-- =====================================================================
--  ধাপ ৬.১১ — আমন্ত্রণ গ্রহণেও সব আসনের সীমা মানা
--
--  সমস্যা: `accept_invitation()` চারটি আসনের মধ্যে মাত্র দুটি গুনত —
--  সভাপতি ও ক্যাশিয়ার। সাধারণ সম্পাদকের পরীক্ষাটি বাদ পড়েছিল। কিন্তু
--  `create_invitation()` একজন প্রতিষ্ঠাতাকে `general_secretary` আমন্ত্রণ
--  পাঠাতে দেয়, আর `set_member_status()` পুনরায় সক্রিয় করার সময় ওই
--  আসনটি গুনে। ফলে একমাত্র পথ — আমন্ত্রণ গ্রহণ — দিয়ে দ্বিতীয় সাধারণ
--  সম্পাদক তৈরি হয়ে যেত। মেপে দেখা গেছে: দুইটি আমন্ত্রণ, দুইটিই
--  `ok = true`, সক্রিয় সাধারণ সম্পাদক = ২।
--
--  সমাধান: `accept_invitation()`-এ প্রতিষ্ঠাতা ও সাধারণ সম্পাদকের শর্ত
--  যোগ করা। প্রতিষ্ঠাতা-amন্ত্রণ সাধারণত `create_invitation()`-ই আটকায়,
--  তবু সীমাটি এখানেও থাকা উচিত — নিয়ম এক জায়গায় অসম্পূর্ণ থাকলে অন্য
--  পথ দিয়েই ফাঁক থেকে যায়।
--
--  ⚠️ সীমা গোনা হয় **সক্রিয়** সারিতে, নিজের সারি বাদ দিয়ে — ঠিক যেমন
--  `set_member_status()` করে। নিষ্ক্রিয় সাধারণ সম্পাদক আসনটি ছেড়ে দেন,
--  নিষ্ক্রিয় প্রতিষ্ঠাতা আসনটি ধরে রাখেন (পৃথক নিয়ম, §১২-এ যাচাইকৃত)।
-- =====================================================================

create or replace function public.accept_invitation(p_token uuid)
returns table(ok boolean, assigned_role text)
language plpgsql
security definer
set search_path to 'public', 'extensions'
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
  if not found then
    raise exception 'Invitation not found' using errcode='P0002';
  end if;
  if v_inv.accepted_at is not null then
    raise exception 'This invitation has already been used' using errcode='23505';
  end if;
  if v_inv.revoked_at is not null then
    raise exception 'This invitation was revoked' using errcode='42501';
  end if;
  if v_inv.expires_at <= now() then
    raise exception 'This invitation has expired' using errcode='22007';
  end if;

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

  -- ---- পদ-সীমা: চারটি আসনই, `set_member_status()`-এর সঙ্গে মিল রেখে ----
  -- একই লক নেওয়া হয়, নইলে দুইটি গ্রহণ একসাথে চললে দুজনেই খালি আসন দেখতে
  -- পেয়ে সীমা ভাঙতে পারে।
  perform pg_advisory_xact_lock(7941202606);

  if v_inv.role in ('admin','founder') then
    -- প্রতিষ্ঠাতা: নিষ্ক্রিয় সদস্যও আসনটি ধরে রাখেন, তাই is_active ছাঁকা হয় না
    select count(*) into v_seats
      from public.profiles
     where role in ('admin','founder') and id <> v_uid;
    if v_seats >= 4 then
      raise exception 'The four founder seats are already assigned' using errcode='23514';
    end if;

  elsif v_inv.role = 'president' then
    select count(*) into v_seats
      from public.profiles
     where role = 'president' and is_active and id <> v_uid;
    if v_seats >= 1 then
      raise exception 'Only one active president may be assigned' using errcode='23514';
    end if;

  elsif v_inv.role = 'general_secretary' then
    select count(*) into v_seats
      from public.profiles
     where role = 'general_secretary' and is_active and id <> v_uid;
    if v_seats >= 1 then
      raise exception 'Only one active general secretary may be assigned' using errcode='23514';
    end if;

  elsif v_inv.role = 'cashier' then
    select count(*) into v_seats
      from public.profiles
     where role = 'cashier' and is_active and id <> v_uid;
    if v_seats >= 2 then
      raise exception 'The two cashier seats are already assigned' using errcode='23514';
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

comment on function public.accept_invitation(uuid) is
  'আমন্ত্রণ গ্রহণ করে পদ দেয় — গ্রহণের সময় চারটি আসনের সীমাই আবার যাচাই হয় (suspension-নিরপেক্ষ)।';
