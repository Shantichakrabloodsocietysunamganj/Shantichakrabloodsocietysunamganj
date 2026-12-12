-- =====================================================================
--  ধাপ ৭ — প্রতিষ্ঠাতার সিদ্ধান্তের রিলিজ-পরীক্ষা (Phase 7)
--
--  কী যাচাই করে (১২ ডিসেম্বর ২০২৬-এর সিদ্ধান্ত):
--    ১. মডারেটর ডোনার তালিকা **ও** ফোন দেখতে পারে; সাধারণ সদস্য পারে না।
--    ২. সাধারণ সম্পাদকের আসন সীমাহীন, কিন্তু প্রতিষ্ঠাতা ৪ / সভাপতি ১ /
--       ক্যাশিয়ার ২ — এই সীমা অটুট।
--    ৩. ফোন বদল শুধু অনুমোদনের মাধ্যমে: নিজের জন্য আবেদন চলে, দ্বিতীয়
--       আবেদন আটকায়, অনুমোদনে প্রোফাইল+দাতা দুই জায়গায় নম্বর বদলায়,
--       পুনরায় অনুমোদন ব্যর্থ হয়, আর পুরোনো self-service RPC বন্ধ।
--    ৪. পাবলিক counter তিনটি একই সংখ্যা দেয় (এবং পার্টনার-দাতা বাদ দেয়)।
--    ৫. একজন সদস্যের একটির বেশি সক্রিয় দাতা-সারি নয়, আর নামের দুই
--       পাশের ফাঁকা জায়গা ডেটাবেসে ঢুকতেই পারে না।
--
--  সব কিছু একটিই transaction-এ, শেষে `rollback` — লাইভ ডেটা ছোঁয়া হয় না।
--
--  চালান (কিছুই বদলায় না):
--    psql -v ON_ERROR_STOP=1 -f supabase/tests/phase7-founder-decisions.sql
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- প্রস্তুতি: একজন বাস্তব সদস্য বেছে নিই।
--
-- ⚠️ `profiles.id` সরাসরি `auth.users(id)`-এ Foreign Key — তাই পরীক্ষার জন্য
--    কৃত্রিম প্রোফাইল বানানো যায় না। বরং লাইভে থাকা একজন **সাধারণ সদস্য**
--    নেওয়া হয়, আর সব পরিবর্তন শেষের `rollback`-এ ফিরে যায়। আগে থেকেই
--    নিশ্চিত করা হয় যে ওই সদস্যের কোনো ফোন-আবেদন ঝুলে নেই, নইলে "দ্বিতীয়
--    আবেদন আটকায়" পরীক্ষাটি মিথ্যা কারণেই পাস করত।
-- ---------------------------------------------------------------------
do $setup$
declare
  v_member uuid;
  v_pending bigint;
begin
  select id into v_member from public.profiles
   where role = 'member' and is_active
   order by id limit 1;

  if v_member is null then
    raise exception 'phase7 suite: no active member to test with';
  end if;

  select count(*) into v_pending from public.approval_requests
   where requested_by = v_member and request_type = 'phone_change' and status = 'pending';
  if v_pending > 0 then
    raise exception 'phase7 suite: the probe member already has a pending phone request';
  end if;

  -- পরের ধাপগুলো এই আইডি ধরে চলে
  perform set_config('phase7.probe_member', v_member::text, true);
end;
$setup$;

-- ---------------------------------------------------------------------
-- ১) অনুমতি: moderator-এ donor.contact.read আছে, member/anon-এ নেই
-- ---------------------------------------------------------------------
do $test$
begin
  if not exists (
    select 1 from public.role_permissions
     where role = 'moderator' and permission_key = 'donor.contact.read'
  ) then
    raise exception 'permission: moderator lost donor.contact.read';
  end if;

  if exists (
    select 1 from public.role_permissions
     where role in ('member') and permission_key = 'donor.contact.read'
  ) then
    raise exception 'permission: a plain member was granted donor.contact.read';
  end if;

  -- প্রতিষ্ঠাতা-সীমার চিহ্ন: admin+founder একসাথে গোনা হয়
  if (select count(*) from public.profiles where role in ('admin','founder')) > 4 then
    raise exception 'permission: more than four founder seats are assigned';
  end if;
end;
$test$;

