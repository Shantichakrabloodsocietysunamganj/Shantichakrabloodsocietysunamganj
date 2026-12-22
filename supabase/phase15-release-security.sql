-- Phase 1 completion / schema migration 15.
-- REVIEWED FILE, NOT AUTOMATICALLY APPLIED TO PRODUCTION.
-- Apply only after baseline/schema/backup review; see MIGRATIONS.md.
-- Adds DB-side MFA to match middleware (including legacy admin), preserves
-- non-privileged/partner scopes and keeps self profile reads available for
-- TOTP setup. Service-role/admin maintenance is outside the user JWT gate.
begin;

-- UI uses audited soft-delete; hard deletes are not a client operation.
revoke delete on public.campaigns,public.campaign_donors from authenticated;

create or replace function public.scbs_session_is_verified()
returns boolean language sql stable security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_active
      and (p.role not in ('admin','founder','president','cashier')
           or coalesce(auth.jwt()->>'aal', '') = 'aal2')
  );
$function$;
revoke all on function public.scbs_session_is_verified() from public;
grant execute on function public.scbs_session_is_verified() to authenticated;

create or replace function public.has_permission(p_permission_key text, p_org_id uuid default null)
returns boolean language sql stable security definer
set search_path = ''
as $function$
  select public.scbs_session_is_verified() and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_active
      and (
        exists (select 1 from public.role_permissions rp
          where rp.role=p.role and rp.permission_key=p_permission_key
            and (p.role <> 'partner_org' or
              (p.org_id is not null and p.org_id=p_org_id and exists
                (select 1 from public.organizations o where o.id=p.org_id and o.type='partner' and o.status='active'))))
        or exists (select 1 from public.user_permission_grants g
          where g.user_id=p.id and g.permission_key=p_permission_key
            and g.org_id is not distinct from p_org_id
            and (g.expires_at is null or g.expires_at>now())
            and (p.role <> 'partner_org' or
              (p.org_id=p_org_id and exists
                (select 1 from public.organizations o where o.id=p.org_id and o.type='partner' and o.status='active'))))
      )
  );
$function$;
revoke all on function public.has_permission(text,uuid) from public;
grant execute on function public.has_permission(text,uuid) to anon, authenticated;

-- Existing role checks are used by legacy policies/RPCs as well as capabilities.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $function$
  select public.scbs_session_is_verified() and exists
    (select 1 from public.profiles where id=auth.uid() and is_active and role in ('admin','founder','president'));
$function$;
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = ''
as $function$
  select public.scbs_session_is_verified() and exists
    (select 1 from public.profiles where id=auth.uid() and is_active and role in ('admin','founder','president','general_secretary','cashier','moderator'));
$function$;
create or replace function public.is_officer()
returns boolean language sql stable security definer set search_path = ''
as $function$
  select public.scbs_session_is_verified() and exists
    (select 1 from public.profiles where id=auth.uid() and is_active and role in ('admin','founder','president','general_secretary'));
$function$;
create or replace function public.is_finance()
returns boolean language sql stable security definer set search_path = ''
as $function$
  select public.scbs_session_is_verified() and exists
    (select 1 from public.profiles where id=auth.uid() and is_active and role in ('admin','founder','president','general_secretary','cashier'));
$function$;

-- SECURITY DEFINER RPCs can bypass RLS. This extra mutation guard also covers
-- legacy role-only functions and direct authenticated writes, including self
-- profile updates. No TRUNCATE grants are added. Auth factor setup is in auth,
-- not these tables; own profile SELECT remains unchanged to avoid a lockout.
create or replace function public.scbs_guard_verified_mutation()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  if auth.uid() is not null and public.scbs_session_is_verified() is not true then
    raise exception 'An active verified session is required' using errcode='42501';
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$function$;
revoke all on function public.scbs_guard_verified_mutation() from public, anon, authenticated;

do $guards$
declare v_table text;
begin
  foreach v_table in array array[
    'profiles','donors','blood_requests','dues_payments','finance_transactions',
    'approval_requests','user_permission_grants','role_permissions','organizations',
    'site_settings','donation_methods','campaigns','campaign_donors','donations',
    'contacts','volunteers','blogs','events','gallery','media_coverage',
    'testimonials','faqs','committee_members','invitations'
  ] loop
    -- No silent skipping: an incomplete staging schema must fail preflight.
    execute format('drop trigger if exists scbs_verified_mutation on public.%I',v_table);
    execute format('create trigger scbs_verified_mutation before insert or update or delete on public.%I for each row execute function public.scbs_guard_verified_mutation()',v_table);
  end loop;
end;
$guards$;

-- Baseline restoration: this public RPC existed live but was missing from
-- repository migrations. Preserve its public allow-list and count semantics.
create or replace function public.get_public_organizations()
returns table(id uuid,name text,slug text,logo_url text,type text,address text,contact_name text,contact_phone text,donor_count bigint)
language sql stable security definer set search_path = ''
as $function$
  select o.id,o.name,o.slug,o.logo_url,o.type,o.address,o.contact_name,o.contact_phone,
    (select count(*) from public.donors d where d.org_id=o.id and d.approved and d.deleted_at is null)::bigint
  from public.organizations o where o.status='active' and o.type in ('own','partner')
  order by (o.type='own') desc,o.name;
