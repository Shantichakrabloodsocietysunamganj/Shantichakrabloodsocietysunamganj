-- =====================================================================
--  ধাপ ৭ — রোল-বাই-রোল রিলিজ-পরীক্ষা (Phase 6.10)
--
--  কী যাচাই করে: প্রতিটি রোলে **আসলেই** ঢুকে (`set local role`) দেখা হয়
--  "যা করা উচিত নয়" তা ব্যর্থ হয় কি না। সব কিছু একটিই transaction-এ,
--  শেষে `rollback` — তাই লাইভ ডেটা ছোঁয়া হয় না।
--
--  আগের দুটি সুইট (phase4-role-boundaries.sql, audit-privileges.sql) RLS ও
--  GRANT দেখে। এই সুইট তার উপরের স্তর: ধাপ ৩–৬-এ যোগ হওয়া পাবলিক
--  ডিরেক্টরি, সহযোগী সংগঠন, আমন্ত্রণ, মেয়াদসহ নম্বর-অনুমতি, বকেয়ার
--  হিসাব ও রসিদ — প্রতিটি রোলে ঠিক আচরণ করছে কি না।
--
--  চালান (কিছুই বদলায় না):
--    psql -v ON_ERROR_STOP=1 -f supabase/tests/phase6-role-release.sql
--
--  ব্যর্থ হলে যে `raise exception`-টা আসে, তার লেখাই বলে দেয় কোন রোলে
--  কোন সীমা ভেঙেছে। নীরব-পাস নেই: প্রতিটি শর্তে `raise`, আর শেষে একটাই
--  `rollback`।
--
--  ⚠️ ফাইলটি `begin;` দিয়ে শুরু, `rollback;` দিয়ে শেষ — মাঝখানে কোনো
--  `commit` নেই, তাই ভুল করে লাইভ ডেটাবেসেও চালালে কিছুই টেকে না।
--
--  ⚠️ চাঁদার প্রত্যাশিত সংখ্যা "আজকের তারিখ"-এর উপর নির্ভর করে না:
--  `get_dues_arrears(p_through_month)` দিয়ে ১২ মাস পর্যন্ত গোনা হয়।
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- ০-ক) সুরক্ষা-প্রহরী: সুইটের দাগি সারিগুলো এই transaction-এর আগে থেকেই
--      থাকলে (`rollback` ব্যর্থ হয়েছে বা কেউ ভুলে `commit` করেছে) সুইট
--      থামুক — নইলে `on conflict` পুরোনো সারি চুপচাপ ব্যবহার করে
--      "পাস" দেখাবে, অথচ লাইভ ডেটাবেসে সুইটের আবর্জনা পড়ে থাকবে।
--
--      ⚠️ উপসর্গ-মিল (`id::text like '9%'`) দিয়ে দেখা যায় না — লাইভ
--      দাতা যেমন `9938751d-…` (Walid Ahmed) থেকেই শুরু হয়। তাই পুরো
--      উপসর্গ ব্যবহার করা হয়।
-- ---------------------------------------------------------------------
do $guard$
declare v_leak bigint;
begin
  select
    (select count(*) from public.profiles where id::text like '60000000-%')
  + (select count(*) from auth.users   where id::text like '60000000-%')
  + (select count(*) from public.organizations where id::text like '70000000-%')
  + (select count(*) from public.donors        where id::text like '90000000-%')
  + (select count(*) from public.dues_payments where id::text like '80000000-%')
    into v_leak;
  if v_leak > 0 then
    raise exception
      'release suite: % fixture row(s) already exist — a previous run was committed. '
      'Roll that back before running the suite again.', v_leak
      using errcode = '23505';
  end if;
end;
$guard$;

-- ---------------------------------------------------------------------
-- ০) দৃষ্টান্ত (fixture)
-- ---------------------------------------------------------------------
insert into auth.users (id, email, phone, phone_confirmed_at, raw_user_meta_data) values
  ('60000000-0000-4000-8000-000000000001', 'rel-member@example.invalid',    '+8801800000001', now(), '{"full_name":"Release Member"}'::jsonb),
  ('60000000-0000-4000-8000-000000000002', 'rel-member2@example.invalid',   '+8801800000002', now(), '{"full_name":"Release Member Two"}'::jsonb),
  ('60000000-0000-4000-8000-000000000003', 'rel-founder@example.invalid',   null, null, '{"full_name":"Release Founder"}'::jsonb),
  ('60000000-0000-4000-8000-000000000004', 'rel-president@example.invalid', null, null, '{"full_name":"Release President"}'::jsonb),
  ('60000000-0000-4000-8000-000000000005', 'rel-gs@example.invalid',        null, null, '{"full_name":"Release GS"}'::jsonb),
  ('60000000-0000-4000-8000-000000000006', 'rel-cashier@example.invalid',   null, null, '{"full_name":"Release Cashier"}'::jsonb),
  ('60000000-0000-4000-8000-000000000007', 'rel-moderator@example.invalid', null, null, '{"full_name":"Release Moderator"}'::jsonb),
  ('60000000-0000-4000-8000-000000000008', 'rel-partner-a@example.invalid', null, null, '{"full_name":"Release Partner A"}'::jsonb),
  ('60000000-0000-4000-8000-000000000009', 'rel-partner-b@example.invalid', null, null, '{"full_name":"Release Partner B"}'::jsonb)
on conflict (id) do nothing;

insert into public.organizations (id, name, slug, type, status) values
  ('70000000-0000-4000-8000-000000000001', 'Release Partner Org A', 'release-partner-a', 'partner', 'active'),
  ('70000000-0000-4000-8000-000000000002', 'Release Partner Org B', 'release-partner-b', 'partner', 'active')
on conflict (id) do nothing;

insert into public.profiles (id, full_name, role, org_id, is_active, joined_at) values
  ('60000000-0000-4000-8000-000000000001', 'Release Member',     'member',            null, true, date '2026-01-10'),
  ('60000000-0000-4000-8000-000000000002', 'Release Member Two', 'member',            null, true, date '2026-03-15'),
  ('60000000-0000-4000-8000-000000000003', 'Release Founder',    'founder',           null, true, date '2026-01-01'),
  ('60000000-0000-4000-8000-000000000004', 'Release President',  'president',         null, true, date '2026-01-01'),
  ('60000000-0000-4000-8000-000000000005', 'Release GS',         'general_secretary', null, true, date '2026-01-01'),
  ('60000000-0000-4000-8000-000000000006', 'Release Cashier',    'cashier',           null, true, date '2026-01-01'),
  ('60000000-0000-4000-8000-000000000007', 'Release Moderator',  'moderator',         null, true, date '2026-01-01'),
  ('60000000-0000-4000-8000-000000000008', 'Release Partner A',  'partner_org',       '70000000-0000-4000-8000-000000000001', true, date '2026-01-01'),
  ('60000000-0000-4000-8000-000000000009', 'Release Partner B',  'partner_org',       '70000000-0000-4000-8000-000000000002', true, date '2026-01-01')
on conflict (id) do update set
  full_name = excluded.full_name, role = excluded.role, org_id = excluded.org_id,
  is_active = excluded.is_active, joined_at = excluded.joined_at;

-- প্রতিষ্ঠাতা-সীমা ইতিমধ্যেই পূর্ণ (লাইভে ১ জন, সুইটে ১ জন) — তাই সীমা
-- যাচাই আলাদা করে করা হচ্ছে না; সেটি phase4-role-boundaries.sql-এ আছে।

-- চাঁদার হার-ইতিহাস: ২০২৬-০১ থেকে ৳৫০, ২০২৬-০৭ থেকে ৳৮০
--
-- লাইভে ইতিমধ্যে একটি হার-সারি থাকতে পারে (আজ ২০২৬-১২-০১, ৳৫০) — সেটি
-- থাকলে ডিসেম্বরের হিসাব বদলে যেত, আর সুইটের প্রত্যাশা লাইভ ডেটার উপর
-- নির্ভরশীল হয়ে পড়ত। তাই transaction-এর ভেতরে হার-ইতিহাস পুরোটা
-- নিজের হাতে নেওয়া হলো; `rollback`-এ লাইভ সারিগুলো ফিরে আসে।
delete from public.dues_rate_history;
insert into public.dues_rate_history (effective_from, monthly_amount) values
  (date '2026-01-01', 50),
  (date '2026-07-01', 80);

