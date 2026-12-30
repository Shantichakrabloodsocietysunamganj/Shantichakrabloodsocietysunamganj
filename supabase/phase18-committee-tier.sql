-- =====================================================================
--  phase18 — কমিটি স্তর (tier), মেয়াদ, পরিচিতি, সামাজিক লিংক
--  তারিখ: ২০২৬-১২-২৮ · **প্রোডাকশনে চালানো হয়েছে ২০২৬-১২-৩০**
--  (migration version `20261230120243`, নাম `phase18_committee_tier`)
--
--  কেন: `/about`-এর তিনটি গ্রিড (founder / advisor / member) কমিটির আসল
--  ক্রম দেখাত না — সভাপতি ও সাধারণ সম্পাদক `member`-এর ভেতরে শুধু `role`
--  লেখায় লুকানো ছিলেন। নতুন `/committee` পেজের ৩ডি স্টেজ স্তর ধরে সাজায়,
--  তাই স্তরকে কলামেই রাখা হচ্ছে (মুক্ত লেখার উপর regex ভরসা নয়)।
--
--  নিরাপত্তা: নতুন কলামগুলো টেবিল-ব্যাপী select grant-এ কভার হয়; RLS নীতি
--  অপরিবর্তিত ("Public committee read" = true, লেখা can_manage_content()).
--  `scbs_verified_mutation` গার্ড কেবল auth.uid() থাকলে আটকায়, তাই নিচের
--  ব্যাকফিল (postgres হিসেবে চলে) বাধা পাবে না; অ্যাডমিন প্যানেলের লেখা
--  আগের মতোই verified-session দাবি করবে।
--
--  ফল (চালানোর পরে যাচাই করা): ১৪টি কলাম (৮ → ১৪), `committee_tier_chk`
--  কনস্ট্রেইন্ট, `committee_tier_order_idx`; নীতিগুলো অপরিবর্তিত — `anon`
--  ২২টি সারি পড়তে পারে, লেখা কেবল `can_manage_content()`-এর হাতে।
--  প্রাথমিক তালিকা: `phase18-committee-seed.sql` (২২ জন, ৪/০/১/১/১৬)।
--
--  চালানোর আগে/পরে মিলিয়ে দেখুন:
--    select tier, count(*) from public.committee_members
--     where deleted_at is null group by 1 order by 1;
-- =====================================================================

alter table public.committee_members
  add column if not exists tier      text,
  add column if not exists term      text,
  add column if not exists bio       text,
  add column if not exists bio_en    text,
  add column if not exists socials   jsonb not null default '{}'::jsonb,
  add column if not exists is_active boolean not null default true;

comment on column public.committee_members.tier is
  'প্রদর্শনের স্তর: founder | advisor | president | secretary | executive (সহ-পদ একই স্তরে, পার্থক্য role লেখায়)।';
comment on column public.committee_members.term is 'মেয়াদ, যেমন: ২০২৬–২০২৭।';
comment on column public.committee_members.bio is 'সংক্ষিপ্ত পরিচিতি (বাংলা, ১–৩ বাক্য)। খালি থাকলে কার্ডে দেখানো হয় না।';
comment on column public.committee_members.bio_en is 'সংক্ষিপ্ত পরিচিতি (ইংরেজি)। ফাঁকা হলে বাংলাটাই দেখানো হয়।';
comment on column public.committee_members.socials is 'সম্পর্কিত লিংক: {facebook, email, linkedin} — ফোন নম্বর নয়।';
comment on column public.committee_members.is_active is 'false হলে পাবলিক পেজে দেখানো হয় না, রেকর্ড থেকে যায় (সাবেক কমিটি)।';

-- ---- ব্যাকফিল: category + role লেখা দেখে tier ---------------------------------
-- "সহ-সভাপতি" / "সহ-সাধারণ সম্পাদক" জ্যেষ্ঠ স্তরে তোলা হয় না — ওঁরা নিজ নিজ
-- স্তরে থাকেন, পার্থক্য role লেখায় থাকে (প্রদর্শনে ভূমিকা একই সারিতে)।
update public.committee_members
   set tier = case
     when lower(coalesce(category, '')) = 'founder' then 'founder'
     when lower(coalesce(category, '')) = 'advisor' then 'advisor'
     when coalesce(role, '') like '%সভাপতি%'
          and coalesce(role, '') not like '%সহ-%' then 'president'
     when coalesce(role, '') like '%সাধারণ%'
          and coalesce(role, '') like '%সম্পাদক%'
          and coalesce(role, '') not like '%সহ-%' then 'secretary'
     else 'executive'
   end
 where tier is null;

alter table public.committee_members alter column tier set default 'executive';
alter table public.committee_members alter column tier set not null;

-- পুরোনো (`is_active` কলাম আগে ছিল না) রেকর্ড সক্রিয় হিসেবেই থাকবে
update public.committee_members set is_active = true where is_active is null;

do $phase18$
begin
  if not exists (
    select 1 from pg_constraint
     where conname = 'committee_tier_chk'
       and conrelid = 'public.committee_members'::regclass
  ) then
    alter table public.committee_members
      add constraint committee_tier_chk
      check (tier in ('founder', 'advisor', 'president', 'secretary', 'executive'));
  end if;
end;
$phase18$;

create index if not exists committee_tier_order_idx
  on public.committee_members (tier, "order")
  where deleted_at is null;

-- ---- যাচাই (কমেন্ট আকারে, চালানোর পরে হাতে) ------------------------------------
-- ১) প্রতিটি সক্রিয় সদস্যের tier পূরণ হয়েছে:
--    select count(*) from public.committee_members
--     where deleted_at is null and (tier is null or is_active is null);
--    -- ০ হওয়া চাই
-- ২) স্তর-বণ্টন (২০২৬-১২-২৮-এর ডেটায় প্রত্যাশা: ৫ / ০ / ১ / ১ / ১৬):
--    select tier, count(*) from public.committee_members
--     where deleted_at is null and is_active group by 1;
-- ৩) পাবলিক পড়া আগের মতোই কাজ করে:
--    set role anon; select count(*) from public.committee_members; reset role;
