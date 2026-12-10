-- =====================================================================
--  PHASE 6.1 — offline consent campaign (স্পষ্ট, অডিটযোগ্য)
--
--  কেন:
--    প্রতিষ্ঠাতা/সভাপতি সিদ্ধান্ত নিয়েছেন — বর্তমান দাতাদের সম্মতি
--    ফোন/হোয়াটসঅ্যাপে নেওয়া হয়েছে ধরে নিয়ে তালিকা চালু করা হবে
--    ("bulk trust")। কিন্তু `scbs_guard_donor_registration` ট্রিগার ও
--    `set_donor_public_consent` ইচ্ছাকৃতভাবেই স্টাফকে অন্যের হয়ে
--    সম্মতি চালু করতে দেয় না — সেটা ঠিক আছে, কারণ ওটা ব্যক্তির
--    নিজের ক্লিকের পথ।
--
--    তাই আলাদা, বেশি-বাধা-সম্পন্ন পথ: কে সম্মতি সংগ্রহ করেছে, কী
--    প্রমাণ/নোট, কখন — সব লিখে রাখা হয়; প্রতি দাতার জন্য অডিট রো
--    তৈরি হয়; এবং `public_consent_source` কলামে উৎস লেখা থাকে
--    ('self' | 'offline_campaign')। ফলে পরে যে কেউ জবাব দিতে পারবে
--    "এই নামটা কীভাবে পাবলিক হলো"।
--
--  পুনরায় চালানো নিরাপদ (idempotent)।
-- =====================================================================

begin;

-- ১) সম্মতির উৎস সংরক্ষণ -------------------------------------------------
alter table public.donors
  add column if not exists public_consent_source text;

alter table public.donors
  drop constraint if exists donors_public_consent_source_check;
alter table public.donors
  add constraint donors_public_consent_source_check
  check (
    public_consent_source is null
    or public_consent_source in ('self', 'offline_campaign')
  );

comment on column public.donors.public_consent_source is
  'কীভাবে প্রকাশ্য তালিকার সম্মতি এসেছে: self = নিজে সম্মতি দিয়েছেন, offline_campaign = সংগঠন ফোন/হোয়াটসঅ্যাপে সংগ্রহ করে রেকর্ড করেছে।';

-- ২) অফলাইন সম্মতি campaign ------------------------------------------------
create or replace function public.apply_offline_consent_campaign(
  p_donor_ids uuid[],
  p_note      text
)
returns integer
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_uid    uuid := auth.uid();
  v_role   text;
  v_note   text := btrim(coalesce(p_note, ''));
  v_id     uuid;
  v_count  integer := 0;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  select role into v_role from public.profiles where id = v_uid and is_active;
  -- এই কাজটি স্পর্শকাতর: শুধু প্রতিষ্ঠাতা / সভাপতি।
  if v_role is null or v_role not in ('admin', 'founder', 'president') then
    raise exception 'Only a founder or president can record offline consent'
      using errcode = '42501';
  end if;

  if length(v_note) < 10 then
    raise exception 'Consent proof note is required (min 10 characters)'
      using errcode = '22023';
  end if;

  if p_donor_ids is null or array_length(p_donor_ids, 1) is null then
    return 0;
  end if;

  foreach v_id in array p_donor_ids loop
    -- শুধু আমাদের সংগঠনের, অনুমোদিত, মুছে ফেলা হয়নি এমন রো।
    update public.donors
       set public_visible        = true,
           public_consent_at     = now(),
           public_consent_by     = v_uid,
           public_consent_source = 'offline_campaign'
     where id = v_id
       and approved
       and deleted_at is null
       and org_id is null;

    if found then
      v_count := v_count + 1;
      insert into public.activity_logs (actor, action, detail)
      values (v_uid::text, 'donor_consent_offline_campaign',
              'donor_id=' || v_id::text || '; proof=' || v_note);
    end if;
  end loop;

  return v_count;
end;
$function$;

revoke all on function public.apply_offline_consent_campaign(uuid[], text) from public, anon;
grant execute on function public.apply_offline_consent_campaign(uuid[], text) to authenticated;

-- ৩) সম্মতি প্রত্যাহার — একই নোট বাধ্যতামূলক নয়, কিন্তু অডিট থাকবে ----
create or replace function public.revoke_public_consent_bulk(
  p_donor_ids uuid[],
  p_reason    text default null
)
returns integer
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_uid   uuid := auth.uid();
  v_role  text;
  v_id    uuid;
  v_count integer := 0;
  v_why   text := btrim(coalesce(p_reason, ''));
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  select role into v_role from public.profiles where id = v_uid and is_active;
  if v_role is null or v_role not in
     ('admin', 'founder', 'president', 'general_secretary') then
    raise exception 'Not allowed to revoke public consent' using errcode = '42501';
  end if;

  if p_donor_ids is null then return 0; end if;

  foreach v_id in array p_donor_ids loop
    update public.donors
       set public_visible        = false,
           public_consent_at     = null,
           public_consent_by     = null,
           public_consent_source = null
     where id = v_id
       and org_id is null;

    if found then
      v_count := v_count + 1;
      insert into public.activity_logs (actor, action, detail)
      values (v_uid::text, 'donor_consent_revoked',
              'donor_id=' || v_id::text
              || case when v_why <> '' then '; reason=' || v_why else '' end);
    end if;
  end loop;

  return v_count;
end;
$function$;

revoke all on function public.revoke_public_consent_bulk(uuid[], text) from public, anon;
grant execute on function public.revoke_public_consent_bulk(uuid[], text) to authenticated;

-- ৪) নিজের সম্মতির উৎস 'self' হিসেবে চিহ্নিত করা --------------------------
create or replace function public.mark_self_consent_source()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.public_visible and new.public_consent_source is null then
    new.public_consent_source := 'self';
  end if;
  if not new.public_visible then
    new.public_consent_source := null;
  end if;
  return new;
end;
$function$;

revoke all on function public.mark_self_consent_source() from public, anon, authenticated;
drop trigger if exists scbs_mark_consent_source on public.donors;
create trigger scbs_mark_consent_source
before insert or update on public.donors
for each row execute function public.mark_self_consent_source();

-- পুরোনো সম্মতিগুলোকে 'self' ধরে নিয়ে ব্যাকফিল (কেবল যেখানে উৎস ফাঁকা)
update public.donors
   set public_consent_source = 'self'
 where public_visible is true
   and public_consent_source is null;

commit;

-- যাচাই:
--   select public_consent_source, count(*) from public.donors group by 1;
--   select public.apply_offline_consent_campaign(array['...']::uuid[], 'ফোনে সম্মতি নেওয়া হয়েছে ২০২৬-১২-১০');