-- ---------------------------------------------------------------------
-- ২) আসন-সীমা: সাধারণ সম্পাদক সীমাহীন, কিন্তু অন্য সীমা অটুট
-- ---------------------------------------------------------------------
-- পদ বদলাতে `members.manage` লাগে, তাই প্রতিষ্ঠাতার পরিচয়ে কাজ করা হয়।
reset role;
select set_config('request.jwt.claims', json_build_object(
  'sub', (select id from public.profiles
           where role in ('admin','founder') and is_active order by id limit 1),
  'role', 'authenticated')::text, true);
-- ⚠️ ফাংশনের লেখা (text) মিলিয়ে পরীক্ষা করা যায় না: `'general_secretary'`
--    শব্দটি অনুমোদিত পদের তালিকাতেও থাকে, তাই সীমা থাকুক বা না থাকুক
--    মিলে যায়। তাই আসল আচরণ পরীক্ষা করা হয় — পদ বদলে দেখা হয় কে আটকায়।
do $test$
declare
  v_a uuid; v_b uuid; v_c uuid; v_blocked boolean;
begin
  select id into v_a from public.profiles
   where role = 'moderator' and is_active order by id limit 1;
  select id into v_b from public.profiles
   where role = 'moderator' and is_active and id <> v_a order by id limit 1;
  if v_a is null or v_b is null then
    raise exception 'seats: need two active moderators to test the general secretary';
  end if;

  -- ২-ক) দুই সাধারণ সম্পাদক — সীমা নেই, তাই দুজনই গ্রহণযোগ্য
  perform public.set_member_role_scoped(v_a, 'general_secretary');
  perform public.set_member_role_scoped(v_b, 'general_secretary');
  if (select count(*) from public.profiles where role = 'general_secretary') < 2 then
    raise exception 'seats: a second general secretary was not accepted';
  end if;

  -- ২-খ) ক্যাশিয়ার — দুজন চলবে, তৃতীয়জন আটকাবে
  -- (আগে থেকে ক্যাশিয়ার থাকলে এই ধাপটি বাদ পড়বে, নাহয় সীমা আরও কম)
  perform public.set_member_role_scoped(v_a, 'cashier');
  perform public.set_member_role_scoped(v_b, 'cashier');
  select id into v_c from public.profiles
   where role = 'member' and is_active and id not in (v_a, v_b) order by id limit 1;
  if v_c is null then
    raise exception 'seats: need a third active member to test the cashier limit';
  end if;
  v_blocked := false;
  begin
    perform public.set_member_role_scoped(v_c, 'cashier');
  exception when others then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'seats: a THIRD cashier was accepted — the two-seat limit is gone';
  end if;

  -- ২-গ) প্রতিষ্ঠাতা — ৪ সিট পূর্ণ থাকলে নতুন প্রতিষ্ঠাতা অসম্ভব
  if (select count(*) from public.profiles where role in ('admin','founder')) >= 4 then
    v_blocked := false;
    begin
      perform public.set_member_role_scoped(v_c, 'founder');
    exception when others then v_blocked := true;
    end;
    if not v_blocked then
      raise exception 'seats: a fifth founder was accepted';
    end if;
  end if;
end;
$test$;

-- ২-ঘ) নিষ্ক্রিয় ক্যাশিয়ার ফের সক্রিয় করার পথটিও একই সীমা মানে
do $test$
declare
  v_a uuid;
  v_c uuid;
  v_blocked boolean := false;
begin
  -- ২-খ থেকে দুজন সক্রিয় ক্যাশিয়ার আছে। একজনকে নিষ্ক্রিয় করলে সক্রিয়
  -- ক্যাশিয়ার একজন হয় (তাই তাকে ফের সক্রিয় করা উচিত)। কিন্তু তার
  -- জায়গা অন্য একজন নিয়ে নিলে আবার দুজন হয় — তখন সক্রিয় করা আটকাবে।
  select id into v_a from public.profiles
   where role = 'cashier' and is_active order by id limit 1;
  perform public.set_member_status(v_a, false);

  -- নিষ্ক্রিয় ক্যাশিয়ারের জায়গা নিতে আরেকজন সক্রিয় সদস্যকে ক্যাশিয়ার করি;
  -- তখন আবার দুজন সক্রিয় ক্যাশিয়ার থাকে।
  select id into v_c from public.profiles
   where role = 'general_secretary' and is_active order by id limit 1;
  if v_c is null then
    raise exception 'seats: no general secretary left to promote';
  end if;
  perform public.set_member_role_scoped(v_c, 'cashier');

  begin
    perform public.set_member_status(v_a, true);
  exception when others then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'seats: reactivation ignored the two-cashier limit';
  end if;
