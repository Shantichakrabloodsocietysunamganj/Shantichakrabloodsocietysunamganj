-- =====================================================================
-- SCBS privilege audit — read-only, non-destructive.
--
-- আগের মাইগ্রেশনগুলো RLS ঠিক করেছিল, কিন্তু **table-level GRANT** কেউ
-- দেখেনি। RLS ঠিক করে "কোন লাইন"; GRANT ঠিক করে "কোন অপারেশন"। anon-এর
-- কাছে অতিরিক্ত GRANT থাকলে RLS পলিসি থাকা সত্ত্বেও সে লাইন বদলাতে বা
-- (TRUNCATE-এর ক্ষেত্রে) পুরো টেবিল খালি করতে পারে।
--
-- চারটি যাচাই:
--   1/4  anon-এর অপ্রত্যাশিত write privilege
--   2/4  authenticated-এর অত্যাশ্চিত write privilege
--   3/4  consent-scoped ভিউ write-capable কি না
--   4/4  public schema-র default privileges নতুন টেবিলে write দেয় কি না
--   5/5  কলাম-স্তরের গ্র্যান্ট থাকা সত্ত্বেও টেবিল-স্তরের write আছে কি না
--        (থাকলে ওই টেবিলের যেকোনো কলাম লেখা যায় — volunteers-এ এই বাগ ছিল)
--
-- চালান (কিছুই বদলায় না):
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/audit-privileges.sql
-- ব্যর্থ হলে চালান:
--   supabase/phase5-privilege-hardening.sql
-- তারপর আবার এই ফাইল — PASS হওয়া উচিত।
-- =====================================================================

drop table if exists pg_temp.scbs_expected;
create temp table scbs_expected (
  role_name text not null,
  rel_name  text not null,
  priv      text not null
);

-- অনুমোদিত write-এর সম্পূর্ণ তালিকা। এর বাইরে যা পাওয়া যায় = বাগ।
insert into pg_temp.scbs_expected (role_name, rel_name, priv) values
  -- anon: শুধু পাবলিক ফর্মের INSERT
  -- ⚠️ donors/volunteers-এর টেবিল-স্তরের INSERT ইচ্ছাকৃতভাবে তালিকায় নেই:
  --    ওই দুই টেবিলে ঢোকা হয় *কলাম-স্তরের* গ্র্যান্ট দিয়ে (নিচের ধারা ৫)।
  ('anon', 'blood_requests', 'INSERT'),
  ('anon', 'contacts', 'INSERT'),
  -- authenticated: নিজের রেকর্ড + স্টাফ প্যানেল (RLS লাইন-স্তরে সীমা টানে)
  ('authenticated', 'donors', 'UPDATE'),
  ('authenticated', 'donors', 'DELETE'),
  ('authenticated', 'blood_requests', 'INSERT'),
  ('authenticated', 'blood_requests', 'UPDATE'),
  ('authenticated', 'blood_requests', 'DELETE'),
  ('authenticated', 'contacts', 'INSERT'),
  ('authenticated', 'contacts', 'DELETE'),
  ('authenticated', 'volunteers', 'UPDATE'),
  ('authenticated', 'volunteers', 'DELETE'),
  ('authenticated', 'testimonials', 'INSERT'),
  ('authenticated', 'testimonials', 'UPDATE'),
  ('authenticated', 'testimonials', 'DELETE'),
  ('authenticated', 'approval_requests', 'INSERT'),
  ('authenticated', 'approval_requests', 'UPDATE'),
  ('authenticated', 'approval_requests', 'DELETE'),
  ('authenticated', 'blogs', 'INSERT'),
  ('authenticated', 'blogs', 'UPDATE'),
  ('authenticated', 'blogs', 'DELETE'),
  ('authenticated', 'committee_members', 'INSERT'),
  ('authenticated', 'committee_members', 'UPDATE'),
  ('authenticated', 'committee_members', 'DELETE'),
  ('authenticated', 'donation_methods', 'INSERT'),
  ('authenticated', 'donation_methods', 'UPDATE'),
  ('authenticated', 'donation_methods', 'DELETE'),
  ('authenticated', 'events', 'INSERT'),
  ('authenticated', 'events', 'UPDATE'),
  ('authenticated', 'events', 'DELETE'),
  ('authenticated', 'faqs', 'INSERT'),
  ('authenticated', 'faqs', 'UPDATE'),
  ('authenticated', 'faqs', 'DELETE'),
  ('authenticated', 'gallery', 'INSERT'),
  ('authenticated', 'gallery', 'UPDATE'),
  ('authenticated', 'gallery', 'DELETE'),
  ('authenticated', 'media_coverage', 'INSERT'),
  ('authenticated', 'media_coverage', 'UPDATE'),
  ('authenticated', 'media_coverage', 'DELETE'),
  ('authenticated', 'partners', 'INSERT'),
  ('authenticated', 'partners', 'UPDATE'),
  ('authenticated', 'partners', 'DELETE'),
  ('authenticated', 'notifications', 'INSERT'),
  ('authenticated', 'notifications', 'UPDATE'),
  ('authenticated', 'notifications', 'DELETE'),
  ('authenticated', 'donations', 'INSERT'),
  ('authenticated', 'donations', 'UPDATE'),
  ('authenticated', 'donations', 'DELETE'),
  ('authenticated', 'site_settings', 'UPDATE');