$function$;
revoke all on function public.get_public_organizations() from public;
grant execute on function public.get_public_organizations() to anon,authenticated;

-- Exactly eight aggregate rows for an active organization, no donor identity,
-- contact, medical information or availability. Unknown/suspended org = none.
create or replace function public.get_public_org_blood_counts(p_org_id uuid)
returns table(blood_group text,donor_count bigint)
language sql stable security definer set search_path = ''
as $function$
  select g.blood_group,count(d.id)::bigint
  from public.organizations o
  cross join (values ('A+'),('A-'),('B+'),('B-'),('AB+'),('AB-'),('O+'),('O-')) g(blood_group)
  left join public.donors d on d.org_id=o.id and d.blood_group=g.blood_group
    and d.approved and d.deleted_at is null
  where o.id=p_org_id and o.status='active' and o.type in ('own','partner')
  group by g.blood_group order by g.blood_group;
$function$;
revoke all on function public.get_public_org_blood_counts(uuid) from public;
grant execute on function public.get_public_org_blood_counts(uuid) to anon,authenticated;

-- Explicit replacement of the phase14 function follows (not a dynamic rewrite).
create or replace function public.review_finance_approval(
  p_approval_id uuid,
  p_approve boolean,
  p_note text default null
) returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_row public.approval_requests%rowtype;
  v_actor_role text;
  v_requester_can boolean;
  v_txn_id uuid;
begin
  -- কে অনুমোদন দিতে পারবে: শুধু প্রতিষ্ঠাতা/সভাপতি (মডারেটর/ক্যাশিয়ার নয়)।
  select role into v_actor_role
  from public.profiles where id = auth.uid() and is_active;
  if public.scbs_session_is_verified() is not true
     or v_actor_role is null or v_actor_role not in ('admin', 'founder', 'president') then
    raise exception 'Only a founder or the president may approve finance requests'
      using errcode = '42501';
  end if;

  select * into v_row
  from public.approval_requests where id = p_approval_id for update;
  if not found then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;
  if v_row.request_type not in ('finance_entry', 'finance_void') then
    raise exception 'Not a finance approval request' using errcode = '22023';
  end if;
  if v_row.status <> 'pending' then
    raise exception 'This request has already been reviewed' using errcode = '22023';
  end if;
  -- দ্বিতীয় অনুমোদন: নিজের অনুরোধ নিজে অনুমোদন দেওয়া যাবে না।
  if v_row.requested_by = auth.uid() then
    raise exception 'A second person must approve — you cannot review your own request'
      using errcode = '42501';
  end if;
  -- অনুরোধকারী এখনও finance.manage আছে কিনা (রোল বদলে গেলে অনুরোধ মরা)।
  select exists (
    select 1
    from public.role_permissions rp
    join public.profiles p on p.role = rp.role
    where p.id = v_row.requested_by
      and p.is_active
      and rp.permission_key = 'finance.manage'
  ) into v_requester_can;
  if not v_requester_can then
    raise exception 'The requester no longer holds finance.manage'
      using errcode = '42501';
  end if;

  if not coalesce(p_approve, false) then
    update public.approval_requests
    set status = 'rejected',
        reviewed_by = auth.uid(),
        review_note = nullif(trim(coalesce(p_note, '')), ''),
        reviewed_at = now()
    where id = p_approval_id;
    insert into public.activity_logs (actor, action, detail)
    values (auth.uid()::text, 'finance_approval',
            'approval_id=' || p_approval_id::text || '; decision=rejected');
    return false;
  end if;

  -- অনুমোদন দিলে: ট্রানজ্যাকশন-স্থানীয় টোকেন দিয়ে অঙ্ক-রোধ খোলা হয়।
  perform set_config('app.finance_approval', p_approval_id::text, true);

  if v_row.request_type = 'finance_entry' then
    v_txn_id := public.record_finance_transaction(
      (v_row.payload->>'txn_type')::text,
      (v_row.payload->>'amount')::numeric,
      (v_row.payload->>'category')::text,
      (v_row.payload->>'txn_date')::date,
      v_row.payload->>'description',
      coalesce(v_row.payload->>'method', 'cash'),
      coalesce((v_row.payload->>'public_visible')::boolean, false),
      v_row.payload->>'public_category',
      v_row.payload->>'public_note',
      v_row.requested_by            -- এন্ট্রিটি অনুরোধকারীর নামে লেখা হয়
    );
  else
    perform public.void_finance_transaction(
      (v_row.payload->>'transaction_id')::uuid,
      v_row.payload->>'reason'
    );
  end if;

  update public.approval_requests
  set status = 'approved',
      reviewed_by = auth.uid(),
      review_note = nullif(trim(coalesce(p_note, '')), ''),
      reviewed_at = now()
  where id = p_approval_id;

  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'finance_approval',
          'approval_id=' || p_approval_id::text
            || '; decision=approved; type=' || v_row.request_type
            || case when v_txn_id is not null then '; transaction_id=' || v_txn_id::text else '' end);
  return true;
end;
$$;

revoke all on function public.review_finance_approval(uuid,boolean,text) from public,anon;
grant execute on function public.review_finance_approval(uuid,boolean,text) to authenticated;
commit;