end;
$test$;

-- ২-ঙ) **আমন্ত্রণের পথেও** সাধারণ সম্পাদক সীমাহীন, ক্যাশিয়ার সীমিত
-- ---------------------------------------------------------------------
-- এই ধারাটি আলাদা করে রাখা হয়েছে কারণ সীমাটি দুই ফাংশনে ছিল, আর প্রথম
-- প্রয়াসে শুধু `set_member_role_scoped()`-এর কথা ভাবা হয়েছিল —
-- `accept_invitation()`-এ থেকে গেলে দ্বিতীয় সাধারণ সম্পাদকের আমন্ত্রণ
-- ব্যর্থ হতো, অথচ পদ-বদলের পরীক্ষা পাস করত।
do $test$
declare
  v_ids uuid[];
  v_email text;
  v_token uuid;
  r record;
  v_threw boolean;
  v_i integer;
begin
  select array_agg(id) into v_ids from (
    select id, row_number() over (order by id) rn
      from public.profiles
     where is_active and role in ('member','moderator')
     limit 3
  ) x;
  if coalesce(array_length(v_ids, 1), 0) < 3 then
    raise exception 'invitations: need three active members to test the seat limits';
  end if;

  -- দুইজন সাধারণ সম্পাদক — দুটিই গ্রহণযোগ্য হওয়া উচিত
  for v_i in 1..2 loop
    select email into v_email from auth.users where id = v_ids[v_i];
    insert into public.invitations (token, email, role, expires_at)
    values (gen_random_uuid(), v_email, 'general_secretary', now() + interval '1 day')
    returning token into v_token;
    perform set_config('request.jwt.claims',
      json_build_object('sub', v_ids[v_i], 'role', 'authenticated')::text, true);
    select * into r from public.accept_invitation(v_token);
    if not coalesce(r.ok, false) or r.assigned_role <> 'general_secretary' then
      raise exception 'invitations: general secretary invitation % did not take effect', v_i;
    end if;
  end loop;

  -- দুইজন ক্যাশিয়ার — চলবে
  for v_i in 1..2 loop
    update public.profiles set role = 'member' where id = v_ids[v_i];
    select email into v_email from auth.users where id = v_ids[v_i];
    insert into public.invitations (token, email, role, expires_at)
    values (gen_random_uuid(), v_email, 'cashier', now() + interval '1 day')
    returning token into v_token;
    perform set_config('request.jwt.claims',
      json_build_object('sub', v_ids[v_i], 'role', 'authenticated')::text, true);
    select * into r from public.accept_invitation(v_token);
  end loop;

  -- তৃতীয় ক্যাশিয়ার — আটকাতে হবে
  select email into v_email from auth.users where id = v_ids[3];
  insert into public.invitations (token, email, role, expires_at)
  values (gen_random_uuid(), v_email, 'cashier', now() + interval '1 day')
  returning token into v_token;
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ids[3], 'role', 'authenticated')::text, true);
  v_threw := false;
  begin
    select * into r from public.accept_invitation(v_token);
  exception when sqlstate '23514' then
    v_threw := true;
  end;
  if not v_threw then
    raise exception 'invitations: a THIRD cashier was accepted through an invitation';
  end if;
end;
$test$;

-- ---------------------------------------------------------------------
-- ৩) ফোন-পরিবর্তন: অনুমোদনের প্রবাহ, শুরু থেকে শেষ
-- ---------------------------------------------------------------------
-- ৩-ক) সদস্য নিজের জন্য আবেদন করলে চলে (RLS নীতিও পরীক্ষা হয়)
reset role;
select set_config('request.jwt.claims',
  json_build_object('sub', current_setting('phase7.probe_member')::uuid,
                    'role', 'authenticated')::text, true);
set local role authenticated;

do $test$
declare v_id uuid;
begin
  v_id := public.request_phone_change('01700000002');
  if v_id is null then
    raise exception 'phone: request_phone_change returned no id';
  end if;
end;
$test$;

-- ৩-খ) একই সদস্যের দ্বিতীয় আবেদন আটকায়
do $test$
declare v_threw boolean := false;
begin
  begin
    perform public.request_phone_change('01700000003');
  exception when sqlstate '23505' then
    v_threw := true;
  end;
  if not v_threw then
    raise exception 'phone: a second pending request was allowed';
  end if;