-- সদস্য ২০২৬-০১-১০ এ যোগ দিলেন, ফেব্রুয়ারি ও জুলাই দিয়েছেন।
-- জানু–জুন: ৳৫০/মাস, জুলাই–ডিসে: ৳৮০/মাস।
-- বকেয়া = জানু, মার্চ, এপ্রিল, মে, জুন (৫ × ৫০ = ২৫০)
--        + আগস্ট, সেপ্টে, অক্টো, নভে, ডিসে (৫ × ৮০ = ৪০০) = ১০ মাস, ৳৬৫০
insert into public.dues_payments (id, member_id, year, month, amount, paid_on, method, recorded_by) values
  ('80000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001', 2026, 2, 50, date '2026-02-05', 'cash',  '60000000-0000-4000-8000-000000000006'),
  ('80000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000001', 2026, 7, 80, date '2026-07-05', 'bkash', '60000000-0000-4000-8000-000000000006'),
  -- সদস্য-২-এর একটি রসিদ থাকুক — নইলে "অন্যের রসিদ পড়া যায় না" পরীক্ষাটি
  -- ফাঁকা-ফাঁকা পাস হয়ে যেত (আইডি-ই পাওয়া যেত না)
  ('80000000-0000-4000-8000-000000000003', '60000000-0000-4000-8000-000000000002', 2026, 3, 50, date '2026-03-20', 'cash', '60000000-0000-4000-8000-000000000006')
on conflict (member_id, year, month) do nothing;

-- ---------------------------------------------------------------
-- ১) anon — পাবলিক তালিকা পড়ে, বাকি কিছু নয়
-- ---------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claim.sub', '', true);

do $test$
declare v_groups bigint;
begin
  select count(*) into v_groups from public.get_blood_group_counts();
  if v_groups < 1 then
    raise exception 'anon: blood-group aggregate returned nothing';
  end if;

  -- ধাপ ৩: পাবলিক সংগঠন-তালিকা চলবে
  perform * from public.get_public_organizations();

  -- ধাপ ৬: বকেয়া/রসিদ anon-এর জন্য বন্ধ
  if has_function_privilege(current_user, 'public.get_dues_arrears(integer,integer)', 'execute')
     or has_function_privilege(current_user, 'public.get_dues_receipts(integer)', 'execute')
     or has_function_privilege(current_user, 'public.get_dues_receipt(uuid)', 'execute')
     or has_function_privilege(current_user, 'public.dues_billing_start(uuid)', 'execute') then
    raise exception 'anon: executed a dues/receipt RPC';
  end if;

  -- ধাপ ৪: আমন্ত্রণ বানানো/গ্রহণ করা anon-এর নয়
  if has_function_privilege(current_user, 'public.create_invitation(text,text,text,uuid,text,integer)', 'execute')
     or has_function_privilege(current_user, 'public.accept_invitation(uuid)', 'execute') then
    raise exception 'anon: executed a staff invitation RPC';
  end if;

  if has_column_privilege(current_user, 'public.donors', 'phone', 'select') then
    raise exception 'anon: can select donors.phone';
  end if;
  if has_function_privilege(current_user, 'public.get_donor_phone(uuid)', 'execute') then
    raise exception 'anon: executed get_donor_phone';
  end if;
  if has_table_privilege(current_user, 'public.dues_payments', 'select')
     or has_table_privilege(current_user, 'public.finance_transactions', 'select') then
    raise exception 'anon: can select dues or the finance ledger';
  end if;
end;
$test$;

-- ---------------------------------------------------------------
-- ২) সদস্য — নিজেরটা সব, অন্যেরটা কিছুই নয়
-- ---------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000001', true);

do $test$
declare
  v_rows bigint;
  v_due_count integer;
  v_amount numeric;
  v_start date;
  v_receipts bigint;
  v_other bigint;
  v_blocked boolean;
begin
  select count(*) into v_rows from public.get_dues_arrears(2026, 12);
  if v_rows <> 1 then
    raise exception 'member: get_dues_arrears returned % rows, expected only their own', v_rows;
  end if;

  select due_count, due_amount, billing_start
    into v_due_count, v_amount, v_start
  from public.get_dues_arrears(2026, 12);
  if v_start <> date '2026-01-01' then
    raise exception 'member: billing should start at the join month, got %', v_start;
  end if;
  if v_due_count <> 10 or v_amount <> 650 then
    raise exception 'member: expected 10 months / ৳650, got % months / %', v_due_count, v_amount;
  end if;

  select count(*) into v_receipts from public.get_dues_receipts(2026);
  if v_receipts <> 2 then
    raise exception 'member: expected 2 receipts, got %', v_receipts;
  end if;

  -- অন্যের রসিদ: আইডি জানা থাকলেও কিছু ফেরে না (নিজে পড়ে খুঁজে পাওয়াও
  -- যায় না — দুটোই সীমা)।
  select count(*) into v_other
    from public.get_dues_receipt('80000000-0000-4000-8000-000000000003'::uuid);
  if v_other <> 0 then
    raise exception 'member: read another member receipt by guessing its id';
  end if;

  -- নিজের রসিদ: ঠিক একটি
  select count(*) into v_other from public.get_dues_receipt(
    '80000000-0000-4000-8000-000000000001'::uuid
  );
  if v_other <> 1 then
    raise exception 'member: could not open their own receipt';
  end if;

  -- স্টাফ-শুধু ফাংশন: EXECUTE সবাইকে দেওয়া (ভেতরে has_permission দেখে),
  -- তাই পরীক্ষা আচরণে — সদস্য নিজেকে গ্র্যান্ট করতে পারে না।
  v_blocked := false;
  begin
    perform public.grant_donor_contact_permission(auth.uid(), 30, 'self grant');
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'member: granted themselves donor-contact permission';
  end if;

  -- নিজের role বদলানো: RLS সারিটাই আটকায় (42501), তাই ফেরত সারি নয় —
  -- ব্যতিক্রমটাই প্রত্যাশা।
  v_blocked := false;
  begin
    update public.profiles set role = 'founder' where id = auth.uid();
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'member: updated their own role';
  end if;

  -- নিজের চাঁদা নিজে মার্ক করা — ক্যাশিয়ারের কাজ
  v_blocked := false;
  begin
    perform public.record_dues_payment(
      auth.uid(), 2026, 9, 80, date '2026-09-01', 'cash', null
    );
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'member: recorded their own dues (self-marking must be cashier-only)';
  end if;
  v_blocked := false;
  begin
    perform public.void_dues_payment(
      (select id from public.dues_payments where member_id = auth.uid() limit 1),
      'self void attempt'
    );
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'member: voided their own dues';
  end if;

  -- GRANT টেবিল-স্তরে `authenticated`-কেই দেওয়া (RLS সারি ছাঁটে), তাই
  -- "privilege আছে কি না" নয় — **কত সারি দেখা যায়** সেটাই আসল পরীক্ষা।
  select count(*) into v_rows from public.finance_transactions;
  if v_rows <> 0 then
    raise exception 'member: read % rows from the finance ledger', v_rows;
  end if;
  select count(*) into v_rows from public.dues_payments where member_id <> auth.uid();
  if v_rows <> 0 then
    raise exception 'member: read another member dues row';
  end if;
end;
$test$;

-- ---------------------------------------------------------------
-- ৩) মডারেটর — দাতা হ্যাঁ, নম্বর/অর্থ/সাইট-পরিচয় না
-- ---------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000007', true);

do $test$
declare v_rows bigint; v_blocked boolean := false;
begin
  if not public.has_permission('donors.manage', null) then
    raise exception 'moderator: lost donors.manage';
  end if;
  if public.has_permission('donor.contact.read', null)
     or public.has_permission('finance.read', null)
     or public.has_permission('site.identity.manage', null) then
    raise exception 'moderator: holds a capability reserved for higher roles';
  end if;

  -- ধাপ ৬: বকেয়া/রসিদের ফাংশনগুলো `authenticated`-এ খোলা, কিন্তু ভেতরে
  -- নিজের সারিতে সীমিত (has_permission দিয়ে v_self_only)। তাই পরীক্ষাটা
  -- "বন্ধ কি না" নয় — **অন্যের কিছু আসে কি না**।
  select count(*) into v_rows from public.get_dues_arrears(2026, 12)
   where member_id <> auth.uid();
  if v_rows <> 0 then
    raise exception 'moderator: get_dues_arrears returned % rows for other members', v_rows;
  end if;
  select count(*) into v_rows from public.get_dues_receipts(2026)
   where member_id <> auth.uid();
  if v_rows <> 0 then
    raise exception 'moderator: read another member receipt';
  end if;

  -- নম্বর (গ্র্যান্ট ছাড়া): "পাওয়া গেল না" — কেবল ত্রুটি নয়, নাল/খালিও
  -- গ্রহণযোগ্য, কিন্তু **নম্বরটি** ফেরত এলে পরীক্ষা ব্যর্থ।
  v_blocked := false;
  begin
    if coalesce(public.get_donor_phone((select id from public.donors limit 1)), '') <> '' then
      raise exception 'moderator: revealed a donor phone without a grant';
    end if;
    v_blocked := true;
  exception when insufficient_privilege or sqlstate 'P0002' then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'moderator: phone check did not resolve';
  end if;

  v_blocked := false;
  begin
    perform public.grant_donor_contact_permission(auth.uid(), 365, 'self');
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'moderator: granted themselves donor-contact permission';
  end if;
  v_blocked := false;
  begin
    perform public.set_member_role_scoped('60000000-0000-4000-8000-000000000001', 'cashier', null);
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'moderator: assigned a role';
  end if;

  -- মডারেটর স্টাফ-টিয়ারের, তাই প্রোফাইল-সারি পড়তে পারে ("Own or staff
  -- profile read" পলিসি) — কিন্তু **ফোন কলাম** নয়। সীমাটা কলামে, সারিতে নয়।
  select count(*) into v_rows from public.profiles
   where id = '60000000-0000-4000-8000-000000000001';
  if v_rows <> 1 then
    raise exception 'moderator: expected to read staff-visible profile rows, got %', v_rows;
  end if;
  if has_column_privilege(current_user, 'public.profiles', 'phone', 'select') then
    raise exception 'moderator: can select profiles.phone';
  end if;
  v_blocked := false;
  begin
    perform phone from public.profiles limit 1;
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'moderator: selected profiles.phone';
  end if;
  v_blocked := false;
end;
$test$;

-- ---------------------------------------------------------------
-- ৪) ক্যাশিয়ার — আর্থিক সব, পদ/হার নয়
-- ---------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000006', true);

