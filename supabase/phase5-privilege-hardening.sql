-- =====================================================================
-- PHASE 5 — privilege hardening (GRANT/ACL layer)
--
-- কেন এই ফাইল:
--   Phase 1–4 RLS ঠিক করেছিল, কিন্তু **table-level GRANT** কেউ দেখেনি।
--   Supabase-এর ডিফল্টে public schema-র প্রতিটি নতুন টেবিলে `anon` এবং
--   `authenticated` স্বয়ংক্রিয়ভাবে INSERT/UPDATE/DELETE/TRUNCATE/
--   REFERENCES/TRIGGER পায়। RLS ঠিক করে "কোন লাইন", GRANT ঠিক করে
--   "কোন অপারেশন" — দুটোই লাগে।
--
-- লাইভ জরিপে (supabase/tests/audit-privileges.sql) যা পাওয়া গেছে:
--   • ১২৩টি অপ্রত্যাশিত anon write privilege, ৮৭টি authenticated;
--   • `donations`, `site_settings`, `contacts`, `newsletter_subscribers`,
--     `reports` — anon-এর TRUNCATE। **TRUNCATE RLS মানে না**; একটি curl
--     দিয়েই আর্থিক লেজার/সাইট সেটিংস খালি করা যেত;
--   • consent-scoped ভিউ (public_donors, public_blood_requests,
--     public_volunteers)-এ anon-এর UPDATE/DELETE/INSERT। ভিউয়ের write
--     অনুমতি PostgreSQL base table-এ প্রয়োগ করে, তাই
--     `update public.public_donors set upazila='HACKED' …` আসল `donors`
--     লাইনে চলে যেত — লাইভে প্রমাণিত (rollback করা হয়েছিল)।
--
-- নকশা: **শুধু বাড়তি write প্রত্যাহার করা হচ্ছে।** legitimate read path
-- (view-based donor ডিরেক্টরি, column-level SELECT) এবং স্টাফ প্যানেলের
-- ব্যবহৃত write অপরিবর্তিত থাকে। তাই রেজিস্ট্রেশন, রক্তের অনুরোধ,
-- যোগাযোগ, স্বেচ্ছাসেবক, অ্যাডমিন প্যানেল — সব আগের মতোই চলবে।
--
-- প্রয়োগের ক্রম:
--   1) supabase/tests/audit-privileges.sql   → FAIL দেখাবে
--   2) supabase/phase5-privilege-hardening.sql
--   3) supabase/tests/audit-privileges.sql   → PASS দেখাবে
--
-- পুনরায় চালানো নিরাপদ (idempotent)।
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- ১) TRUNCATE / REFERENCES / TRIGGER — anon আর authenticated কেউ নয়।
--    TRUNCATE কোনো RLS পলিসি মানে না, তাই এটাই সবচেয়ে বিপজ্জনক ফাঁক।
-- ---------------------------------------------------------------------
do $truncate$
declare
  r record;
begin
  for r in
    select c.oid::regclass as rel
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
  loop
    execute format(
      'revoke truncate, references, trigger on %s from public, anon, authenticated',
      r.rel
    );
  end loop;
end;
$truncate$;

-- ---------------------------------------------------------------------
-- ২) consent-scoped ভিউ — শুধু SELECT। write অনুমতি base table-এ যায়,
--    তাই এখানে বন্ধ করাই আসল কাজ।
-- ---------------------------------------------------------------------
revoke insert, update, delete, truncate, references, trigger
  on public.public_donors from anon, authenticated;
revoke insert, update, delete, truncate, references, trigger
  on public.public_blood_requests from anon, authenticated;
revoke insert, update, delete, truncate, references, trigger
  on public.public_volunteers from anon, authenticated;

grant select on public.public_donors to anon, authenticated;
grant select on public.public_blood_requests to anon, authenticated;
grant select on public.public_volunteers to anon, authenticated;

-- ---------------------------------------------------------------------
-- ৩) anon-এর UPDATE/DELETE/INSERT — consent-scoped ভিউ আর পাবলিক
--    ফর্মের চারটি টেবিল ছাড়া আর কোথাও নয়।
--    (পাবলিক ফর্ম: donors / blood_requests / contacts / volunteers — ইতিমধ্যে
--    শুধু column-level INSERT আছে, সেগুলো অক্ষত থাকবে।)
-- ---------------------------------------------------------------------
do $anon_writes$
declare
  r record;
begin
  for r in
    select c.oid::regclass as rel, c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'v')
      and c.relname not in (
        -- ভিউ: কোনো write-ই নয় (উপরে আলাদা করে বন্ধ করা হয়েছে)
        'public_donors', 'public_blood_requests', 'public_volunteers'
      )
  loop
    execute format(
      'revoke insert, update, delete on %s from anon', r.rel
    );
  end loop;