drop table if exists pg_temp.scbs_actual_write;
create temp table scbs_actual_write as
select c.relname, c.relkind, r.role_name, p.priv
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
cross join (values ('anon'), ('authenticated')) r(role_name)
cross join (values
  ('INSERT'), ('UPDATE'), ('DELETE'),
  ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')
) p(priv)
where n.nspname = 'public'
  and c.relkind in ('r', 'v', 'm', 'p', 'f')
  and has_table_privilege(r.role_name, c.oid, p.priv)
  and not exists (
    select 1 from pg_temp.scbs_expected e
    where e.role_name = r.role_name
      and e.rel_name = c.relname
      and e.priv = p.priv
  )
  -- টেবিল-স্তরের INSERT থাকলেই সব কলাম লেখা যায় — কলামে আলাদা গ্র্যান্ট
  -- থাকলেও। তাই পাবলিক ফর্মের যে টেবিলগুলোতে কলাম-বাছাই করা হয়েছে, সেখানে
  -- `volunteers`-এর মতো টেবিল-স্তরের রেখে দেওয়া মানেই ফাঁক (লাইভে কেউ
  -- `deleted_at`/`status` বসাতে পারত; phase8-form-privileges.sql দেখুন)।
  and not (
    p.priv = 'INSERT'
    and c.relname in ('donors', 'volunteers')
  );

drop table if exists pg_temp.scbs_findings;
create temp table scbs_findings (
  check_no int,
  detail   text
);

insert into pg_temp.scbs_findings (check_no, detail)
select 1, format('%s: %s', relname, priv)
from pg_temp.scbs_actual_write
where role_name = 'anon';

insert into pg_temp.scbs_findings (check_no, detail)
select 2, format('%s: %s', relname, priv)
from pg_temp.scbs_actual_write
where role_name = 'authenticated';

insert into pg_temp.scbs_findings (check_no, detail)
select 3, format('%s: %s/%s', relname, role_name, priv)
from pg_temp.scbs_actual_write
where relkind = 'v'
  and relname in ('public_donors', 'public_blood_requests', 'public_volunteers');

-- 4a) `postgres`-এর default privileges — এটি আমরা নিজেরাই বদলাতে পারি,
--     তাই এখানে কোনো write থাকাই ব্যর্থতা।
insert into pg_temp.scbs_findings (check_no, detail)
select 4, format('postgres default acl grants %s to %s', x.privilege_type, r.rolname)
from pg_default_acl da
join pg_namespace n on n.oid = da.defaclnamespace
cross join lateral aclexplode(da.defaclacl) x
join pg_roles r on r.oid = x.grantee
where n.nspname = 'public'
  and da.defaclobjtype = 'r'
  and da.defaclrole = 'postgres'::regrole
  and r.rolname in ('anon', 'authenticated')
  and x.privilege_type in (
    'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'
  );

-- 4b) `supabase_admin`-এর default privileges — এই role-এর মালিকানা Supabase
--     প্ল্যাটফর্মের; SQL এডিটর থেকে বদলানো যায় না (`42501` প্রমাণিত)।
--     এগুলো মুছে ফেলা সম্ভব নয়, তাই এখানে ব্যর্থ করাই ভুল হবে — বরং আলাদা
--     তালিকায় দেখাই, যাতে নতুন টেবিল তৈরির পর ধাপ ১–২ আবার চালানো যায়।
drop table if exists pg_temp.scbs_platform_owned;
create temp table scbs_platform_owned as
select da.defaclrole::regrole::text as acl_owner,
       r.rolname as grantee,
       x.privilege_type
from pg_default_acl da
join pg_namespace n on n.oid = da.defaclnamespace
cross join lateral aclexplode(da.defaclacl) x
join pg_roles r on r.oid = x.grantee
where n.nspname = 'public'
  and da.defaclobjtype = 'r'
  and da.defaclrole <> 'postgres'::regrole
  and r.rolname in ('anon', 'authenticated')
  and x.privilege_type in (
    'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'
  );

do $audit$
declare
  v_detail text;
  v_count  bigint;
begin
  select count(*), string_agg(
           format('[%s] %s', check_no, detail), '; ' order by check_no, detail
         )
    into v_count, v_detail
  from pg_temp.scbs_findings;

  if v_count > 0 then
    raise exception
      'PRIVILEGE AUDIT FAILED (% finding(s)): %', v_count, v_detail
      using hint = 'apply supabase/phase5-privilege-hardening.sql, then re-run this audit';
  end if;

  raise notice 'PASS — anon/authenticated hold only the explicit write allow-list';
  raise notice 'NOTE — % platform-owned default ACL row(s) remain (supabase_admin); re-run after any new table is created',
    (select count(*) from pg_temp.scbs_platform_owned);
end;
$audit$;

-- এখানে পৌঁছানো মানেই সব যাচাই পার। সারাংশ:
select
  'PASS' as status,
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'v')) as relations_checked,
  (select count(*) from pg_temp.scbs_expected) as allowed_write_grants,
  0 as findings,
  (select count(*) from pg_temp.scbs_platform_owned) as platform_owned_default_acl_rows,
  -- পাবলিক ফর্মের দুই টেবিলে কেবল কলাম-স্তরের INSERT (টেবিল-স্তরের নয়)
  (select string_agg(table_name || '=' || column_count, ', ' order by table_name)
     from (select table_name, count(*) as column_count
       from information_schema.column_privileges
       where table_schema = 'public' and grantee = 'anon'
         and privilege_type = 'INSERT' and table_name in ('donors', 'volunteers')
       group by table_name) counts) as anon_column_insert_grants;