do $test$
declare v_rows bigint; v_blocked boolean := false;
begin
  if not public.has_permission('dues.manage', null) then
    raise exception 'cashier: missing dues.manage';
  end if;

  select count(*) into v_rows from public.get_dues_arrears(2026, 12);
  if v_rows < 2 then
    raise exception 'cashier: expected the full arrears list, got % rows', v_rows;
  end if;

  select count(*) into v_rows from public.get_dues_receipts(2026);
  if v_rows < 2 then
    raise exception 'cashier: expected all receipts, got %', v_rows;
  end if;

  v_blocked := false;
  begin
    perform public.set_member_role_scoped(auth.uid(), 'founder', null);
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'cashier: promoted themselves';
  end if;
  v_blocked := false;
  begin
    perform public.set_monthly_dues_amount(999, date_trunc('month', current_date)::date);
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'cashier: changed the protected dues rate';
  end if;
end;
$test$;

-- ---------------------------------------------------------------
-- ৫) সাধারণ সম্পাদক — অর্থ/চাঁদা হ্যাঁ; প্রতিষ্ঠাতা/সভাপতি/ক্যাশিয়ার
--    আমন্ত্রণ নয়
-- ---------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000005', true);

do $test$
declare v_blocked boolean := false;
begin
  if not public.has_permission('finance.read', null)
     or not public.has_permission('dues.manage', null) then
    raise exception 'general secretary: missing finance/dues capability';
  end if;
  if public.has_permission('members.manage', null)
     or public.has_permission('site.identity.manage', null) then
    raise exception 'general secretary: holds a reserved capability';
  end if;

  v_blocked := false;
  begin
    perform 1 from public.create_invitation('founder', 'x@example.invalid', null, null, 'n', 7);
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'general secretary: invited a founder';
  end if;
  v_blocked := false;
  begin
    perform 1 from public.create_invitation('president', 'x@example.invalid', null, null, 'n', 7);
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'general secretary: invited a president';
  end if;
  v_blocked := false;
  begin
    perform 1 from public.create_invitation('cashier', 'x@example.invalid', null, null, 'n', 7);
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'general secretary: invited a cashier';
  end if;
end;
$test$;

-- ---------------------------------------------------------------
-- ৬) সভাপতি — প্রায় সব, কিন্তু প্রতিষ্ঠাতা বা নিজের পদ নয়
-- ---------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000004', true);

do $test$
declare v_blocked boolean := false;
begin
  if not public.has_permission('members.manage', null)
     or not public.has_permission('site.identity.manage', null) then
    raise exception 'president: missing an assigned capability';
  end if;

  v_blocked := false;
  begin
    perform public.set_member_role_scoped('60000000-0000-4000-8000-000000000001', 'founder', null);
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'president: assigned founder status';
  end if;
  v_blocked := false;
  begin
    perform public.set_member_role_scoped(auth.uid(), 'member', null);
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'president: changed their own role';
  end if;
  v_blocked := false;
  begin
    perform 1 from public.create_invitation('founder', 'x@example.invalid', null, null, 'n', 7);
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'president: invited a founder';
  end if;
end;
$test$;

-- ---------------------------------------------------------------
-- ৭) প্রতিষ্ঠাতা — সব, তবু প্রতিষ্ঠাতা-পদ আমন্ত্রণে নয়; গ্র্যান্ট ৩৬৫ দিনে সীমিত
-- ---------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000003', true);

do $test$
declare v_exp timestamptz; v_blocked boolean := false;
begin
  if not public.has_permission('members.manage', null)
     or not public.has_permission('site.identity.manage', null)
     or not public.has_permission('finance.manage', null) then
    raise exception 'founder: missing an assigned capability';
  end if;

  v_blocked := false;
  begin
    perform 1 from public.create_invitation('founder', 'x@example.invalid', null, null, 'n', 7);
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'founder: invited a founder (seat transfer must be a separate flow)';
  end if;

  v_exp := public.grant_donor_contact_permission(
    '60000000-0000-4000-8000-000000000007', 9999, 'release test grant'
  );
  if v_exp > now() + interval '366 days' then
    raise exception 'founder: grant expiry was not clamped to 365 days';
  end if;
end;
$test$;

-- মডারেটর এখন নম্বর দেখতে পান — কেবল প্রতিষ্ঠাতার দেওয়া মেয়াদসহ গ্র্যান্টে
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000007', true);
do $test$
begin
  if not public.has_permission('donor.contact.read', null) then
    raise exception 'moderator: time-boxed grant did not take effect';
  end if;
end;
$test$;
reset role;

-- ---------------------------------------------------------------
-- ৮) মেয়াদ শেষ = অনুমতি শেষ
-- ---------------------------------------------------------------
update public.user_permission_grants
   set expires_at = now() - interval '1 day'
 where user_id = '60000000-0000-4000-8000-000000000007'
   and permission_key = 'donor.contact.read';

set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000007', true);
do $test$
begin
  if public.has_permission('donor.contact.read', null) then
    raise exception 'grant: expired grant still grants donor-contact access';
  end if;
end;
$test$;

-- ---------------------------------------------------------------
-- ৯) সহযোগী সংগঠন — নিজেরটা, অন্যের বা শান্তিচক্রের নয়
-- ---------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000008', true);

do $test$
declare v_rows bigint; v_blocked boolean := false;
begin
  if public.has_permission('finance.read', null)
     or public.has_permission('dues.manage', null)
     or public.has_permission('members.manage', null) then
    raise exception 'partner: holds an internal capability';
  end if;

  select count(*) into v_rows from public.get_dues_arrears(2026, 12);
  if v_rows <> 0 then
    raise exception 'partner: get_dues_arrears returned % rows', v_rows;
  end if;
  select count(*) into v_rows from public.get_dues_receipts(2026);
  if v_rows <> 0 then
    raise exception 'partner: read % internal receipts', v_rows;
  end if;

  -- নিজের সংগঠন বদলানো: অনুমোদিত
  if not public.update_organization_profile(
    '70000000-0000-4000-8000-000000000001', 'Release Partner Org A Renamed', null
  ) then
    raise exception 'partner A: could not update its own organization';
  end if;

  -- অন্যের সংগঠন: নয়
  v_blocked := false;
  begin
    perform public.update_organization_profile(
      '70000000-0000-4000-8000-000000000002', 'Hijacked', null
    );
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'partner A: renamed partner B organization';
  end if;

  -- শান্তিচক্র (host): নয়
  --
  -- ⚠️ সংগঠনের আইডি **literals** দিতে হয়: `partner_org`-এর
  -- `public.organizations`-এ SELECT গ্র্যান্টই নেই, তাই ভেতরে সাবসিলেক্ট
  -- লিখলে সেটি অনুমতি-ত্রুটিতে পড়ে — আর সেটাও `insufficient_privilege`,
  -- ফলে পরীক্ষাটি "ভুল কারণে" পাস করে যেত (পড়তে না পারা ≠ বদলাতে না পারা)।
  v_blocked := false;
  begin
    perform public.update_organization_profile(
      -- হোস্ট সংগঠনের আসল আইডি (slug 'shantichakra', type 'own')
      '1f825abc-06a3-4c07-92d7-0e97d400cac6'::uuid, 'Hijacked Self', null
    );
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'partner A: renamed the host organization';
  end if;

  -- অন্যের দাতা-সারি পড়া
  select count(*) into v_rows from public.donors
   where org_id is not null
     and org_id <> '70000000-0000-4000-8000-000000000001';
  if v_rows <> 0 then
    raise exception 'partner A: read another organization donors';
  end if;
  -- organisations টেবিলে partner-এর SELECT গ্র্যান্টই নেই, তাই উপরোক্ত
  -- "বদলায়নি" প্রমাণগুলো ব্লকের পরে postgres হিসেবে দেখা হয়।
end;
$test$;

