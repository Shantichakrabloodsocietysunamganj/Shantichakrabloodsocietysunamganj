-- =====================================================================
--  PHASE 6.2 — partner organizations: complete the management surface
--
--  কেন:
--    `create_partner_organization`, `update_organization_profile` ও
--    `set_partner_organization_status` আগেই ছিল, কিন্তু পর্দা ছিল না —
--    ফলে সহযোগী সংগঠন সিস্টেম কাগজে থাকলেও ব্যবহারে অচল। UI বানানোর
--    আগে তিনটি ছোট ফাঁক বন্ধ করা হচ্ছে:
--
--    ১) নাম বদলালে slug পুরোনো নামেই থেকে যেত → একই নামে দ্বিতীয়
--       সংগঠন তৈরি করা গেলে slug-সংঘর্ষ হত। এখন নামের সঙ্গে slug
--       সিঙ্ক হবে (যদি slug হাতে নির্ধারিত না থাকে)।
--    ২) suspend/resume একই ফাংশনে, কিন্তু suspend করলে সেই সংগঠনের
--       প্রতিনিধিরা লগইন-পরবর্তী কোনো কিছুই করতে পারেন না — এটা
--       ইচ্ছাকৃত, তবে অডিটে "কে করেছে" আলাদা করে লেখা ভালো।
--    ৩) সংগঠন-প্রতিনিধি তালিকা দেখার নিরাপদ RPC ছিল না (RLS-এ
--       `profiles` শুধু নিজের বা স্টাফের রো দেয়)। প্রতিষ্ঠাতা/সভাপতির
--       জন্য সংগঠনভিত্তিক প্রতিনিধি-সংখ্যা দেখার aggregate RPC যোগ।
--
--  সবই additive ও idempotent।
-- =====================================================================

begin;

-- ১) নাম বদলালে slug সিঙ্ক ------------------------------------------------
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
  v_type text;
  v_slug text;
begin
  select type into v_type from public.organizations where id = p_org_id;
  if v_type is null then
    raise exception 'Organization not found' using errcode = 'P0002';
  end if;

  if not public.has_permission('organizations.manage', null)
     and not (public.is_partner() and public.my_org_id() = p_org_id and v_type = 'partner') then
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

-- ২) suspend/resume — অডিটে পূর্বের অবস্থাও লেখা -------------------------
create or replace function public.set_partner_organization_status(
  p_org_id uuid,
  p_status text
)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_old text;
begin
  if not public.has_permission('organizations.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_status not in ('active', 'suspended') then
    raise exception 'Invalid organization status' using errcode = '22023';
  end if;

  select status into v_old from public.organizations
   where id = p_org_id and type = 'partner';
  if v_old is null then
    raise exception 'Partner organization not found' using errcode = 'P0002';
  end if;

  update public.organizations
     set status = p_status, updated_at = now()
   where id = p_org_id and type = 'partner';

  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'organization_status',
          'organization_id=' || p_org_id::text
          || '; ' || coalesce(v_old, '?') || ' -> ' || p_status);
  return true;
end;
$function$;

revoke all on function public.set_partner_organization_status(uuid, text) from public, anon;
grant execute on function public.set_partner_organization_status(uuid, text) to authenticated;

-- ৩) সংগঠনভিত্তিক প্রতিনিধি-সংখ্যা (aggregate, কোনো ফোন/নাম নয়) ---------
create or replace function public.get_partner_org_summary()
returns table (
  org_id        uuid,
  org_name      text,
  org_slug      text,
  org_logo_url  text,
  org_status    text,
  donor_count   bigint,
  rep_count     bigint,
  created_at    timestamptz
)
language plpgsql
stable
security definer
set search_path to 'public', 'extensions'
as $function$
begin
  if not public.has_permission('organizations.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  return query
    select o.id,
           o.name,
           o.slug,
           o.logo_url,
           o.status,
           (select count(*) from public.donors d
             where d.org_id = o.id and d.deleted_at is null and d.approved)::bigint,
           (select count(*) from public.profiles p
             where p.org_id = o.id and p.role = 'partner_org' and p.is_active)::bigint,
           o.created_at
      from public.organizations o
     where o.type = 'partner'
     order by o.created_at desc;
end;
$function$;

revoke all on function public.get_partner_org_summary() from public, anon;
grant execute on function public.get_partner_org_summary() to authenticated;

commit;

-- যাচাই:
--   select * from public.get_partner_org_summary();
