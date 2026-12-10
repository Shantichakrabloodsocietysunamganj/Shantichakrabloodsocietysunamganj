-- =====================================================================
--  PHASE 6 — donor visibility, public overview, member profile
--  শান্তিচক্র ব্লাড সোসাইটি, সুনামগঞ্জ
--
--  কেন এই ফাইল:
--    Phase 4-এ privacy ভিত্তি তৈরি হয়েছিল, কিন্তু ব্যবহারে তিনটি ফাঁক
--    ধরা পড়েছে (২০২৬-১২-১০ তারিখে লাইভ ডেটাবেস যাচাই করে):
--
--    ১) `public_donors` ভিউ শুধু public_visible=true রো দেখায়। লাইভে
--       ১৫ জন দাতার মধ্যে ০ জনের সম্মতি ছিল → পাবলিক তালিকা ফাঁকা।
--       গ্রুপভিত্তিক সংখ্যা ঠিকই দেখাচ্ছিল, কিন্তু "প্রস্তুত" সংখ্যা
--       public_visible-এর সঙ্গে জড়ানো ছিল (get_available_blood_group_counts
--       সম্মতি লাগায়), যা ভুল — সম্মতি নাম প্রকাশের, প্রস্তুততার নয়।
--
--    ২) সুপারভাইজাররা সম্মতি bulk-এ পরিচালনা করার কোনো নিরাপদ,
--       অডিটযোগ্য পথ ছিল না (সরাসরি UPDATE করে করা যেত, লগ হত না)।
--
--    ৩) `donor_contact_events`-এ ১৮৬টি রেকর্ড জমলেও "কে কোন দাতার
--       নম্বর কখন দেখল" — তা দেখার কোনো policy/RPC ছিল না।
--       (RLS চালু, কিন্তু ০টি policy → কেউ পড়তে পারত না।)
--
--  নীতি: শুধু যোগ (additive)। কোনো টেবিল/কলাম ড্রপ বা রিশেপ নেই।
--  পুনরায় চালানো নিরাপদ (idempotent)।
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- ১) ভিউ সম্পর্কে সচেতন সিদ্ধান্ত (ইচ্ছাকৃতভাবে বদলানো হচ্ছে না)
--    Supabase-এর lint "security definer view" সতর্কতা দেয়। কিন্তু এই
--    ভিউগুলো `security_invoker = true` করলে `anon`-এর কাছে `donors`
--    টেবিলে কোনো SELECT grant বা RLS policy নেই — ফলে পাবলিক দাতা
--    তালিকা ও রক্তের অনুরোধ ফিড **সম্পূর্ণ বন্ধ** হয়ে যাবে।
--
--    তাই ভিউ definer-ই থাকছে, শুধু কলাম allow-list (ফোন নেই) ও
--    `approved + deleted_at is null + public_visible` শর্ত অপরিবর্তিত।
--    ভবিষ্যতে anon-এর জন্য column-level grant + RLS policy যোগ করে
--    invoker-এ যাওয়া যাবে — সেটি আলাদা, পরীক্ষাসহ পরিবর্তন।
-- ---------------------------------------------------------------------

-- ---------------------------------------------------------------------
-- ২) এক কলে গ্রুপভিত্তিক পূর্ণ পরিসংখ্যান
--    • total_count     — অনুমোদিত, মুছে ফেলা নয়, এই সংগঠনের দাতা
--    • available_count — তাদের মধ্যে এখন রক্ত দিতে প্রস্তুত
--    • public_count    — প্রকাশ্যে সম্মতি দেওয়া (নাম তালিকায় আসে)
--    ফোন/নাম/ঠিকানা কিছুই ফেরত আসে না — শুধু সংখ্যা।
-- ---------------------------------------------------------------------
create or replace function public.get_donor_group_overview()
returns table (
  blood_group     text,
  total_count     bigint,
  available_count bigint,
  public_count    bigint
)
language sql
stable
security definer
set search_path to 'public', 'extensions'
as $function$
  select d.blood_group,
         count(*)::bigint as total_count,
         count(*) filter (where d.is_available)::bigint as available_count,
         count(*) filter (where d.public_visible)::bigint as public_count
    from public.donors d
   where d.approved
     and d.deleted_at is null
     and d.org_id is null            -- শুধু আমাদের সংগঠন
   group by d.blood_group;
$function$;

revoke all on function public.get_donor_group_overview() from public;
grant execute on function public.get_donor_group_overview() to anon, authenticated;

-- আগের আচরণ ঠিক করা: "প্রস্তুত" সংখ্যা সম্মতির ওপর নির্ভর করবে না।
create or replace function public.get_available_blood_group_counts()
returns table (blood_group text, donor_count bigint)
language sql
stable
security definer
set search_path to 'public', 'extensions'
as $function$
  select d.blood_group, count(*)::bigint
    from public.donors d
   where d.approved
     and d.is_available
     and d.deleted_at is null
     and d.org_id is null
   group by d.blood_group;
$function$;

revoke all on function public.get_available_blood_group_counts() from public;
grant execute on function public.get_available_blood_group_counts() to anon, authenticated;

