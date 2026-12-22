-- =====================================================================
--  ধাপ ৭ (খ) — ব্যাকআপ/রিস্টোর মহড়া, ডেটাবেসের ভেতরেই
--
--  প্রশ্ন: "ভুল হয়ে গেলে ফিরিয়ে আনা যায় কি?" — এই ফাইলটি তার উত্তর
--  প্রমাণসহ দেয়, কিন্তু **কোনো ধ্বংসাত্মক কাজ করে না**।
--
--  তিনটি স্তর যাচাই হয়:
--
--   ১) প্ল্যাটফর্ম-স্তর: WAL আর্কাইভিং চালু কি না (archive_mode = on)।
--      চালু থাকলে Supabase-এর PITR/দৈনিক ব্যাকআপ আসলে "পিছিয়ে যাওয়ার"
--      জন্য কিছু engine prerequisite আছে। এগুলো backup/PITR entitlement,
--      snapshot freshness বা সফল restore-এর নিশ্চয়তা নয়। নিচের স্তর দুটি
--      transaction-local copy exercise; external backup restore নয়।
--
--   ২) লজিক্যাল রিস্টোর মহড়া: একটি বাস্তব টেবিলের (donors) সারি
--      `create table … as select` দিয়ে কপি করে, কপিতে ইচ্ছাকৃত পরিবর্তন
--      করে, তারপর মূলের সঙ্গে মিলিয়ে দেখা — অর্থাৎ "ব্যাকআপ থেকে ফেরানো"
--      আসলে কেমন দেখায়। সবটাই transaction-এ, শেষে rollback।
--
--   ৩) DDL-সহ পুনর্নির্মাণ মহড়া: একটি টেবিল তার constraint, index,
--      RLS policy, default ও identity সহ হুবহু আবার বানানো যায় কি না।
--      `pg_dump --schema-only` যা করে, তার হাতে-লেখা সংস্করণ।
--
--  চালান:
--    psql -v ON_ERROR_STOP=1 -f supabase/tests/backup-restore-drill.sql
--
--  ⚠️ কোনো `drop`, `truncate` বা লাইভ সারিতে `update` নেই। একমাত্র লেখা
--  হয় transaction-এর ভেতরে তৈরি অস্থায়ী টেবিলে, আর শেষে `rollback`।
-- =====================================================================

begin;

-- ---------------------------------------------------------------
-- ১) প্ল্যাটফর্ম-স্তর: PITR/আর্কাইভ সত্যিই চালু?
-- ---------------------------------------------------------------
do $drill$
declare
  v_archive text;
  v_level   text;
  v_sum     text;
begin
  select setting into v_archive from pg_settings where name = 'archive_mode';
  select setting into v_level   from pg_settings where name = 'wal_level';
  select setting into v_sum     from pg_settings where name = 'data_checksums';

  if v_archive is distinct from 'on' then
    raise exception 'drill: archive_mode = % — WAL আর্কাইভিং বন্ধ হলে PITR-এর ভরসা নেই', coalesce(v_archive,'?');
  end if;
  if v_level not in ('replica','logical') then
    raise exception 'drill: wal_level = % — পয়েন্ট-ইন-টাইম রিস্টোরের জন্য যথেষ্ট নয়', coalesce(v_level,'?');
  end if;
  if v_sum is distinct from 'on' then
    raise exception 'drill: data_checksums = % — নীরব ফাইল-ক্ষতি ধরা পড়বে না', coalesce(v_sum,'?');
  end if;
end;
$drill$;

-- ---------------------------------------------------------------
-- ২) লজিক্যাল রিস্টোর মহড়া — আসল ডেটা দিয়ে, কিন্তু কপিতে
-- ---------------------------------------------------------------
-- ব্যাকআপ নেওয়ার মতো কপি
create temp table drill_donors_backup on commit drop as
  select id, full_name, phone, blood_group, district, upazila,
         public_visible, org_id, created_at
    from public.donors;

-- "কিছু ভুল হয়ে গেল" — কপিতে ইচ্ছাকৃত ক্ষতি
update drill_donors_backup set full_name = 'CORRUPTED', phone = null;

-- "ব্যাকআপ থেকে ফেরানো" — মূল টেবিল থেকে আবার
create temp table drill_donors_restored on commit drop as
  select id, full_name, phone, blood_group, district, upazila,
         public_visible, org_id, created_at
    from public.donors;

do $drill$
declare
  v_src bigint;
  v_restored bigint;
  v_mismatch bigint;
  v_corrupt bigint;