-- সহযোগী-ব্লকের প্রমাণ: কে কী বদলাতে পেরেছিল (postgres হিসেবে পড়া)
reset role;
do $test$
declare v_rows bigint;
begin
  select count(*) into v_rows from public.organizations
   where id = '70000000-0000-4000-8000-000000000001'
     and name = 'Release Partner Org A Renamed';
  if v_rows <> 1 then
    raise exception 'partner A: rename returned true but the name did not change';
  end if;
  select count(*) into v_rows from public.organizations
   where id = '70000000-0000-4000-8000-000000000002' and name <> 'Release Partner Org B';
  if v_rows <> 0 then
    raise exception 'partner A: partner B organization name actually changed';
  end if;
  -- হোস্ট সংগঠন (slug 'shantichakra') — নাম বদলায়নি কি না
  select count(*) into v_rows from public.organizations
   where slug = 'shantichakra' and name like '%Hijacked%';
  if v_rows <> 0 then
    raise exception 'partner A: host organization name actually changed';
  end if;
  if not exists (
    select 1 from public.organizations
     where id = '1f825abc-06a3-4c07-92d7-0e97d400cac6' and slug = 'shantichakra'
  ) then
    raise exception 'fixture: host organization id changed — update the literal in §9';
  end if;
end;
$test$;

-- ---------------------------------------------------------------
-- ১০) আমন্ত্রণ — ভুল অ্যাকাউন্টে নয়, দুবার নয়, মেয়াদ শেষে নয়
-- ---------------------------------------------------------------
reset role;
-- টেম্প টেবিলটি postgres হিসেবেই বানানো হয় (SET ROLE করার পরে তৈরি করলে
-- `authenticated`-এর অধীনে সেটি বানানো-পড়া যেত না)
--
-- ⚠️ বানানো-মাত্রই মালিক postgres — তাই `authenticated`-কে আলাদা করে
-- অনুমতি দিতে হয়, নইলে পরের `insert`-টাই `42501`-এ থেমে যায় (আর
-- `ON_ERROR_STOP`-এ পুরো সুইট abort)। `seat_invites`-এ এই grant আছে,
-- এখানে ছিল না — লাইভ চালিয়ে ধরা পড়েছে।
create temp table rel_invites (label text primary key, token uuid not null) on commit drop;
grant select, insert on rel_invites to authenticated;

select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000003', true);
set local role authenticated;
insert into rel_invites (label, token)
select 'cashier', token from public.create_invitation(
  'cashier', 'rel-invitee@example.invalid', null, null, 'release test', 7
);
insert into rel_invites (label, token)
select 'expired', token from public.create_invitation(
  'moderator', 'rel-invitee2@example.invalid', null, null, 'expiry test', 1
);
reset role;

insert into auth.users (id, email, phone, phone_confirmed_at, raw_user_meta_data) values
  ('60000000-0000-4000-8000-000000000010', 'rel-invitee@example.invalid',  null, null, '{"full_name":"Release Invitee"}'::jsonb),
  ('60000000-0000-4000-8000-000000000011', 'rel-invitee2@example.invalid', null, null, '{"full_name":"Release Invitee Two"}'::jsonb)
on conflict (id) do nothing;
insert into public.profiles (id, full_name, role) values
  ('60000000-0000-4000-8000-000000000010', 'Release Invitee',     'member'),
  ('60000000-0000-4000-8000-000000000011', 'Release Invitee Two', 'member')
-- ⚠️ `on conflict do nothing` নয়: `auth.users`-এ সারি ঢোকালেই
-- `handle_new_user` একটি `member` প্রোফাইল বানিয়ে দেয়, তাই "do nothing"-
-- এ উপরের `role` কখনোই বসত না। `do update` ছাড়া ভবিষ্যতে কেউ এমন ভুলে
-- আবার পড়লে সুইট নীরবে ভুল ভূমিকা নিয়ে "পাস" করত।
on conflict (id) do update set role = excluded.role;

-- (ক) ভুল অ্যাকাউন্ট
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000001', true);
do $test$
declare v_role text;
begin
  begin
    perform * from public.accept_invitation((select token from rel_invites where label = 'cashier'));
    raise exception 'invitation: accepted by the wrong account';
  exception when others then
    if sqlerrm like 'invitation:%' then raise; end if;
  end;
  select role into v_role from public.profiles where id = auth.uid();
  if v_role <> 'member' then
    raise exception 'invitation: wrong-account accept changed the role to %', v_role;
  end;
end;
$test$;
reset role;

-- (খ) সঠিক অ্যাকাউন্ট → cashier
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000010', true);
do $test$
declare v_role text;
begin
  perform * from public.accept_invitation((select token from rel_invites where label = 'cashier'));
  select role into v_role from public.profiles where id = auth.uid();
  if v_role <> 'cashier' then
    raise exception 'invitation: accept did not set the invited role (got %)', v_role;
  end if;
end;
$test$;

-- (গ) দ্বিতীয়বার নয়
do $test$
declare v_ok boolean;
begin
  v_ok := true;
  begin
    select ok into v_ok from public.accept_invitation((select token from rel_invites where label = 'cashier'));
  exception when others then
    v_ok := false;
  end;
  if v_ok then
    raise exception 'invitation: token was accepted twice';
  end if;
end;
$test$;
reset role;

-- (ঘ) মেয়াদোত্তীর্ণ
update public.invitations
   set expires_at = now() - interval '1 hour'
 where token = (select token from rel_invites where label = 'expired');

set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000011', true);
do $test$
declare v_role text; v_ok boolean;
begin
  v_ok := true;
  begin
    select ok into v_ok from public.accept_invitation((select token from rel_invites where label = 'expired'));
  exception when others then
    v_ok := false;
  end;
  if v_ok then
    raise exception 'invitation: expired token was accepted';
  end if;
  select role into v_role from public.profiles where id = auth.uid();
  if v_role <> 'member' then
    raise exception 'invitation: expired accept changed the role to %', v_role;
  end;
end;
$test$;

-- ---------------------------------------------------------------
-- ১১) পাবলিক দাতা তালিকা — ৫ কলামের allow-list, ফোন কখনো নয়
--
-- ধাপ ৩-এর সম্মতি-নীতি: `public_visible` ছাড়া কেউ পাবলিক ভিউতে ওঠে না,
-- আর ভিউতে ফোন/ঠিকানা/এজেন্টের কোনো কলামই নেই।
-- ---------------------------------------------------------------
reset role;
-- ⚠️ §১০ থেকে `request.jwt.claim.sub` এখনো সেট করা আছে (ইনভাইটির আইডি)।
-- `scbs_guard_donor_registration` তখন সম্মতি-সারিটি "অন্যের হয়ে দেওয়া"
-- ভেবে `42501` ছোড়ে (`user_id` ওই ইনভাইটির, `auth.uid()`-এর নয়)।
-- এটি ট্রিগারের **সঠিক** আচরণ — সুইটের দিক থেকেই পরিচয় মুছে দিতে হয়।
-- সেটি মুছলে সারিটি "সিস্টেম/স্টাফ কর্তৃক" গোনা হয়, ঠিক যেমন লাইভে
-- অ্যাডমিন প্যানেল থেকে দাতা যোগ করার সময় হয়।
select set_config('request.jwt.claim.sub', '', true);
insert into public.donors (id, full_name, phone, blood_group, upazila, public_visible) values
  ('90000000-0000-4000-8000-000000000001', 'Release Hidden Donor', '+8801900000001', 'A+', 'সুনামগঞ্জ সদর', false),
  ('90000000-0000-4000-8000-000000000002', 'Release Public Donor', '+8801900000002', 'B+', 'সুনামগঞ্জ সদর', true)
on conflict (id) do nothing;

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
do $test$
declare v_cols bigint; v_rows bigint; v_blocked boolean := false;
begin
  select count(*) into v_cols
    from information_schema.columns
   where table_schema = 'public' and table_name = 'public_donors';
  if v_cols <> 5 then
    raise exception 'public_donors: expected the 5-column allow-list, found % columns', v_cols;
  end if;
  if exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'public_donors'
       and (column_name ilike '%phone%' or column_name ilike '%mobile%'
            or column_name ilike '%contact%' or column_name ilike '%address%'
            or column_name ilike '%age%' or column_name ilike '%note%')
  ) then
    raise exception 'public_donors: a private column leaked into the public view';
  end if;

  -- সম্মতি ছাড়া কেউ ওঠে না
  select count(*) into v_rows from public.public_donors
   where id = '90000000-0000-4000-8000-000000000001';
  if v_rows <> 0 then
    raise exception 'public_donors: showed a donor who never consented';
  end if;
  select count(*) into v_rows from public.public_donors
   where id = '90000000-0000-4000-8000-000000000002';
  if v_rows <> 1 then
    raise exception 'public_donors: hid a consenting donor';
  end if;

  -- ভিউয়ের বাইরে আসল টেবিলে হাত দেওয়া যায় না
  v_blocked := false;
  begin
    perform 1 from public.donors limit 1;
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'anon: selected the donors table directly';
  end if;
end;
$test$;
reset role;