-- ---------------------------------------------------------------------
-- ৩) সম্মতি bulk-এ পরিচালনা (অডিটসহ)
--    কে করল, কতজন, কোন দিকে — activity_logs-এ লেখা হবে।
--    soft-deleted, অ-অনুমোদিত ও অন্য সংগঠনের রো কখনো ছোঁয়া হবে না।
-- ---------------------------------------------------------------------
create or replace function public.set_donor_public_consent_bulk(
  p_donor_ids uuid[],
  p_visible   boolean
)
returns integer
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_id    uuid;
  v_count integer := 0;
begin
  if p_donor_ids is null or array_length(p_donor_ids, 1) is null then
    return 0;
  end if;

  -- প্রতিটি দাতার জন্য বিদ্যমান একক RPC ডাকা হচ্ছে, যাতে এর
  -- permission check ও অডিট লগ হুবহু একই থাকে (একটাই সত্যের পথ)।
  foreach v_id in array p_donor_ids loop
    begin
      perform public.set_donor_public_consent(v_id, p_visible);
      v_count := v_count + 1;
    exception when others then
      -- একটি ব্যর্থ হলে পুরো ব্যাচ থামবে না; বাকিগুলো চলবে।
      -- (SQLSTATE ফেরত দেওয়ার দরকার নেই — কলার count দেখে বুঝবে।)
      null;
    end;
  end loop;

  return v_count;
end;
$function$;

revoke all on function public.set_donor_public_consent_bulk(uuid[], boolean) from public;
grant execute on function public.set_donor_public_consent_bulk(uuid[], boolean) to authenticated;

-- ---------------------------------------------------------------------
-- ৪) "কে কোন নম্বর কখন দেখল" — রিপোর্ট
--    শুধু donor.contact.read বা অ্যাডমিন টিয়ার পড়তে পারবে।
--    দাতার নাম দেখানো হয়, কিন্তু দাতার ফোন নয়।
-- ---------------------------------------------------------------------
drop function if exists public.get_donor_contact_events(integer, integer);
create function public.get_donor_contact_events(
  p_limit  integer default 50,
  p_offset integer default 0
)
returns table (
  event_at       timestamptz,
  donor_name     text,
  donor_group    text,
  channel        text,
  accessed_by    uuid,
  accessed_name  text,
  accessed_role  text
)
language plpgsql
stable
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_uid  uuid := auth.uid();
  v_ok   boolean;
  v_lim  integer := least(greatest(coalesce(p_limit, 50), 1), 200);
  v_off  integer := greatest(coalesce(p_offset, 0), 0);
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  -- has_permission অলরেডি নিজে থেকে is_active যাচাই করে; is_admin() করে না।
  select public.is_admin() or public.has_permission('donor.contact.read', null)
    into v_ok;
  if not coalesce(v_ok, false) then
    raise exception 'Not allowed to read contact events' using errcode = '42501';
  end if;

  return query
    select e.created_at,
           d.full_name,
           d.blood_group,
           e.channel,
           e.accessed_by,
           p.full_name,
           p.role
      from public.donor_contact_events e
      left join public.donors   d on d.id = e.donor_id
      left join public.profiles p on p.id = e.accessed_by
     order by e.created_at desc
     limit v_lim offset v_off;
end;
$function$;

revoke all on function public.get_donor_contact_events(integer, integer) from public;
grant execute on function public.get_donor_contact_events(integer, integer) to authenticated;

-- RLS: টেবিলে সরাসরি পড়া বন্ধই থাকবে (policy যোগ করা হচ্ছে না) —
-- রিপোর্ট শুধু উপরের নিরাপদ RPC দিয়েই আসবে, যাতে কলাম-সীমা নিয়ন্ত্রণে থাকে।

-- ---------------------------------------------------------------------
-- ৫) সদস্য নিজের প্রোফাইল সম্পাদনার অনুমতি নিশ্চিত করা
--    update_my_profile() আগেই আছে; এখানে শুধু নিশ্চিত করা হচ্ছে যে
--    কেউ সরাসরি `profiles` UPDATE করতে না পারে (শুধু RPC)।
--    ফলে role/org_id/member_no/is_active কখনো নিজে বদলানো যায় না।
-- ---------------------------------------------------------------------
revoke update on public.profiles from anon, authenticated;
revoke all on function public.update_my_profile(text, text, text, text) from public, anon;
grant execute on function public.update_my_profile(text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- ৬) পুরোনো `admin` রোল → `founder` (সিদ্ধান্ত: প্রতিষ্ঠাতা হিসেবে গণ্য)
--    `admin` লিগ্যাসি রোল নতুন কোডে আর ব্যবহার হবে না, কিন্তু check
--    constraint-এ থেকে যাবে যাতে পুরোনো লাইন না ভাঙে।
-- ---------------------------------------------------------------------
do $migrate_admin$
declare
  r record;
begin
  for r in select id from public.profiles where role = 'admin' loop
    update public.profiles set role = 'founder', updated_at = now() where id = r.id;
    insert into public.activity_logs (actor, action, detail)
    values ('system', 'role_migration', 'admin -> founder for ' || r.id::text);
  end loop;
end;
$migrate_admin$;

commit;

-- =====================================================================
--  যাচাই (migration-এর পরে চালান):
--    select * from public.get_donor_group_overview();
--    select public.get_donor_public_consent_bulk(array[...]::uuid[], true);
--    select * from public.get_donor_contact_events(20, 0);
-- =====================================================================