end;
$anon_writes$;

-- public ফর্মের `insert` ফিরিয়ে দেওয়া (উপরের লুপে মুছে গিয়েছিল)।
grant insert (
  full_name, phone, blood_group, gender, age, district, upazila, area,
  photo_url, last_donation_date, is_available, notes, public_visible
) on public.donors to anon;
grant insert on public.blood_requests to anon;
grant insert on public.contacts to anon;
-- ⚠️ volunteers-এ কলাম-স্তরের গ্র্যান্ট: টেবিল-স্তরের `insert` থাকলে RLS
-- নীতির `with check (true)`-এর সাথে মিলে **যেকোনো** কলাম লেখা যেত — কেউ
-- `status` বা `deleted_at` বসিয়ে রেকর্ড লুকাতে পারত (লাইভে প্রমাণিত,
-- phase8-form-privileges.sql দেখুন)। ফর্ম কেবল এই পাঁচটি কলাম পাঠায়।
grant insert (
  full_name, phone, email, upazila, role
) on public.volunteers to anon;

-- ---------------------------------------------------------------------
-- ৪) authenticated-এর অতিরিক্ত write — যেগুলো ক্লায়েন্ট কোথাও ব্যবহার
--    করে না। (স্টাফ প্যানেলের ব্যবহৃত টেবিলগুলো স্পর্শ করা হচ্ছে না;
--    `blood_requests`-এর UPDATE/DELETE লাগে — admin/trash/OverviewParts।)
-- ---------------------------------------------------------------------
-- যোগাযোগ বার্তা: insert শুধু anon ফর্মের, পড়া/মোছা স্টাফের।
revoke insert, update on public.contacts from authenticated;
-- site_settings: কেবল UPDATE (নতুন রো তৈরি হবে না)।
revoke insert, delete on public.site_settings from authenticated;
-- approve/reject হয় RPC বা update দিয়ে, insert/delete ক্লায়েন্ট কোথাও করে না।
revoke insert, delete on public.approval_requests from authenticated;
-- comment/notification: broadcast insert + নিজের mark-read; delete অব্যবহৃত।
revoke delete on public.notifications from authenticated;
-- ক্লায়েন্ট কোথাও insert/update/delete করে না (রিপোর্ট তৈরি হয় স্টোরেজ/অ্যাডমিন
-- থেকে, নিউজলেটার RPC দিয়ে, contact_messages অব্যবহৃত)।
revoke insert, update, delete on public.reports from authenticated;
revoke insert, update, delete on public.newsletter_subscribers from authenticated;
-- Legacy installs may have this unused table; clean bootstraps do not.
do $legacy_contacts$
begin
  if to_regclass('public.contact_messages') is not null then
    execute 'revoke insert, update, delete on public.contact_messages from authenticated';
  end if;
end;
$legacy_contacts$;

-- ---------------------------------------------------------------------
-- ৫) মূল কারণ বন্ধ: public schema-র default privileges।
--    নতুন টেবিল তৈরিতেই anon/authenticated write পাবে না।
--    (SELECT-এর ডিফল্ট অক্ষত — পড়া RLS-এ নিয়ন্ত্রিত।)
-- ---------------------------------------------------------------------
alter default privileges for role postgres in schema public
  revoke insert, update, delete, truncate, references, trigger on tables from anon;
alter default privileges for role postgres in schema public
  revoke insert, update, delete, truncate, references, trigger on tables from authenticated;

do $dacl$
begin
  begin
    alter default privileges for role supabase_admin in schema public
      revoke insert, update, delete, truncate, references, trigger on tables from anon;
    alter default privileges for role supabase_admin in schema public
      revoke insert, update, delete, truncate, references, trigger on tables from authenticated;
    raise notice 'supabase_admin default privileges hardened';
  exception
    when insufficient_privilege then
      raise notice
        'supabase_admin default privileges unchanged (dashboard owner required); re-run steps 1-2 after supabase_admin creates a new table';
  end;
end;
$dacl$;

commit;

-- প্রয়োগের পর প্রত্যাশিত ফল:
--   • audit-privileges.sql → PASS
--   • anon: `select * from public.public_donors` → আগের মতোই কাজ করে
--   • anon: `update/delete/truncate public.public_donors` → permission denied
--   • anon: `truncate public.donations` → permission denied
--   • রক্তদাতা নিবন্ধন, রক্তের অনুরোধ (RPC + ফলব্যাক), যোগাযোগ,
--     স্বেচ্ছাসেবক ফর্ম → আগের মতোই কাজ করে
--   • অ্যাডমিন/ড্যাশবোর্ড প্যানেল → আগের মতোই কাজ করে
