-- =====================================================================
--  ধাপ ৮ — পাবলিক ফর্মের লেখার সীমা (Phase 8)
--
--  কী যাচাই করে (১২ ডিসেম্বর ২০২৬-এ লাইভে পাওয়া ফাঁক):
--    ১. `anon` ভলান্টিয়ার-ফর্মের বাইরের কলাম লিখতে পারে না — status ও
--       deleted_at সরাসরি বসানো আর যায় না, শুধু স্বাভাবিক ফর্ম চলে।
--    ২. নতুন ভলান্টিয়ার সবসময় সক্রিয়, আর নাম/উপজিলা/ভূমিকা ট্রিম হয়।
--    ৩. নিজের শেষ হওয়া ব্লাড-অনুরোধ আবার খোলা যায় না (স্টাফ পারে),
--       কিন্তু নিজের চলতি অনুরোধ সম্পাদনা করা আগের মতোই চলে।
--    ৪. `blood_requests`-এ নাম/স্ট্যাটাস/ইউনিটের সীমা বসানো আছে।
--    ৫. SECURITY DEFINER সহায়ক ফাংশনে `search_path` পিন করা।
--
--  সব কিছু একটিই transaction-এ, শেষে `rollback` — লাইভ ডেটা ছোঁয়া হয় না।
--
--  চালান (কিছুই বদলায় না):
--    psql -v ON_ERROR_STOP=1 -f supabase/tests/phase8-form-privileges.sql
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- ১) anon-এর ভলান্টিয়ার-লেখা: কেবল ফর্মের কলাম
-- ---------------------------------------------------------------------
-- লাইভে প্রমাণিত ফাঁক: RLS নীতি ছিল `with check (true)`, আর `anon`-এর
-- টেবিল-স্তরের INSERT ছিল — তাই `status` বা `deleted_at` বসিয়ে ভলান্টিয়ার
-- রেকর্ড লুকানো/নিষ্ক্রিয় করা যেত। এখন কলাম-স্তরের গ্র্যান্ট।
do $test$
declare
  v_status_refused boolean := false;
  v_deleted_refused boolean := false;
  v_form_ok text;
begin
  -- টেবিল-স্তরের INSERT থাকলে সেটাই আগে ধরা পড়ুক
  if has_table_privilege('anon', 'public.volunteers', 'INSERT') then
    raise exception 'volunteers: anon still holds table-level INSERT';
  end if;
  if not has_column_privilege('anon', 'public.volunteers', 'full_name', 'INSERT') then
    raise exception 'volunteers: the public form can no longer write full_name';
  end if;

  set local role anon;
  begin
    insert into public.volunteers (full_name, phone, status)
    values ('Phase8 probe', '01999000101', 'inactive');
  exception when insufficient_privilege then
    v_status_refused := true;
  end;
  begin
    insert into public.volunteers (full_name, phone, deleted_at)
    values ('Phase8 probe', '01999000102', now());
  exception when insufficient_privilege then
    v_deleted_refused := true;
  end;
  -- ⚠️ RETURNING ব্যবহার করা যাবে না: `anon`-এর টেবিলে SELECT নেই, আর
  -- RETURNING-এর জন্য SELECT লাগে — নইলে ফর্ম ঠিক থাকলেও পরীক্ষাটি
  -- "permission denied for table volunteers" দিয়ে ব্যর্থ হয়। তাই লেখার পরে
  -- স্টাফ হিসেবে পড়ে দেখি।
  begin
    insert into public.volunteers (full_name, phone, email, upazila, role)
    values ('  Phase8 probe  ', '01999000103', 'probe@example.com', '  সদর  ', '  মাঠকর্মী  ');
  exception when others then
    raise exception 'volunteers: the normal form was refused — %', sqlerrm;
  end;
  reset role;

  select full_name || '|' || upazila || '|' || coalesce(role, '')
    into v_form_ok
    from public.volunteers
   where phone = '01999000103';

  if not v_status_refused then
    raise exception 'volunteers: anon could still choose the status column';
  end if;
  if not v_deleted_refused then
    raise exception 'volunteers: anon could still set deleted_at';
  end if;
  if v_form_ok is distinct from 'Phase8 probe|সদর|মাঠকর্মী' then
    raise exception 'volunteers: the stored row was "%", expected trimmed values', v_form_ok;
  end if;
end;
$test$;

-- ---------------------------------------------------------------------
-- ২) নতুন ভলান্টিয়ারের স্ট্যাটাস ডিফল্টই 'active'
-- ---------------------------------------------------------------------
do $test$
declare
  v_status text;
begin
  set local role anon;
  insert into public.volunteers (full_name, phone)
  values ('Phase8 default', '01999000104');
  reset role;

  select status into v_status from public.volunteers where phone = '01999000104';

  if v_status <> 'active' then
    raise exception 'volunteers: a new application got status "%"', v_status;
  end if;
end;
$test$;