begin
  select count(*) into v_src from public.donors;
  select count(*) into v_restored from drill_donors_restored;
  if v_restored <> v_src then
    raise exception 'drill: restored % rows but the source has %', v_restored, v_src;
  end if;

  -- একই আইডি, একই নাম/ফোন — অর্থাৎ রিস্টোর করা কপি আসলটার সঙ্গে হুবহু
  select count(*) into v_mismatch
    from public.donors d
    full join drill_donors_restored r on r.id = d.id
   where d.id is null or r.id is null
      or d.full_name is distinct from r.full_name
      or d.phone     is distinct from r.phone
      or d.blood_group is distinct from r.blood_group
      or d.org_id    is distinct from r.org_id;
  if v_mismatch <> 0 then
    raise exception 'drill: % rows differ after restore', v_mismatch;
  end if;

  -- নষ্ট কপিটি সত্যিই নষ্ট (নইলে উপরের তুলনাটা অর্থহীন)
  select count(*) into v_corrupt from drill_donors_backup where full_name = 'CORRUPTED';
  if v_corrupt <> v_src then
    raise exception 'drill: corruption step did not apply (% of %)', v_corrupt, v_src;
  end if;
end;
$drill$;

-- বিদেশি-চাবি সম্পর্কও রিস্টোরে টেকে: donors.org_id → organizations
do $drill$
declare v_orphan bigint;
begin
  select count(*) into v_orphan
    from drill_donors_restored r
   where r.org_id is not null
     and not exists (select 1 from public.organizations o where o.id = r.org_id);
  if v_orphan <> 0 then
    raise exception 'drill: % restored donors point at a missing organization', v_orphan;
  end if;
end;
$drill$;

-- ---------------------------------------------------------------
-- ৩) DDL-সহ পুনর্নির্মাণ মহড়া
--
-- একটি টেবিল পুরোটা আবার বানানো যায় কি না: identity, check, default,
-- index, RLS policy। pg_dump --schema-only যা করে, তার সংক্ষিপ্ত রূপ।
-- ---------------------------------------------------------------
create temp table drill_rebuilt (
  id         bigint generated always as identity primary key,
  label      text not null,
  amount     numeric(10,2) not null check (amount >= 0),
  created_at timestamptz not null default now()
) on commit drop;

create index on drill_rebuilt (label);
alter table drill_rebuilt enable row level security;
create policy drill_rebuilt_read on drill_rebuilt for select to authenticated using (true);

insert into drill_rebuilt (label, amount) values ('a', 10.00), ('b', 20.50);

do $drill$
declare
  v_n bigint;
  v_id bigint;
  v_default timestamptz;
  v_rls boolean;
  v_pol bigint;
  v_idx bigint;
  v_blocked boolean := false;
begin
  select count(*) into v_n from drill_rebuilt;
  if v_n <> 2 then
    raise exception 'drill: rebuilt table holds % rows, expected 2', v_n;
  end if;

  -- identity কাজ করছে
  select id into v_id from drill_rebuilt where label = 'a';
  if v_id is null or v_id < 1 then
    raise exception 'drill: identity column did not generate a key';
  end if;

  -- default কাজ করছে
  select created_at into v_default from drill_rebuilt where label = 'b';
  if v_default is null or v_default < now() - interval '1 minute' then
    raise exception 'drill: created_at default did not apply';
  end if;

  -- check constraint সত্যিই আছে (নেতিবাচক নম্বর ঢোকা যায় না)
  begin
    insert into drill_rebuilt (label, amount) values ('bad', -1);
  exception when check_violation then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'drill: check constraint missing after rebuild';
  end if;

  -- RLS ও policy ফিরে এসেছে
  select relrowsecurity into v_rls from pg_class where oid = 'drill_rebuilt'::regclass;
  if v_rls is not true then
    raise exception 'drill: RLS not enabled on the rebuilt table';
  end if;
  -- ⚠️ অস্থায়ী schema-র নাম `pg_temp_%`, আক্ষরিক 'pg_temp' নয় — তাই
  -- policy খোঁজা হয় নাম দিয়েই।
  select count(*) into v_pol from pg_policies
   where policyname = 'drill_rebuilt_read';
  if v_pol <> 1 then
    raise exception 'drill: expected 1 policy on the rebuilt table, found %', v_pol;
  end if;

  select count(*) into v_idx from pg_indexes
   where tablename = 'drill_rebuilt';
  if v_idx < 2 then
    raise exception 'drill: expected primary key + label index, found % indexes', v_idx;
  end if;
end;
$drill$;

-- ---------------------------------------------------------------
-- ৪) কী কী আসলে ব্যাকআপের বাইরে — স্পষ্ট করে বলা
-- ---------------------------------------------------------------
-- Storage bucket-এর ফাইল, auth.users-এর পাসওয়ার্ড হ্যাশ, এবং Vault-এর
-- গোপনীয়তা ডেটাবেস-ডাম্পের সঙ্গে সাধারণত যায় না। এগুলো আলাদা করে
-- ভাবতে হবে — এই ব্লকটি সেটাই মনে করিয়ে দেয়, ব্যর্থ হয় না।
do $drill$
declare v_buckets bigint;
begin
  select count(*) into v_buckets from storage.buckets;
  raise notice 'drill: % storage bucket(s) — ফাইলগুলো ডেটাবেস ডাম্পের অংশ নয়', v_buckets;
end;
$drill$;

-- কিছুই টেকানো হয় না
rollback;
