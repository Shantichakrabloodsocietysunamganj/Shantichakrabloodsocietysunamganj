-- =====================================================================
--  PHASE 10 — কনটেন্ট আলাদা অনুমতি (`content.manage`)
--  ---------------------------------------------------------------------
--  চালানোর আগে: schema.sql → … → phase9-contact-privacy.sql, তারপর এই ফাইল।
--  নিরাপদে বারবার চালানো যায় (idempotent)।
--
--  প্রতিষ্ঠাতার নিয়ম (২০২৬-১২-১২): "যাঁর যে অনুমতি আছে তাঁর কেবল সেই
--  অপশনগুলো থাকবে।" আগে ব্লগ, কর্মসূচি, ছবি, মিডিয়া কভারেজ, মতামত, FAQ
--  ও কমিটি — সব `is_staff()` দিয়ে লেখা যেত; অর্থাৎ একজন ক্যাশিয়ার বা
--  মডারেটরও যেকোনো সময় সাইটের প্রকাশ্য পৃষ্ঠা বদলে দিতে পারতেন।
--
--  এখন:
--    • নতুন কী `content.manage` — কনটেন্ট লেখা/প্রকাশ/মুছে ফেলা।
--    • দেখতে (`select`) আগের মতোই `is_staff()` — কনটেন্ট পরিকল্পনা করতে
--      সবার কাজে লাগে; কেবল **লেখা** সীমিত হচ্ছে। (অন্তত-আশ্চর্য নীতি:
--      কেউ আগে লিখতে পারতেন, এখন পারবেন না — এটি প্রতিষ্ঠাতার
--      সিদ্ধান্ত, যাতে প্রেস-রিলিজ/ছবি ভুল হাতে না যায়।)
--    • প্রতিষ্ঠাতা, অ্যাডমিন (legacy), সভাপতি, সাধারণ সম্পাদক — এবং
--      ইচ্ছামতো ব্যক্তি-ভিত্তিক গ্র্যান্ট (`user_permission_grants`)।
--      মডারেটর ও ক্যাশিয়ার ডিফল্টে কনটেন্ট লেখেন না; প্রতিষ্ঠাতা চাইলে
--      অ্যাডমিন প্যানেল থেকে তাঁকে দিন-মেয়াদসহ দিতে পারেন।
--
--  ⚠️ ব্লাড-সেবা (`donors`, `donations`, `blood_requests`) বা অর্থ
--  (`finance_*`, `dues_*`) — কিছুই বদলাচ্ছে না।
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- ১) কী-টি ক্যাটালগে যোগ
-- ---------------------------------------------------------------------
insert into public.permission_catalog (permission_key, description)
values ('content.manage', 'Write, publish and delete public content (blog, events, gallery, media, testimonials, FAQ, committee)')
on conflict (permission_key) do update set description = excluded.description;

-- ---------------------------------------------------------------------
-- ২) ডিফল্ট কে পাবেন
--    প্রতিষ্ঠাতা/admin/sভাপতি/সাধারণ সম্পাদক — স্টাফের মধ্যে যাঁরা
--    প্রকাশ্য কনটেন্টের দায়িত্বে আছেন।
-- ---------------------------------------------------------------------
insert into public.role_permissions (role, permission_key)
select r, 'content.manage'
from unnest(array['admin', 'founder', 'president', 'general_secretary']) as r
on conflict do nothing;

-- মডারেটর/ক্যাশিয়ার ডিফল্টে নয় (আগে ভুলে থাকলে সরিয়ে দেওয়া)
delete from public.role_permissions
where permission_key = 'content.manage'
  and role in ('moderator', 'cashier', 'partner_org', 'member');

-- ---------------------------------------------------------------------
-- ৩) helper — কনটেন্ট লেখার অনুমতি (SECURITY DEFINER, search_path পিন)
--    `has_permission()` নিজেই is_active ও গ্র্যান্টের মেয়াদ দেখে।
-- ---------------------------------------------------------------------
create or replace function public.can_manage_content()
returns boolean
language sql
stable
security definer
set search_path = 'public', 'extensions'
as $$
  select public.has_permission('content.manage', null);
$$;

revoke all on function public.can_manage_content() from public, anon;
grant execute on function public.can_manage_content() to authenticated;

-- ---------------------------------------------------------------------
-- ৪) সাতটি কনটেন্ট টেবিলে লেখার নীতি বদল
--    দেখার নীতি (Public … read / is_staff) অপরিবর্তিত।
-- ---------------------------------------------------------------------
do $$
declare
  r record;
  t text;
  tables text[] := array[
    'blogs', 'events', 'gallery', 'media_coverage',
    'testimonials', 'faqs', 'committee_members'
  ];
begin
  -- নাম ধরে ধরে ড্রপ করা যায় না: দুটি টেবিলের নীতির নাম টেবিলের নামের
  -- সাথে মেলে না (`media_coverage` → "Staff media …",
  -- `committee_members` → "Staff committee …")। তাই নামের ধরন দেখে সরানো।
  -- "Anyone submit testimonial" (পাবলিক জমা) ইচ্ছাকৃতভাবে অক্ষত।
  for r in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename = any(tables)
      and cmd in ('INSERT', 'UPDATE', 'DELETE')
      and policyname like 'Staff %'
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;

  foreach t in array tables loop
    execute format(
      'create policy "Content %1$s write" on public.%1$I for insert with check (public.can_manage_content())',
      t
    );
    execute format(
      'create policy "Content %1$s update" on public.%1$I for update using (public.can_manage_content()) with check (public.can_manage_content())',
      t
    );
    execute format(
      'create policy "Content %1$s delete" on public.%1$I for delete using (public.can_manage_content())',
      t
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- ৫) প্রমাণ — চালানোর পরেই ফল দেখা যাবে
-- ---------------------------------------------------------------------
select
  public.has_permission('content.manage', null) as content_key_present,
  (select string_agg(role, ', ' order by role)
     from public.role_permissions where permission_key = 'content.manage') as content_roles,
  (select count(*) from pg_policies
    where schemaname = 'public'
      and tablename in ('blogs','events','gallery','media_coverage','testimonials','faqs','committee_members')
      and policyname like 'Content %') as new_policies;

commit;
