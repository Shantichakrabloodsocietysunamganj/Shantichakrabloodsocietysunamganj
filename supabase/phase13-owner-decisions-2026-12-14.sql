-- =====================================================================
-- phase13 — মালিকের সিদ্ধান্ত (১৪ ডিসেম্বর ২০২৬)  [খসড়া — প্রয়োগ হয়নি]
-- =====================================================================
-- ১. ক্যাশিয়ার = সাধারণ সম্পাদকের মতো পূর্ণ ক্ষমতা,
--    তবে রোল/সদস্য ব্যবস্থাপনা (members.manage) বাদে।
-- ২. সাধারণ সম্পাদক = members.manage পায়।
-- ৩. গার্ড: সভাপতি/সাধারণ সম্পাদক পদে নিয়োগ বা তাদের পদ থেকে সরানো
--    শুধু প্রতিষ্ঠাতা/সভাপতি করতে পারবে। (members.manage একা যথেষ্ট নয়।)
--
-- অচল/ঝুঁকিপূর্ণ নয়: শুধু role_permissions-এ নতুন সারি যোগ এবং
-- একটি function-এর CREATE OR REPLACE। কোনো টেবিল, কলাম বা বিদ্যমান
-- ডেটা বদলায় না।
--
-- এখনো নেই (আলাদা ডিজাইন দরকার): দ্বিতীয় অনুমোদন (১০,০০০ টাকার উপরে)।
--
-- প্রয়োগের আগে: BEGIN … ROLLBACK ড্রাই-রান, backup, প্রয়োগ, তারপর
-- ভূমিকাভিত্তিক নেগেটিভ টেস্ট (ক্যাশিয়ার members.manage পায় না; সা. সম্পাদক
-- সভাপতি নিয়োগ/অপসারণ করতে পারে না)।
-- =====================================================================

-- ১ ও ২: seed ---------------------------------------------------------
insert into public.role_permissions (role, permission_key)
values
  -- ক্যাশিয়ার: সা. সম্পাদকের সেটের সমান, members.manage ছাড়া
  ('cashier', 'campaigns.manage'),
  ('cashier', 'roster.manage'),
  ('cashier', 'contact.request.review'),
  ('cashier', 'content.manage'),
  ('cashier', 'donor.contact.requests.manage'),
  -- সাধারণ সম্পাদক: সদস্য/রোল ব্যবস্থাপনা
  ('general_secretary', 'members.manage')
on conflict (role, permission_key) do nothing;

-- ৩: রোল-বদলের গার্ড -----------------------------------------------
-- আগের সংজ্ঞা (১৪ ডিসেম্বর লাইভ থেকে নেওয়া) + একটি অতিরিক্ত ধাপ:
-- senior role (president / general_secretary) জড়িত থাকলে actor অবশ্যই
-- founder/admin বা president হতে হবে।
create or replace function public.set_member_role_scoped(p_target uuid, p_new_role text, p_org_id uuid default null::uuid)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare v_actor_role text; v_old_role text; v_target_active boolean; v_org_type text; v_count integer;
begin
  if not public.has_permission('members.manage', null) then raise exception 'Not authorized' using errcode='42501'; end if;
  select role into v_actor_role from public.profiles where id = auth.uid() and is_active;
  if p_target is null or p_target = auth.uid() then raise exception 'Cannot change your own role' using errcode='42501'; end if;
  if p_new_role is null or p_new_role not in ('member','moderator','cashier','general_secretary','president','founder','partner_org') then raise exception 'Invalid role' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(7941202606);
  select role, is_active into v_old_role, v_target_active from public.profiles where id = p_target for update;
  if v_old_role is null then raise exception 'Member not found' using errcode='P0002'; end if;
  if not v_target_active then raise exception 'Activate the account before assigning a role' using errcode='22023'; end if;
  if v_old_role in ('admin','founder') and p_new_role not in ('admin','founder') then raise exception 'Founder seats require the founder succession process' using errcode='42501'; end if;
  if p_new_role = 'founder' and v_actor_role not in ('admin','founder') then raise exception 'Only a founder can assign founder access' using errcode='42501'; end if;
  -- NEW (phase13): senior role-এর পরিবর্তন শুধু founder/admin বা president
  if (p_new_role in ('president','general_secretary') or v_old_role in ('president','general_secretary'))
     and v_actor_role not in ('admin','founder','president') then
    raise exception 'Only a founder or the president may change senior roles' using errcode='42501';
  end if;
  if p_new_role = 'partner_org' then
    if p_org_id is null then raise exception 'Select a partner organization' using errcode='22023'; end if;
    select type into v_org_type from public.organizations where id = p_org_id and status='active';
    if v_org_type is distinct from 'partner' then raise exception 'Active partner organization not found' using errcode='P0002'; end if;
  elsif p_org_id is not null then raise exception 'Only partner representatives may have an organization scope' using errcode='22023'; end if;
  if p_new_role in ('admin','founder') then
    select count(*) into v_count from public.profiles where id <> p_target and role in ('admin','founder');
    if v_count >= 4 then raise exception 'The four founder seats are already assigned' using errcode='23514'; end if;
  elsif p_new_role = 'president' then
    select count(*) into v_count from public.profiles where id <> p_target and is_active and role='president';
    if v_count >= 1 then raise exception 'Only one active president may be assigned' using errcode='23514'; end if;
  elsif p_new_role = 'cashier' then
    select count(*) into v_count from public.profiles where id <> p_target and is_active and role='cashier';
    if v_count >= 2 then raise exception 'The two cashier seats are already assigned' using errcode='23514'; end if;
  end if;
  update public.profiles set role = p_new_role, org_id = case when p_new_role='partner_org' then p_org_id else null end, updated_at = now() where id = p_target;
  insert into public.activity_logs (actor, action, detail) values (auth.uid()::text, 'set_member_role', 'target=' || p_target::text || '; new_role=' || p_new_role || '; old_role=' || coalesce(v_old_role,''));
  return true;
end; $function$;

-- ---------------------------------------------------------------------
-- নেগেটিভ টেস্ট (প্রয়োগের পরে, আলাদা অ্যাকাউন্টে)
--   • cashier হিসেবে: set_member_role_scoped(...) → "Not authorized"
--   • general_secretary হিসেবে: president বা general_secretary নিয়োগ → "Only a founder or the president…"
--   • general_secretary হিসেবে: member/moderator/cashier নিয়োগ → সফল
-- ---------------------------------------------------------------------
