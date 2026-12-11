-- =====================================================================
--  ধাপ ৬.১২ — সাসপেন্ডেড সহযোগী সংগঠন আর লিখতে পারে না
--
--  কেন: `update_organization_profile()`-এর সহযোগী-শাখাটি কেবল
--  `is_partner()` ও `my_org_id() = p_org_id` দেখত — সংগঠনের
--  `status = 'active'` দেখত না। ফলে সাসপেন্ড হওয়ার পরেও প্রতিনিধি
--  নিজের সংগঠনের নাম/লোগো বদলাতে পারতেন, আর সেটিই `activity_logs`-এ
--  "organization_profile_update" হিসেবে রেকর্ড হতো।
--
--  `has_permission()` এই শর্তটি মানে (সেখানে `o.status = 'active'` আছে),
--  তাই সাসপেন্ড হলে দাতা/অর্থ/সদস্য — সব বন্ধ হয়; শুধু এই একটি ফাংশন
--  বাদ পড়েছিল। `phase6-role-release.sql`-এর §১৩ লাইভ চালিয়ে এটি ধরা
--  পড়ে (ধরা পড়ার আগে সুইটটি ওই ধাপে "পাস" করত না — বরং ব্যর্থ হতো)।
--
--  ⚠️ নতুন ফাংশন নয়, একই ফাংশনই আবার লেখা হচ্ছে — `create or replace`।
--     এতে GRANT/REVOKE অপরিবর্তিত থাকে (সেগুলো phase4-এ দেওয়া)।
-- =====================================================================

begin;

create or replace function public.update_organization_profile(
  p_org_id uuid,
  p_name text,
  p_logo_url text default null
)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_type   text;
  v_status text;
  v_slug   text;
begin
  select type, status into v_type, v_status
    from public.organizations where id = p_org_id;
  if v_type is null then
    raise exception 'Organization not found' using errcode = 'P0002';
  end if;

  -- প্রতিষ্ঠাতা/সভাপতির মতো স্টাফ `organizations.manage` দিয়ে সবই করতে
  -- পারেন; সহযোগী প্রতিনিধি কেবল নিজের **সক্রিয়** সংগঠনটির।
  if not public.has_permission('organizations.manage', null)
     and not (
       public.is_partner()
       and public.my_org_id() = p_org_id
       and v_type = 'partner'
       and v_status = 'active'
     ) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  if length(trim(coalesce(p_name, ''))) not between 2 and 120 then
    raise exception 'Invalid organization name' using errcode = '22023';
  end if;

  -- নাম থেকে slug: বাংলা অক্ষর slug-এ চলে না, তাই পুরোনো slug রাখা হয়
  -- এবং কেবল তখনই বদলানো হয় যখন সংঘর্ষ হবে না।
  v_slug := trim(both '-' from regexp_replace(lower(p_name), '[^a-z0-9]+', '-', 'g'));

  update public.organizations
     set name = trim(p_name),
         logo_url = nullif(trim(coalesce(p_logo_url, '')), ''),
         slug = case
                  when v_slug <> ''
                       and v_slug <> slug
                       and not exists (
                         select 1 from public.organizations o
                          where o.slug = v_slug and o.id <> p_org_id
                       )
                  then v_slug
                  else slug
                end,
         updated_at = now()
   where id = p_org_id;

  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'organization_profile_update',
          'organization_id=' || p_org_id::text);
  return true;
end;
$function$;

commit;