-- ---------------------------------------------------------------
-- ১১-ক) পাবলিক-ডিরেক্টরিতে সম্মতি কেবল দাতার নিজের
--
-- এটি এই ধাপের সবচেয়ে সহজে-ভাঙা সীমা: স্টাফ-প্যানেল থেকে এক ক্লিকে অন্যের
-- নম্বর পাবলিক তালিকায় তুলে দেওয়া। তিন স্তরে তা বন্ধ, আর তিনটিই এখানে
-- আচরণ দিয়ে যাচাই করা হয়:
--
--   ১. ইন্সার্ট-ট্রিগার: নিজের নামে না হলে `public_visible = true` → 42501
--   ২. সদস্য-শাখা: ইনপুট `user_id` উপেক্ষিত, সারি সর্বদা নিজের
--   ৩. `set_donor_public_consent()`: স্টাফের ডাকেও "Only the donor can
--      opt in" — অর্থাৎ পরে opted-in করার পথও বন্ধ
--
-- ⚠️ স্টাফ নিজে "walk-in দাতা" যোগ করে তাকে পাবলিক করতে পারেন না; কেবল
-- প্রাইভেট হিসেবে যোগ করতে পারেন, আর দাতা নিজে ড্যাশবোর্ড থেকে সম্মতি দেন।
-- ---------------------------------------------------------------
insert into public.donors (id, full_name, phone, blood_group, upazila, user_id) values
  ('90000000-0000-4000-8000-000000000003', 'Release Consent Donor', '+8801900000003', 'AB+', 'সুনামগঞ্জ সদর',
   '60000000-0000-4000-8000-000000000002')
on conflict (id) do nothing;

-- (ক) সদস্য: নিজের সম্মতি অনুমোদিত, আর পরিচয় জোর করে নিজেরটাই হয়
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000001', true);
do $test$
declare v_uid uuid; v_by uuid;
begin
  insert into public.donors (full_name, phone, blood_group, upazila, user_id, public_visible)
  values ('Member Own Consent', '+8801900000021', 'A-', 'সুনামগঞ্জ সদর', null, true);

  select user_id, public_consent_by into v_uid, v_by
    from public.donors where full_name = 'Member Own Consent';
  if v_uid is distinct from auth.uid() then
    raise exception 'consent: member registration was not attached to the caller (%)', v_uid;
  end if;
  if v_by is distinct from auth.uid() then
    raise exception 'consent: public_consent_by recorded % instead of the caller', v_by;
  end if;

  -- অন্যের নাম লেখার চেষ্টা করেও নিজেরই হয়ে যায় (ট্রিগার ইনপুট উপেক্ষা করে)
  insert into public.donors (full_name, phone, blood_group, upazila, user_id, public_visible)
  values ('Member Forged Owner', '+8801900000022', 'A-', 'সুনামগঞ্জ সদর',
          '60000000-0000-4000-8000-000000000002', true);
  select user_id into v_uid from public.donors where full_name = 'Member Forged Owner';
  if v_uid is distinct from auth.uid() then
    raise exception 'consent: a member attached a donor to another account (%)', v_uid;
  end if;
end;
$test$;
reset role;

-- (খ) স্টাফ: অন্যের হয়ে সম্মতি দেওয়া 42501-এ বন্ধ
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000003', true);
do $test$
declare v_blocked boolean := false; v_id uuid;
begin
  begin
    insert into public.donors (full_name, phone, blood_group, upazila, user_id, public_visible)
    values ('Staff Proxy Consent', '+8801900000023', 'A-', 'সুনামগঞ্জ সদর',
            '60000000-0000-4000-8000-000000000002', true);
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'consent: a staff member consented on another member behalf';
  end if;
  if exists (select 1 from public.donors where full_name = 'Staff Proxy Consent') then
    raise exception 'consent: the rejected proxy consent still left a row behind';
  end if;

  -- স্টাফের হাতে তোলা walk-in দাতাকে পাবলিক করা যায় না — কেবল প্রাইভেট
  v_blocked := false;
  begin
    insert into public.donors (full_name, phone, blood_group, upazila, public_visible)
    values ('Staff Walkin Public', '+8801900000024', 'A-', 'সুনামগঞ্জ সদর', true);
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'consent: staff published a walk-in donor to the public directory';
  end if;

  insert into public.donors (full_name, phone, blood_group, upazila, public_visible)
  values ('Staff Walkin Private', '+8801900000025', 'A-', 'সুনামগঞ্জ সদর', false)
  returning id into v_id;

  -- আর পরে opt-in করার পথও নেই
  v_blocked := false;
  begin
    perform public.set_donor_public_consent(v_id, true);
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'consent: staff opted a donor in through set_donor_public_consent';
  end if;
  if exists (select 1 from public.donors where id = v_id and public_visible) then
    raise exception 'consent: the donor is public even though the opt-in was refused';
  end if;
end;
$test$;
reset role;

-- ---------------------------------------------------------------
-- ১১-খ) অফলাইন-সম্মতি: স্টাফের হাতে একমাত্র অনুমোদিত পথ
--
-- §১১-ক বলে দেয় "স্টাফ অন্যের হয়ে সম্মতি দিতে পারে না"। কিন্তু বাস্তবে
-- গ্রামে ফোনে/হোয়াটসঅ্যাপে সম্মতি নেওয়া হয়, আর সেটি রেকর্ড করার
-- দরকার হয়। তাই ধাপ ৬-এর আলাদা পথ: `apply_offline_consent_campaign()`।
--
-- এখানে সেটির চারটি প্রহরী যাচাই করা হয়, যাতে ভবিষ্যতে কেউ "সরল করতে
-- গিয়ে" এগুলো না সরায়:
--   ১. কেবল প্রতিষ্ঠাতা/সভাপতি (ক্যাশিয়ারও নয়)
--   ২. সম্মতির প্রমাণ-নোট বাধ্যতামূলক, অন্তত ১০ অক্ষর
--   ৩. শুধু অনুমোদিত ও অ-মুছে-ফেলা দাতা, এবং কেবল নিজের (হোস্ট) তালিকার
--   ৪. উৎস `offline_campaign` হিসেবে লেখা হয় ও অডিট লগে সারি পড়ে
--
-- ⚠️ এটি §১১-ক-এর সঙ্গে বিরোধ নয়: সাধারণ ট্রিগার-পথ বন্ধ, আর এখানে
-- প্রতিটি সারির পেছনে মানুষ, সময় ও নোট — অডিটে ফেরানো যায়।
-- ---------------------------------------------------------------
insert into public.donors (id, full_name, phone, blood_group, upazila, approved) values
  ('90000000-0000-4000-8000-0000000000f1', 'Offline Campaign A', '+8801700000101', 'O+', 'সুনামগঞ্জ সদর', true),
  ('90000000-0000-4000-8000-0000000000f2', 'Offline Campaign B', '+8801700000102', 'O+', 'সুনামগঞ্জ সদর', true),
  ('90000000-0000-4000-8000-0000000000f3', 'Offline Campaign C', '+8801700000103', 'O+', 'সুনামগঞ্জ সদর', true)
on conflict (id) do nothing;

-- (ক) ক্যাশিয়ার: নয়
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000006', true);
do $test$
declare v_blocked boolean := false;
begin
  begin
    perform public.apply_offline_consent_campaign(
      array['90000000-0000-4000-8000-0000000000f1']::uuid[], 'ten chars ok'
    );
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'offline consent: a cashier recorded an offline consent campaign';
  end if;
end;
$test$;

-- (খ) প্রতিষ্ঠাতা: ছোট নোট প্রত্যাখ্যাত, আসল নোট গৃহীত
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000003', true);
do $test$
declare v_n integer; v_blocked boolean := false;
begin
  begin
    perform public.apply_offline_consent_campaign(
      array['90000000-0000-4000-8000-0000000000f1']::uuid[], 'short'
    );
  exception when invalid_parameter_value then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'offline consent: a proof note under 10 characters was accepted';
  end if;

  v_n := public.apply_offline_consent_campaign(
    array['90000000-0000-4000-8000-0000000000f1',
          '90000000-0000-4000-8000-0000000000f2']::uuid[],
    'phone call 10 Dec, consented verbally'
  );
  if v_n <> 2 then
    raise exception 'offline consent: expected 2 donors to be published, got %', v_n;
  end if;
end;
$test$;
reset role;

-- (গ) সারি ও অডিট যাচাই — অনুরোধ করা হয়নি এমন দাতা ছোঁয়া হয়নি
do $test$
declare v_source text; v_visible boolean; v_untouched boolean; v_audit bigint;
begin
  select public_consent_source into v_source from public.donors
   where id = '90000000-0000-4000-8000-0000000000f1';
  if v_source <> 'offline_campaign' then
    raise exception 'offline consent: source recorded as % instead of offline_campaign', coalesce(v_source, '<null>');
  end if;

  select public_visible into v_visible from public.donors
   where id = '90000000-0000-4000-8000-0000000000f2';
  if not v_visible then
    raise exception 'offline consent: the second selected donor was not published';
  end if;

  select public_visible into v_untouched from public.donors
   where id = '90000000-0000-4000-8000-0000000000f3';
  if v_untouched then
    raise exception 'offline consent: an unselected donor was published';
  end if;

  select count(*) into v_audit from public.activity_logs
   where action = 'donor_consent_offline_campaign'
     and detail like '%90000000-0000-4000-8000-0000000000f1%';
  if v_audit <> 1 then
    raise exception 'offline consent: expected exactly 1 audit row, found %', v_audit;
  end if;
