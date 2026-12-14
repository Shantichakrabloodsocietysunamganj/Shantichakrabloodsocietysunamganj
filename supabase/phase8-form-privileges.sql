-- =====================================================================
--  PHASE 8 — self-service writes the public form should not control
--  ---------------------------------------------------------------------
--  চালানোর আগে: schema.sql → … → phase7-founder-decisions.sql, তারপর এই ফাইল।
--  নিরাপদে বারবার চালানো যায় (idempotent)।
--
--  কী সমস্যা ছিল (১২ ডিসেম্বর ২০২৬, লাইভে প্রমাণ করে):
--
--    volunteers টেবিলে `anon`-এর টেবিল-স্তরের INSERT ছিল, RLS নীতি ছিল
--    `with check (true)` — অর্থাৎ **যেকোনো কলাম**। লগআউট অবস্থায় (anon key
--    দিয়েই) এই লেখা গ্রহণযোগ্য হয়েছিল:
--      insert ... (full_name, phone, status)        values (..., 'inactive')
--      insert ... (full_name, phone, deleted_at)    values (..., now())
--    — অর্থাৎ যে কেউ চাইলে ভলান্টিয়ার-তালিকা থেকে রেকর্ড লুকাতে পারত, বা
--    ভুল অবস্থায় বসাতে পারত। অথচ ফর্মটি কেবল name/phone/email/upazila/role
--    পাঠায়। donors টেবিলে ঠিক এই ভুলটা আগেই ঠিক করা হয়েছিল (কলাম-স্তরের
--    গ্র্যান্ট), volunteers-এ থেকে গিয়েছিল।
--
--  একই কারণে `impact_stats()`-এর auth.uid() ছাড়া ব্যবহারযোগ্য হওয়াটা
--  public ফর্মের জন্য দরকার, তাই সেটি অপরিবর্তিত — কিন্তু তিন সহায়ক
--  ফাংশনে `search_path` পিন করা হয়নি, যা SECURITY DEFINER ফাংশনে
--  schema-spoofing-এর ঝুঁকি। সেগুলোও এখানে পিন করা হচ্ছে।
--
--  ⚠️ যা ইচ্ছাকৃতভাবে বদলায়নি:
--    • `create_blood_request_with_access()` SECURITY DEFINER এবং status
--      প্যারামিটারটি ক্লায়েন্ট থেকেই আসে (`status: 'approved'` — "অনুমোদন
--      ছাড়াই প্রকাশ্যে" নিয়ম)। এটা প্রতিষ্ঠাতার নেওয়া সচেতন সিদ্ধান্ত,
--      তাই এখানে হাত দেওয়া হয়নি; কেবল ভবিষ্যতে যেন `completed`/`cancelled`
--      দিয়ে গোপন রেকর্ড না বানানো যায়, সেই ন্যূনতম আটকানো হয়েছে।
-- =====================================================================

-- ---------------------------------------------------------------------
-- ১) volunteers: anon আর কেবল পাবলিক ফর্মের কলামই লিখতে পারবে
-- ---------------------------------------------------------------------
revoke insert, update, delete on public.volunteers from anon, authenticated;

grant insert (
  full_name, phone, email, upazila, role
) on public.volunteers to anon, authenticated;

-- নীতিটিও কড়া করা হলো: নতুন সারি সবসময় সক্রিয়, আর soft-delete করা
-- হয়ে-যাওয়া সারি নয়। ফর্ম কেবল ওই পাঁচটি কলামই পাঠায়, তাই ব্যবহারকারীর
-- দিক থেকে কিছুই বদলায় না।
drop policy if exists "Anyone apply volunteer" on public.volunteers;
create policy "Anyone apply volunteer" on public.volunteers
  for insert to anon, authenticated
  with check (
    deleted_at is null
    and status = 'active'
  );

-- ---------------------------------------------------------------------
-- ২) নাম/উপজিলা/ভূমিকা ট্রিম
-- ---------------------------------------------------------------------
-- পুরোনো আসল লেখা (নাম/উপজিলা/ভূমিকা) ট্রিম — phase7 §৮-এর মতোই
create or replace function public.scbs_trim_volunteer_name_fn()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.full_name is not null then
    new.full_name := btrim(new.full_name);
  end if;
  if new.upazila is not null then
    new.upazila := btrim(new.upazila);
  end if;
  if new.role is not null then
    new.role := nullif(btrim(new.role), '');
  end if;
  return new;
end;
$$;

drop trigger if exists scbs_trim_volunteer_name on public.volunteers;
create trigger scbs_trim_volunteer_name
  before insert or update on public.volunteers
  for each row execute function public.scbs_trim_volunteer_name_fn();

update public.volunteers
   set full_name = btrim(full_name),
       upazila = btrim(upazila),
       role = nullif(btrim(coalesce(role, '')), '')
 where full_name <> btrim(full_name)
    or upazila is distinct from btrim(upazila)
    or role is distinct from nullif(btrim(coalesce(role, '')), '');