end;
$test$;

-- ৩-গ) নিজের বর্তমান নম্বর চাওয়া যায় না
do $test$
declare v_threw boolean := false;
begin
  begin
    perform public.request_phone_change('01700000001');
  exception when sqlstate '22023' then
    v_threw := true;
  end;
  if not v_threw then
    raise exception 'phone: requesting the current number was allowed';
  end if;
end;
$test$;

-- ৩-ঘ) পুরোনো self-service RPC আর কাজ করে না
do $test$
declare v_threw boolean := false;
begin
  begin
    perform public.update_my_profile_phone('01700000009');
  exception when sqlstate '42501' then
    v_threw := true;
  end;
  if not v_threw then
    raise exception 'phone: the retired self-service RPC still succeeds';
  end if;
end;
$test$;

reset role;

-- ৩-ঙ) সাধারণ সদস্য অনুমোদন দিতে পারে না
select set_config('request.jwt.claims',
  json_build_object('sub', current_setting('phase7.probe_member')::uuid,
                    'role', 'authenticated')::text, true);
set local role authenticated;
do $test$
declare v_id uuid; v_threw boolean := false;
begin
  select id into v_id from public.approval_requests
   where requested_by = current_setting('phase7.probe_member')::uuid
     and request_type = 'phone_change' and status = 'pending';
  begin
    perform public.review_phone_change(v_id, true, null);
  exception when sqlstate '42501' then
    v_threw := true;
  end;
  if not v_threw then
    raise exception 'phone: a plain member was allowed to approve a phone change';
  end if;
end;
$test$;
reset role;

-- ৩-চ) প্রতিষ্ঠাতা অনুমোদন দিলে প্রোফাইল ও দাতা — দুই জায়গাতেই নম্বর বদলায়
do $test$
declare
  v_id uuid;
  v_profile text;
  v_donor text;
  v_status text;
  v_logs bigint;
  v_double boolean;
begin
  select id into v_id from public.approval_requests
   where requested_by = current_setting('phase7.probe_member')::uuid
     and request_type = 'phone_change' and status = 'pending';
  if v_id is null then
    raise exception 'phone: the pending request from step 3-ক is missing';
  end if;

  -- প্রতিষ্ঠাতার পরিচয় ধরে অনুমোদন
  perform set_config('request.jwt.claims', json_build_object(
    'sub', (select id from public.profiles where role in ('admin','founder') and is_active limit 1),
    'role', 'authenticated')::text, true);

  perform public.review_phone_change(v_id, true, 'phase7 suite');

  select phone into v_profile from public.profiles
   where id = current_setting('phase7.probe_member')::uuid;
  select phone into v_donor from public.donors
   where user_id = current_setting('phase7.probe_member')::uuid and deleted_at is null;
  select status into v_status from public.approval_requests where id = v_id;

  if v_profile is distinct from '01700000002' then
    raise exception 'phone: profiles.phone is %, expected 01700000002', v_profile;
  end if;
  if v_donor is distinct from '01700000002' then
    raise exception 'phone: donors.phone is %, expected 01700000002', v_donor;
  end if;
  if v_status <> 'approved' then
    raise exception 'phone: request status is %, expected approved', v_status;
  end if;

  select count(*) into v_logs from public.activity_logs
   where action = 'phone_change_reviewed' and detail like '%' || v_id::text || '%';
  if v_logs < 1 then
    raise exception 'phone: no audit row was written for the approval';
  end if;

  -- ৩-ছ) পুনরায় অনুমোদন ব্যর্থ হয় (বাইরের সুযোগে রাখা, যাতে নিজের
  --       `raise` ভুল করে ধরা না পড়ে)
  begin
    perform public.review_phone_change(v_id, true, null);
    v_double := true;
  exception when sqlstate '23514' then
    v_double := false;
  end;
  if v_double then
    raise exception 'phone: the same request was approved twice';
  end if;
end;
$test$;

-- ---------------------------------------------------------------------
-- ৪) পাবলিক counter তিনটি একই সংখ্যা দেয়
-- ---------------------------------------------------------------------
do $test$
declare
  v_overview bigint;
  v_legacy bigint;
  v_truth bigint;
  v_partner_before bigint;