end;
$test$;

-- ---------------------------------------------------------------
-- ১২) পদ-সীমা (seat limits) — ৪ প্রতিষ্ঠাতা, ১ সভাপতি, ১ সাধারণ সম্পাদক,
--     ২ ক্যাশিয়ার; আমন্ত্রণ গ্রহণের সময়ও আবার যাচাই হয়
--
-- ⚠️ সীমা গোনা হয় **পুরো টেবিলে** (শুধু সুইটের সারিতে নয়), তাই এই ধারায়
-- প্রথমে সুইটের সব দাগি-সারি `member`-এ নামিয়ে একটি জানা-বেসলাইন বানানো
-- হয়। লাইভ সারি (৮৯৭c… প্রতিষ্ঠাতা) ছোঁয়া হয় না — সে-ই একমাত্র বহিরাগত
-- প্রতিষ্ঠাতা, ফলে খালি আসন = ৪ − (১ লাইভ + ১ সুইট) = ২।
-- ---------------------------------------------------------------
reset role;
update public.profiles
   set role = 'member', org_id = null, updated_at = now()
 where id::text like '60000000-%'
   and id <> '60000000-0000-4000-8000-000000000003'
   and role <> 'member';

insert into auth.users (id, email, raw_user_meta_data) values
  ('60000000-0000-4000-8000-0000000000c1', 'seat-c1@example.invalid', '{"full_name":"Seat C1"}'::jsonb),
  ('60000000-0000-4000-8000-0000000000c2', 'seat-c2@example.invalid', '{"full_name":"Seat C2"}'::jsonb),
  ('60000000-0000-4000-8000-0000000000c3', 'seat-c3@example.invalid', '{"full_name":"Seat C3"}'::jsonb),
  ('60000000-0000-4000-8000-0000000000c4', 'seat-c4@example.invalid', '{"full_name":"Seat C4"}'::jsonb),
  ('60000000-0000-4000-8000-0000000000c5', 'seat-c5@example.invalid', '{"full_name":"Seat C5"}'::jsonb),
  ('60000000-0000-4000-8000-0000000000c6', 'seat-c6@example.invalid', '{"full_name":"Seat C6"}'::jsonb),
  ('60000000-0000-4000-8000-0000000000c7', 'seat-c7@example.invalid', '{"full_name":"Seat C7"}'::jsonb),
  ('60000000-0000-4000-8000-0000000000c8', 'seat-c8@example.invalid', '{"full_name":"Seat C8"}'::jsonb)
on conflict (id) do nothing;

insert into public.profiles (id, full_name, role, is_active, joined_at) values
  ('60000000-0000-4000-8000-0000000000c1', 'Seat C1', 'member', true, date '2026-01-01'),
  ('60000000-0000-4000-8000-0000000000c2', 'Seat C2', 'member', true, date '2026-01-01'),
  ('60000000-0000-4000-8000-0000000000c3', 'Seat C3', 'member', true, date '2026-01-01'),
  ('60000000-0000-4000-8000-0000000000c4', 'Seat C4', 'member', true, date '2026-01-01'),
  ('60000000-0000-4000-8000-0000000000c5', 'Seat C5', 'member', true, date '2026-01-01'),
  ('60000000-0000-4000-8000-0000000000c6', 'Seat C6', 'member', true, date '2026-01-01'),
  ('60000000-0000-4000-8000-0000000000c7', 'Seat C7', 'member', true, date '2026-01-01'),
  ('60000000-0000-4000-8000-0000000000c8', 'Seat C8', 'member', true, date '2026-01-01')
on conflict (id) do update set
  full_name = excluded.full_name, role = excluded.role,
  is_active = excluded.is_active, joined_at = excluded.joined_at;

-- প্রতিষ্ঠাতা-অভিনেতা
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000003', true);

do $test$
declare
  v_count integer;
  v_err   text;
begin
  -- (ক) প্রতিষ্ঠাতা: ২টি খালি আসন ভরে, তৃতীয়টি আর নয়
  perform public.set_member_role_scoped('60000000-0000-4000-8000-0000000000c1', 'founder', null);
  perform public.set_member_role_scoped('60000000-0000-4000-8000-0000000000c2', 'founder', null);
  select count(*) into v_count from public.profiles where role in ('admin','founder');
  if v_count <> 4 then
    raise exception 'seats: expected 4 founders after filling, found %', v_count;
  end if;

  v_err := null;
  begin
    perform public.set_member_role_scoped('60000000-0000-4000-8000-0000000000c3', 'founder', null);
  exception when check_violation then v_err := sqlerrm;
  end;
  if v_err is null then
    raise exception 'seats: a fifth founder was accepted';
  end if;
  select count(*) into v_count from public.profiles where role in ('admin','founder');
  if v_count <> 4 then
    raise exception 'seats: founder count drifted to % after the rejected attempt', v_count;
  end if;

  -- (খ) সভাপতি: একটিই
  perform public.set_member_role_scoped('60000000-0000-4000-8000-0000000000c4', 'president', null);
  v_err := null;
  begin
    perform public.set_member_role_scoped('60000000-0000-4000-8000-0000000000c5', 'president', null);
  exception when check_violation then v_err := sqlerrm;
  end;
  if v_err is null then
    raise exception 'seats: a second president was accepted';
  end if;
  select count(*) into v_count from public.profiles where role = 'president' and is_active;
  if v_count <> 1 then
    raise exception 'seats: expected 1 president, found %', v_count;
  end if;

  -- (গ) সাধারণ সম্পাদক: একটিই
  perform public.set_member_role_scoped('60000000-0000-4000-8000-0000000000c6', 'general_secretary', null);
  v_err := null;
  begin
    perform public.set_member_role_scoped('60000000-0000-4000-8000-0000000000c7', 'general_secretary', null);
  exception when check_violation then v_err := sqlerrm;
  end;
  if v_err is null then
    raise exception 'seats: a second general secretary was accepted';
  end if;

  -- (ঘ) ক্যাশিয়ার: দুটি, তৃতীয়টি নয়
  perform public.set_member_role_scoped('60000000-0000-4000-8000-0000000000c7', 'cashier', null);
  perform public.set_member_role_scoped('60000000-0000-4000-8000-0000000000c8', 'cashier', null);
  select count(*) into v_count from public.profiles where role = 'cashier' and is_active;
  if v_count <> 2 then
    raise exception 'seats: expected 2 cashiers, found %', v_count;
  end if;
  v_err := null;
  begin
    perform public.set_member_role_scoped('60000000-0000-4000-8000-0000000000c3', 'cashier', null);
  exception when check_violation then v_err := sqlerrm;
  end;
  if v_err is null then
    raise exception 'seats: a third cashier was accepted';
  end if;

  -- (ঙ) ভুল পদ এবং নিজের পদ
  v_err := null;
  begin
    perform public.set_member_role_scoped('60000000-0000-4000-8000-0000000000c3', 'king', null);
  exception when invalid_parameter_value then v_err := sqlerrm;
  end;
  if v_err is null then
    raise exception 'seats: an invalid role was accepted';
  end if;

  v_err := null;
  begin
    perform public.set_member_role_scoped(auth.uid(), 'member', null);
  exception when insufficient_privilege then v_err := sqlerrm;
  end;
  if v_err is null then
    raise exception 'seats: a founder changed their own role';
  end if;

  -- (চ) সহযোগী-প্রতিনিধিত্ব: সংগঠন ছাড়া নয়, সহযোগী-নয় এমন সংগঠনেও নয়
  v_err := null;
  begin
    perform public.set_member_role_scoped('60000000-0000-4000-8000-0000000000c3', 'partner_org', null);
  exception when invalid_parameter_value then v_err := sqlerrm;
  end;
  if v_err is null then
    raise exception 'seats: partner_org accepted without an organization';
  end if;

  -- সহযোগী-নয় এমন সংগঠন §৯-এ যাচাই হয় (সেখানে partner নিজেই হোস্ট সংগঠন
  -- ছুঁতে পারে না)। এখানে কেবল অস্তিত্বহীন সংগঠনের কথা বলা হয়।
  v_err := null;
  begin
    perform public.set_member_role_scoped(
      '60000000-0000-4000-8000-0000000000c3', 'partner_org',
      '00000000-0000-4000-8000-0000000000ff'::uuid
    );
  exception when no_data_found then v_err := sqlerrm;
  end;
  if v_err is null then
    raise exception 'seats: partner_org accepted an unknown organization';
  end if;

  -- সঠিক সহযোগী সংগঠন: অনুমোদিত
  if not public.set_member_role_scoped(
    '60000000-0000-4000-8000-0000000000c3', 'partner_org',
    -- literals: এই রোলের `public.organizations`-এ SELECT নেই
    '70000000-0000-4000-8000-000000000001'::uuid
  ) then
    raise exception 'seats: a valid partner_org assignment was refused';
  end if;