-- ---------------------------------------------------------------------
-- ৩) SECURITY DEFINER সহায়ক ফাংশনে search_path পিন করা
-- ---------------------------------------------------------------------
-- এগুলো RLS নীতির ভেতরে ডাকা হয়, আর SECURITY DEFINER হিসেবে চলে। পিন না
-- করা থাকলে কল করা লগইনের search_path-এর ওপর আচরণ নির্ভর করে — কেউ
-- নিজের স্কিমায় একই নামের টেবিল বানিয়ে বিভ্রান্ত করতে পারে। রেফারেন্স
-- সবই `public.` দিয়ে লেখা, তাই emptiness-safe পিনই যথেষ্ট।
alter function public.is_staff() set search_path = '';
alter function public.is_admin() set search_path = '';
alter function public.is_finance() set search_path = '';
alter function public.is_officer() set search_path = '';
alter function public.is_partner() set search_path = '';
alter function public.has_role(text) set search_path = '';
alter function public.my_org_id() set search_path = '';
alter function public.impact_stats() set search_path = '';
alter function public.handle_new_user() set search_path = '';

-- ---------------------------------------------------------------------
-- ৪) blood_requests: নিজের অনুরোধ "সম্পূর্ণ/বাতিল" করার অধিকার স্টাফের
-- ---------------------------------------------------------------------
-- নীতি `Requester or staff update`-এ WITH CHECK ছিল না, আর ক্লায়েন্ট
-- যেকোনো কলাম লিখতে পারত। ফলে নিজের অনুরোধের status নিজেই 'completed'
-- করে দেওয়া যেত — নোটিফিকেশন/অডিট ছাড়াই। এখন requester নিজের অনুরোধ
-- সম্পাদনা করতে পারবে (স্ট্যাটাসসহ), তবে শেষ হওয়া/বাতিল হওয়া অবস্থা আর
-- ফেরানো যাবে না; সেটি স্টাফের কাজ।
create or replace function public.scbs_guard_request_resolution()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') and not public.is_staff() then
    if old.status in ('completed', 'cancelled')
       and new.status is distinct from old.status then
      raise exception 'A finished request can only be reopened by staff'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists scbs_guard_request_resolution on public.blood_requests;
create trigger scbs_guard_request_resolution
  before update on public.blood_requests
  for each row execute function public.scbs_guard_request_resolution();

-- ---------------------------------------------------------------------
-- ৫) রেঞ্জ যাচাই — ডেটা না থাকলেও ভবিষ্যতের আবর্জনা আটকাবে
-- ---------------------------------------------------------------------
-- live-এ `blood_requests`-এ কোনো check constraint ছিল না, তাই টেস্টের
-- নাম ("Jjhh", "Dd") ঢুকেছিল। নামের দৈর্ঘ্য ফর্মে যাচাই হয়, কিন্তু
-- RPC/স্টাফ-ইমপোর্ট ফর্ম ব্যবহার করে না।
do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.blood_requests'::regclass
       and conname = 'blood_requests_names_check'
  ) then
    alter table public.blood_requests
      add constraint blood_requests_names_check check (
        length(btrim(coalesce(patient_name, ''))) between 2 and 120
        and length(btrim(coalesce(contact_name, ''))) between 2 and 120
        and length(btrim(coalesce(hospital, ''))) between 2 and 200
      ) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.blood_requests'::regclass
       and conname = 'blood_requests_status_check'
  ) then
    alter table public.blood_requests
      add constraint blood_requests_status_check check (
        status in ('pending', 'approved', 'completed', 'cancelled')
      ) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.blood_requests'::regclass
       and conname = 'blood_requests_units_check'
  ) then
    alter table public.blood_requests
      add constraint blood_requests_units_check check (units_needed between 1 and 20) not valid;
  end if;
end;
$$;

-- `not valid` — যোগ করার মুহূর্তে পুরোনো সারি আটকায় না, কিন্তু নতুন সব
-- লেখা মানতে হয়। তারপর একবার যাচাই করে পাকা করা হয়: পুরোনো সারি সব মানলে
-- `validate` সফল হয়, নাহলে ব্যর্থ হয় অথচ টেবিল অপরিবর্তিত থাকে — অর্থাৎ
-- ডেটা না-মুছেই নিরাপদ। (১২ ডিসেম্বর ২০২৬-এ লাইভে তিনটিই validate হয়েছে।)
alter table public.blood_requests validate constraint blood_requests_names_check;
alter table public.blood_requests validate constraint blood_requests_status_check;
alter table public.blood_requests validate constraint blood_requests_units_check;

-- ---------------------------------------------------------------------
-- শেষে: যাচাইয়ের জন্য মনে রাখুন
-- ---------------------------------------------------------------------
-- • anon হিসেবে: insert ... (status) বা (deleted_at) → permission denied
-- • anon হিসেবে: স্বাভাবিক ফর্ম (name/phone/email/upazila/role) → সফল
-- • নিজের completed অনুরোধের status বদলানো → "only be reopened by staff"
-- • impact_stats() / ভলিউন্টিয়ার ফর্ম / যোগাযোগ ফর্ম — আগের মতোই চলে

-- ---------------------------------------------------------------------
-- ৫) অডিট-সুইট আপডেট
-- ---------------------------------------------------------------------
-- `supabase/tests/audit-privileges.sql` আগে donors/volunteers-এর
-- টেবিল-স্তরের INSERT-কে অনুমোদিত ধরে রাখত — আর ঠিক সেই কারণেই volunteers-এর
-- ফাঁকটা কোনো অডিটে ধরা পড়েনি। এখন ওই দুই টেবিলের টেবিল-স্তরের INSERT
-- থাকলেই অডিট ব্যর্থ হয়, আর `anon`-এর কলাম-গ্র্যান্টের সংখ্যা সারাংশে
-- দেখানো হয়। এই ধারাটি চালানোর পরে অডিট আবার চালানো উচিত:
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/audit-privileges.sql