begin
  select coalesce(sum(total_count), 0) into v_overview from public.get_donor_group_overview();
  select coalesce(sum(donor_count), 0) into v_legacy from public.get_blood_group_counts();
  select count(*) into v_truth from public.donors
   where approved and deleted_at is null and org_id is null;

  if v_overview <> v_legacy then
    raise exception 'counters: overview says %, the legacy counter says %', v_overview, v_legacy;
  end if;
  if v_overview <> v_truth then
    raise exception 'counters: % totals but the table has % own-org donors', v_overview, v_truth;
  end if;

  -- পার্টনার-দাতা পাবলিক মোটে ঢোকে না — আগের দুই ফাংশনের আসল ফাঁস এখানে
  v_partner_before := v_overview;
  insert into public.donors (full_name, blood_group, phone, approved, is_available, org_id, upazila)
  values ('Partner Probe', 'B+', '01700000010', true, true,
          (select id from public.organizations order by id limit 1),
          'সুনামগঞ্জ সদর');

  select coalesce(sum(total_count), 0) into v_overview from public.get_donor_group_overview();
  select coalesce(sum(donor_count), 0) into v_legacy from public.get_blood_group_counts();

  if v_overview <> v_partner_before then
    raise exception 'counters: a partner-org donor leaked into the public total (%)', v_overview;
  end if;
  if v_legacy <> v_partner_before then
    raise exception 'counters: a partner-org donor leaked into the legacy total (%)', v_legacy;
  end if;
end;
$test$;

-- ---------------------------------------------------------------------
-- ৫) চাঁদা: মাসে একবার, **পূর্ণ** — হারবিহীন মাসেও
-- ---------------------------------------------------------------------
-- এই ধারা বাদ দিলে ফাঁকটি আবার খুলে যাবে: আগে হার-রেকর্ড নেই এমন মাসে
-- (যেমন ২০২৬-এর জানুয়ারি) আংশিক টাকা জমা হয়ে যেত, কারণ যাচাইটি ছিল
-- `if v_rate is not null`-এর ভেতরে। লাইভে ৫০ টাকার মাসে ১০ টাকা
-- গ্রহণযোগ্য হয়ে গিয়েছিল।
do $test$
declare
  v_member uuid;
  v_expected numeric;
  v_id uuid;
  v_threw boolean;
begin
  select id into v_member from public.profiles
   where role = 'member' and is_active order by id limit 1;
  if v_member is null then
    raise exception 'dues: no active member to test with';
  end if;

  -- প্রত্যাশিত হার: ওই মাসের হার, নাহয় চলতি মাসের, নাহয় site_settings
  select coalesce(
    public.get_monthly_dues_rate(make_date(2026, 1, 1)),
    public.get_monthly_dues_rate(date_trunc('month', current_date)::date),
    (select s.monthly_dues_amount from public.site_settings s where s.id = 1)
  ) into v_expected;
  if v_expected is null or v_expected <= 0 then
    raise exception 'dues: no rate is configured, so this section cannot be tested';
  end if;

  -- ৫-ক) আংশিক টাকা আটকাবে (মূল বাগটি এখানেই ছিল)
  v_threw := false;
  begin
    perform public.record_dues_payment(v_member, 2026, 1, v_expected / 5);
  exception when sqlstate '22023' then
    v_threw := true;
  end;
  if not v_threw then
    raise exception 'dues: a fifth of the monthly amount was accepted for 2026-01';
  end if;

  -- ৫-খ) পুরো টাকা যাবে
  v_id := public.record_dues_payment(v_member, 2026, 1, v_expected);
  if v_id is null then
    raise exception 'dues: a full payment was not recorded';
  end if;

  -- ৫-গ) একই মাসে দ্বিতীয়বার ভিন্ন তথ্য দিলে আটকাবে
  v_threw := false;
  begin
    perform public.record_dues_payment(v_member, 2026, 1, v_expected, current_date + 1);
  exception when sqlstate '23505' then
    v_threw := true;
  end;
  if not v_threw then
    raise exception 'dues: a second, different payment for the same month was accepted';
  end if;
end;
$test$;