end;
$test$;

-- (ছ) আমন্ত্রণ গ্রহণের সময় পদ-সীমা আবার যাচাই হয়
-- এখন সভাপতি, সাধারণ সম্পাদক ও ক্যাশিয়ার — তিনটি আসনই পূর্ণ। প্রতিষ্ঠাতা
-- এই তিন পদের আমন্ত্রণ দিতেই পারেন (আসন খালি হওয়ার অপেক্ষায়), কিন্তু
-- গ্রহণের মুহূর্তে তিনটিই ব্যর্থ হওয়া উচিত।
--
-- সাধারণ সম্পাদকের সারিটি স্থায়ী: এই সুইটের আগে `accept_invitation()`
-- কেবল সভাপতি ও ক্যাশিয়ার গুনত, ফলে আমন্ত্রণপথে দ্বিতীয় সাধারণ সম্পাদক
-- তৈরি হয়েই যেত। ভবিষ্যতে কেউ সীমা সরালে এখানেই ধরা পড়বে।
reset role;
create temp table seat_invites (label text primary key, token uuid not null) on commit drop;
-- SET ROLE করার পরে অস্থায়ী টেবিলে লেখার অনুমতি লাগে
grant select, insert on seat_invites to authenticated;

set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000003', true);
do $test$
declare v_ok boolean;
begin
  insert into seat_invites (label, token)
  select 'president', token from public.create_invitation(
    'president', 'seat-c3@example.invalid', null, null, 'seat overflow test', 7
  );
  insert into seat_invites (label, token)
  select 'cashier', token from public.create_invitation(
    'cashier', 'seat-c3@example.invalid', null, null, 'seat overflow test', 7
  );
  -- সাধারণ সম্পাদক: এই আসনটিই একদিন বাদ পড়েছিল — `accept_invitation()`
  -- কেবল সভাপতি ও ক্যাশিয়ার গুনত, তাই আমন্ত্রণপথে দ্বিতীয় সাধারণ
  -- সম্পাদক তৈরি হয়ে যেত (phase6-11-এ সারানো হয়েছে)।
  insert into seat_invites (label, token)
  select 'general_secretary', token from public.create_invitation(
    'general_secretary', 'seat-c3@example.invalid', null, null, 'seat overflow test', 7
  );
  -- আমন্ত্রণ তৈরি হওয়া নিজেই ঠিক আছে (আসন খালি থাকতে পারে)
  if (select count(*) from seat_invites) <> 3 then
    raise exception 'seats: could not create the overflow invitations (found %)',
      (select count(*) from seat_invites);
  end if;
end;
$test$;

select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-0000000000c3', true);
do $test$
declare v_role text; v_err text;
begin
  v_err := null;
  begin
    perform * from public.accept_invitation((select token from seat_invites where label = 'president'));
  exception when check_violation then v_err := sqlerrm;
  end;
  if v_err is null then
    raise exception 'seats: accepted a president invitation past the seat limit';
  end if;
  select role into v_role from public.profiles where id = auth.uid();
  if v_role <> 'member' then
    raise exception 'seats: failed accept still changed the role to %', v_role;
  end if;

  v_err := null;
  begin
    perform * from public.accept_invitation((select token from seat_invites where label = 'cashier'));
  exception when check_violation then v_err := sqlerrm;
  end;
  if v_err is null then
    raise exception 'seats: accepted a cashier invitation past the seat limit';
  end if;
  select role into v_role from public.profiles where id = auth.uid();
  if v_role <> 'member' then
    raise exception 'seats: failed cashier accept changed the role to %', v_role;
  end if;

  v_err := null;
  begin
    perform * from public.accept_invitation((select token from seat_invites where label = 'general_secretary'));
  exception when check_violation then v_err := sqlerrm;
  end;
  if v_err is null then
    raise exception 'seats: accepted a general secretary invitation past the seat limit';
  end if;
  select role into v_role from public.profiles where id = auth.uid();
  if v_role <> 'member' then
    raise exception 'seats: failed GS accept changed the role to %', v_role;
  end if;
end;
$test$;
reset role;

-- ⚠️ এই গণনাটি `reset role`-এর **পরে**: উপরের ব্লকে চলছে `seat-c3`, যিনি
-- সাধারণ সদস্য, আর `profiles`-এর RLS (`id = auth.uid() or is_staff()`)
-- তাকে অন্যের সারি দেখায় না — ফলে সেখানে গুনলে সবসময় `0` আসে আর সুইট
-- ভুলভাবে ব্যর্থ হয় ("০ জন সাধারণ সম্পাদক"), অথচ আসনটি পূর্ণই ছিল।
do $test$
declare v_gs bigint;
begin
  select count(*) into v_gs from public.profiles
   where role = 'general_secretary' and is_active;
  if v_gs <> 1 then
    raise exception 'seats: there are now % active general secretaries', v_gs;
  end if;
end;
$test$;
reset role;

-- ---------------------------------------------------------------
-- ১২-ক) পুনরায় সক্রিয় করলেও আসন-সীমা মানতে হয়
--
-- `set_member_status()` চতুর্থ জায়গা যেখানে সীমা যাচাই হয়: পদ বদল, আমন্ত্রণ
-- গ্রহণ, এবং **নিষ্ক্রিয় অ্যাকাউন্ট ফের চালু করা**। শেষটি সহজেই বাদ পড়ে —
-- নিষ্ক্রিয় থাকা অবস্থায় আসনটি খালি দেখায়, তাই না-দেখলে একজন চতুর্থ
-- ক্যাশিয়ার বা দ্বিতীয় সভাপতি ফিরিয়ে আনা যেত।
-- ---------------------------------------------------------------
reset role;
update public.profiles
   set role = 'member', org_id = null
 where id::text like '60000000-%'
   and id <> '60000000-0000-4000-8000-000000000003'
   and role <> 'member';

insert into auth.users (id, email, raw_user_meta_data) values
  ('60000000-0000-4000-8000-0000000000d1', 'seat-d1@example.invalid', '{"full_name":"Seat D1"}'::jsonb),
  ('60000000-0000-4000-8000-0000000000d2', 'seat-d2@example.invalid', '{"full_name":"Seat D2"}'::jsonb),
  ('60000000-0000-4000-8000-0000000000d3', 'seat-d3@example.invalid', '{"full_name":"Seat D3"}'::jsonb)
on conflict (id) do nothing;

insert into public.profiles (id, full_name, role, is_active, joined_at) values
  -- দুটি সক্রিয় ক্যাশিয়ার: আসন ফুল
  ('60000000-0000-4000-8000-0000000000d1', 'Seat D1', 'cashier', true,  date '2026-01-01'),
  ('60000000-0000-4000-8000-0000000000d2', 'Seat D2', 'cashier', true,  date '2026-01-01'),
  -- তৃতীয়জন নিষ্ক্রিয় ক্যাশিয়ার: জাগিয়ে তুললে সীমা ভাঙবে
  ('60000000-0000-4000-8000-0000000000d3', 'Seat D3', 'cashier', false, date '2026-01-01')
on conflict (id) do update set role = excluded.role, is_active = excluded.is_active;

set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000003', true);

do $test$
declare
  v_active boolean;
  v_count  bigint;
  v_err    text;
begin
  -- (ক) নিষ্ক্রিয় ক্যাশিয়ার ফের চালু করা যাবে না — আসন ইতিমধ্যে পূর্ণ
  v_err := null;
  begin
    perform public.set_member_status('60000000-0000-4000-8000-0000000000d3', true);
  exception when check_violation then v_err := sqlerrm;
  end;
  if v_err is null then
    raise exception 'seats: reactivated a third active cashier';
  end if;
  select is_active into v_active
    from public.profiles where id = '60000000-0000-4000-8000-0000000000d3';
  if v_active then
    raise exception 'seats: reactivation failed but the account is active anyway';
  end if;

  -- (খ) নিষ্ক্রিয় করা সবসময় অনুমোদিত — তাহলে আসন খালি হয়
  perform public.set_member_status('60000000-0000-4000-8000-0000000000d2', false);
  select count(*) into v_count from public.profiles
   where role = 'cashier' and is_active;
  if v_count <> 1 then
    raise exception 'seats: expected 1 active cashier after deactivation, found %', v_count;
  end if;

  -- (গ) এখন আসন খালি, তাই ফেরানো যাবে
  perform public.set_member_status('60000000-0000-4000-8000-0000000000d3', true);
  select count(*) into v_count from public.profiles
   where role = 'cashier' and is_active;
  if v_count <> 2 then
    raise exception 'seats: expected 2 active cashiers after refilling, found %', v_count;
  end if;

  -- (ঘ) প্রতিষ্ঠাতাকে নিষ্ক্রিয় করা যায় না (পদ-হস্তান্তর প্রক্রিয়া লাগে)
  -- §১২-এর পরে c1 হয়তো অন্য পদে; তাই আগে নিশ্চিতভাবে প্রতিষ্ঠাতা বানানো হয়।
  perform public.set_member_role_scoped(
    '60000000-0000-4000-8000-0000000000d1', 'founder', null
  );
  v_err := null;
  begin
    perform public.set_member_status('60000000-0000-4000-8000-0000000000d1', false);
  exception when insufficient_privilege then v_err := sqlerrm;
  end;
  if v_err is null then
    raise exception 'seats: deactivated a founder account';
  end if;