-- ---------------------------------------------------------------------
-- ৩) শেষ হওয়া অনুরোধ নিজে খোলা যায় না, চলতি অনুরোধ সম্পাদনা চলে
-- ---------------------------------------------------------------------
do $test$
declare
  v_member uuid;
  v_id uuid := '60000000-0000-4000-8000-000000000801';
  v_reopened boolean := false;
  v_edit_ok boolean := false;
begin
  select id into v_member from public.profiles
   where role = 'member' and is_active order by id limit 1;
  if v_member is null then
    raise exception 'requests: no active member to test with';
  end if;

  insert into public.blood_requests (
    id, patient_name, blood_group, units_needed, hospital, district,
    upazila, needed_date, contact_name, contact_phone, hemoglobin, status,
    requested_by
  ) values (
    v_id, 'Phase8 Patient', 'B+', 1, 'Phase8 Hospital', 'সুনামগঞ্জ',
    'সদর', current_date + 2, 'Phase8 Contact', '01999000105', '12',
    'completed', v_member
  );

  set local role authenticated;
  perform set_config('request.jwt.claim.sub', v_member::text, true);

  begin
    update public.blood_requests set status = 'approved' where id = v_id;
  exception when insufficient_privilege then
    v_reopened := true;
  end;

  begin
    update public.blood_requests set hospital = 'Phase8 Hospital 2' where id = v_id;
    v_edit_ok := true;
  exception when others then
    raise exception 'requests: the requester could not edit their own request — %', sqlerrm;
  end;

  reset role;

  if not v_reopened then
    raise exception 'requests: the requester reopened a finished request';
  end if;
  if not v_edit_ok then
    raise exception 'requests: editing an own request stopped working';
  end if;
end;
$test$;

-- ---------------------------------------------------------------------
-- ৪) blood_requests-এর সীমা (নাম, স্ট্যাটাস, ইউনিট)
-- ---------------------------------------------------------------------
do $test$
declare
  v_names boolean := false;
  v_status boolean := false;
  v_units boolean := false;
begin
  begin
    insert into public.blood_requests (
      patient_name, blood_group, units_needed, hospital, district, upazila,
      needed_date, contact_name, contact_phone, hemoglobin, status
    ) values (
      'X', 'B+', 1, 'Phase8 Hospital', 'সুনামগঞ্জ', 'সদর', current_date + 1,
      'Phase8 Contact', '01999000106', '12', 'approved'
    );
  exception when check_violation then
    v_names := true;
  end;

  begin
    insert into public.blood_requests (
      patient_name, blood_group, units_needed, hospital, district, upazila,
      needed_date, contact_name, contact_phone, hemoglobin, status
    ) values (
      'Phase8 Patient', 'B+', 0, 'Phase8 Hospital', 'সুনামগঞ্জ', 'সদর',
      current_date + 1, 'Phase8 Contact', '01999000107', '12', 'approved'
    );
  exception when check_violation then
    v_units := true;
  end;

  begin
    insert into public.blood_requests (
      patient_name, blood_group, units_needed, hospital, district, upazila,
      needed_date, contact_name, contact_phone, hemoglobin, status
    ) values (
      'Phase8 Patient', 'B+', 1, 'Phase8 Hospital', 'সুনামগঞ্জ', 'সদর',
      current_date + 1, 'Phase8 Contact', '01999000108', '12', 'whatever'
    );
  exception when check_violation then
    v_status := true;
  end;

  if not v_names then
    raise exception 'requests: a one-character patient name was accepted';
  end if;
  if not v_units then
    raise exception 'requests: zero units was accepted';
  end if;
  if not v_status then
    raise exception 'requests: an unknown status was accepted';
  end if;

  -- সীমাগুলো কেবল বসানো নয়, যাচাইও করা (validated) — নইলে পুরোনো সারি
  -- কখনোই মিলত না, আর সেটি কেউ খেয়াল করত না।
  if exists (
    select 1 from pg_constraint
     where conrelid = 'public.blood_requests'::regclass
       and conname in (
         'blood_requests_names_check',
         'blood_requests_status_check',
         'blood_requests_units_check'
       )
       and not convalidated
  ) then
    raise exception 'requests: a check constraint on blood_requests is still not validated';
  end if;
end;
$test$;

-- ---------------------------------------------------------------------
-- ৫) SECURITY DEFINER সহায়ক ফাংশনে search_path পিন করা
-- ---------------------------------------------------------------------
do $test$
declare
  v_missing text;
begin
  select string_agg(p.proname, ', ' order by p.proname) into v_missing
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.prosecdef
     and p.prokind = 'f'
     and (p.proconfig is null
          or not exists (
            select 1 from unnest(p.proconfig) c where c like 'search_path=%'
          ));
  if v_missing is not null then
    raise exception 'functions: SECURITY DEFINER without a pinned search_path: %', v_missing;
  end if;
end;
$test$;

-- কিছুই টেকানো হয় না — লাইভ ডেটা অপরিবর্তিত
rollback;