-- ---------------------------------------------------------------------
-- ৬) ডোনার-সংখ্যা ফোলা বন্ধ: একজন সদস্য = একটি সক্রিয় দাতা-সারি
-- ---------------------------------------------------------------------
-- `/become-donor` ফর্ম প্রতিবার নতুন সারি লেখে। লাইভে একই সদস্যের তিনটি
-- সারি পাওয়া গিয়েছিল (একই ফোন), আর তাই প্রকাশ্য গ্রুপ-সংখ্যা বাস্তবের
-- চেয়ে বেশি দেখাচ্ছিল। index-টি থাকলে দ্বিতীয় সারি ঢুকতেই পারবে না।
do $test$
declare
  v_member uuid;
  v_threw boolean := false;
  v_count integer;
begin
  select id into v_member from public.profiles
   where role = 'member' and is_active order by id limit 1;
  if v_member is null then
    raise exception 'donors: no active member to test with';
  end if;

  -- এই সদস্যের সক্রিয় সারি একটির বেশি থাকা উচিত নয়
  select count(*) into v_count from public.donors
   where user_id = v_member and deleted_at is null;
  if v_count > 1 then
    raise exception 'donors: member % still has % active donor rows', v_member, v_count;
  end if;

  -- না থাকলে একটি সারি সরাসরি বসাই (স্টাফ হিসেবে), তারপর দ্বিতীয়টি চেষ্টা করি
  if v_count = 0 then
    insert into public.donors (user_id, full_name, phone, blood_group, district, upazila)
    values (v_member, 'Donor probe', '01999000999', 'B+', 'সুনামগঞ্জ', 'সুনামগঞ্জ সদর');
  end if;

  begin
    insert into public.donors (user_id, full_name, phone, blood_group, district, upazila)
    values (v_member, 'Donor probe 2', '01999000998', 'B+', 'সুনামগঞ্জ', 'সুনামগঞ্জ সদর');
  exception when unique_violation then
    v_threw := true;
  end;
  if not v_threw then
    raise exception 'donors: a second active donor row for the same member was accepted';
  end if;
end;
$test$;

-- ---------------------------------------------------------------------
-- ৭) নামের দুই পাশের ফাঁকা জায়গা ঢুকতে পারে না
-- ---------------------------------------------------------------------
-- লাইভে ৬টি দাতা-সারিতে নাম ছিল `"Rahat Ahmed "` জাতীয়। ফর্ম এখন ট্রিম
-- করে, কিন্তু স্টাফ-ইমপোর্ট বা RPC ফর্ম ব্যবহার করে না — তাই ট্রিগারটাই
-- আসল সুরক্ষা। এখানে তিনটি টেবিলেই পরীক্ষা করা হয়, শেষে rollback।
do $test$
declare
  v_member uuid;
  v_name text;
  v_profile text;
  v_patient text;
  v_contact text;
begin
  select id into v_member from public.profiles
   where role = 'member' and is_active order by id limit 1;
  if v_member is null then
    raise exception 'names: no active member to test with';
  end if;

  -- ⚠️ `user_id` দেওয়া যাবে না — §৬-এর index ওই সদস্যের দ্বিতীয় সারি
  -- আটকে দেবে, আর পরীক্ষাটি নাম-ট্রিমের বদলে uniqueness-এ আটকে যাবে।
  insert into public.donors (full_name, phone, blood_group, district, upazila)
  values ('  Padded Name  ', '01999000997', 'B+', 'সুনামগঞ্জ', 'সুনামগঞ্জ সদর')
  returning full_name into v_name;
  if v_name <> 'Padded Name' then
    raise exception 'names: donor full_name was stored as %', v_name;
  end if;

  update public.profiles set full_name = '  Padded Profile  ' where id = v_member
  returning full_name into v_profile;
  if v_profile <> 'Padded Profile' then
    raise exception 'names: profile full_name was stored as %', v_profile;
  end if;

  insert into public.blood_requests (
    patient_name, blood_group, units_needed, hospital, district, upazila,
    needed_date, contact_name, contact_phone, hemoglobin, status
  ) values (
    '  Padded Patient  ', 'B+', 1, 'Probe Hospital', 'সুনামগঞ্জ', 'সুনামগঞ্জ সদর',
    current_date + 3, '  Padded Contact  ', '01999000996', '12', 'approved'
  ) returning patient_name, contact_name into v_patient, v_contact;
  if v_patient <> 'Padded Patient' or v_contact <> 'Padded Contact' then
    raise exception 'names: request names stored as % / %', v_patient, v_contact;
  end if;
end;
$test$;

-- কিছুই টেকানো হয় না — লাইভ ডেটা অপরিবর্তিত
rollback;