end;
$test$;
reset role;

-- ---------------------------------------------------------------
-- ১৩) সহযোগী সংগঠনের পুরো জীবনচক্র
--
-- ধাপ ৩-এ সংগঠন, প্রতিনিধি ও সাসপেনশন এসেছে, কিন্তু "শুরু থেকে শেষ" একসঙ্গে
-- কোথাও যাচাই হয়নি। এখানে তা-ই: প্রতিষ্ঠাতা সংগঠন বানান → প্রতিনিধি নিয়োগ →
-- প্রাপ্ত ডেটা সীমিত → সাসপেন্ড → সব বন্ধ → আবার চালু → সব ফিরে আসে।
--
-- সাসপেনশনের আসল প্রহরী `has_permission()`: সেখানে
-- `organizations.status = 'active'` শর্ত আছে। `my_org_id()` শুধু
-- `profiles.org_id` ফেরায় — তাই সংগঠনের সারি পড়া গেলেও
-- `has_permission('donors.manage', org)` মিথ্যা হয়ে যায়, আর
-- `Own or permitted donor read` নীতি তখন কোনো সারি দেয় না।
-- ---------------------------------------------------------------
reset role;
insert into public.organizations (id, name, slug, type, status) values
  ('70000000-0000-4000-8000-0000000000e1', 'Lifecycle Org', 'lifecycle-org', 'partner', 'active')
on conflict (id) do nothing;

insert into auth.users (id, email, raw_user_meta_data) values
  ('60000000-0000-4000-8000-0000000000e1', 'lifecycle-rep@example.invalid', '{"full_name":"Lifecycle Rep"}'::jsonb)
on conflict (id) do nothing;

insert into public.profiles (id, full_name, role, org_id, is_active, joined_at) values
  ('60000000-0000-4000-8000-0000000000e1', 'Lifecycle Rep', 'member', null, true, date '2026-01-01')
on conflict (id) do update set
  full_name = excluded.full_name, role = excluded.role, org_id = excluded.org_id,
  is_active = excluded.is_active, joined_at = excluded.joined_at;

insert into public.donors (id, full_name, phone, blood_group, upazila, org_id) values
  ('90000000-0000-4000-8000-0000000000e1', 'Lifecycle Donor', '+8801700000001', 'O+', 'সুনামগঞ্জ সদর',
   '70000000-0000-4000-8000-0000000000e1')
on conflict (id) do nothing;

-- (ক) প্রতিষ্ঠাতা প্রতিনিধি নিয়োগ দেন
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000003', true);
do $test$
begin
  if not public.set_member_role_scoped(
    '60000000-0000-4000-8000-0000000000e1', 'partner_org',
    '70000000-0000-4000-8000-0000000000e1'::uuid
  ) then
    raise exception 'lifecycle: could not appoint the partner representative';
  end if;
end;
$test$;

-- (খ) সক্রিয় অবস্থায় প্রতিনিধি নিজের সংগঠনের দাতা দেখেন, অন্যের নয়
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-0000000000e1', true);
do $test$
declare v_own bigint; v_others bigint;
begin
  select count(*) into v_own from public.donors
   where org_id = '70000000-0000-4000-8000-0000000000e1';
  if v_own < 1 then
    raise exception 'lifecycle: active representative cannot see their own donors';
  end if;

  select count(*) into v_others from public.donors
   where org_id is not null
     and org_id <> '70000000-0000-4000-8000-0000000000e1';
  if v_others <> 0 then
    raise exception 'lifecycle: representative saw % rows from other organizations', v_others;
  end if;

  if not public.has_permission('donors.manage', '70000000-0000-4000-8000-0000000000e1'::uuid) then
    raise exception 'lifecycle: active representative lacks donors.manage on their own org';
  end if;

  -- ইতিবাচক নিয়ন্ত্রণ: সক্রিয় থাকা অবস্থায় নাম বদলানো **যায়**। এই ধাপটি
  -- না থাকলে নিচের "সাসপেন্ডে বন্ধ" পরীক্ষাটি এমন একটি ফাংশনেও পাস করত
  -- যেটি সবসময় ব্যর্থ হয়।
  if not public.update_organization_profile(
    '70000000-0000-4000-8000-0000000000e1'::uuid, 'Lifecycle Org Active Edit', null
  ) then
    raise exception 'lifecycle: active representative could not rename their own organization';
  end if;
end;
$test$;

-- (গ) প্রতিষ্ঠাতা সংগঠনটি সাসপেন্ড করেন → প্রতিনিধির সব বন্ধ
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000003', true);
do $test$
begin
  if not public.set_partner_organization_status(
    '70000000-0000-4000-8000-0000000000e1'::uuid, 'suspended'
  ) then
    raise exception 'lifecycle: could not suspend the organization';
  end if;
end;
$test$;

-- ⚠️ `reset role` একাই যথেষ্ট নয়: সেটি করলে আবার **টেবিলের মালিক**
-- (postgres) হয়ে যাওয়া যায়, আর মালিক RLS এড়িয়ে যায় (`force row level
-- security` নেই)। তাই `set local role authenticated` আবার দিতে হয় —
-- নইলে সাসপেন্ডেড প্রতিনিধি "সব দাতা দেখছেন" বলে মিথ্যা ব্যর্থতা আসে,
-- আর `update_organization_profile`-ও মালিকের অধীনে চলায় ফলাফল এলোমেলো হয়।
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-0000000000e1', true);
do $test$
declare v_own bigint; v_blocked boolean := false;
begin
  select count(*) into v_own from public.donors
   where org_id = '70000000-0000-4000-8000-0000000000e1';
  if v_own <> 0 then
    raise exception 'lifecycle: suspended representative still sees % donor rows', v_own;
  end if;

  if public.has_permission('donors.manage', '70000000-0000-4000-8000-0000000000e1'::uuid) then
    raise exception 'lifecycle: suspended representative still holds donors.manage';
  end if;

  begin
    perform public.update_organization_profile(
      '70000000-0000-4000-8000-0000000000e1'::uuid, 'Renamed While Suspended', null
    );
  exception when insufficient_privilege then v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'lifecycle: suspended representative renamed their organization';
  end if;

  -- সংগঠন-নির্বাচক তালিকা থেকেও বাদ
  if exists (
    select 1 from public.get_partner_org_picker()
     where id = '70000000-0000-4000-8000-0000000000e1'
  ) then
    raise exception 'lifecycle: suspended organization still appears in the picker';
  end if;
end;
$test$;

-- বাতিল হওয়া নাম-বদলটি **সত্যিই** কিছু বদলায়নি, আর স্টাফ তখনও পারমিট রাখেন
-- (`organizations.manage` সাসপেন্ডের সাথে যায় না — ঠিকই আছে, কারণ স্টাফকেই
-- সাসপেন্ড করা সংগঠন শুধরে দেওয়ার ক্ষমতা রাখতে হয়)।
reset role;
do $test$
declare v_name text;
begin
  select name into v_name from public.organizations
   where id = '70000000-0000-4000-8000-0000000000e1';
  if v_name <> 'Lifecycle Org Active Edit' then
    raise exception 'lifecycle: the refused rename still changed the name to %', v_name;
  end if;
end;
$test$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000003', true);
do $test$
begin
  if not public.update_organization_profile(
    '70000000-0000-4000-8000-0000000000e1'::uuid, 'Lifecycle Org Staff Edit', null
  ) then
    raise exception 'lifecycle: staff could not correct a suspended organization';
  end if;
end;
$test$;
reset role;

-- (ঘ) আবার চালু → সব ফিরে আসে
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000003', true);
do $test$
begin
  if not public.set_partner_organization_status(
    '70000000-0000-4000-8000-0000000000e1'::uuid, 'active'
  ) then
    raise exception 'lifecycle: could not reactivate the organization';
  end if;
end;
$test$;

reset role;
select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-0000000000e1', true);
set local role authenticated;
do $test$
declare v_own bigint;
begin
  select count(*) into v_own from public.donors
   where org_id = '70000000-0000-4000-8000-0000000000e1';
  if v_own < 1 then
    raise exception 'lifecycle: donors did not come back after reactivation';
  end if;
  if not public.has_permission('donors.manage', '70000000-0000-4000-8000-0000000000e1'::uuid) then
    raise exception 'lifecycle: donors.manage did not come back after reactivation';
  end if;
end;
$test$;
reset role;

-- কিছুই টেকানো হয় না — লাইভ ডেটা অপরিবর্তিত
rollback;
