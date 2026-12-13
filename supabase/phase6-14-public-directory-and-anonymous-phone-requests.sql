-- Phase 6.14: public donor directory (phone-free) and anonymous, approval-gated contact requests.
-- Public rows are active, approved donor profiles; phone and private notes are never in the view.
-- Requester phone/details are available only to designated reviewers through security-definer RPCs.
begin;

create table if not exists public.donor_phone_requests (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references public.donors(id) on delete cascade,
  requester_name text not null,
  requester_phone text not null,
  request_message text not null,
  token_hash text not null unique,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  request_expires_at timestamptz not null default now() + interval '7 days',
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  access_expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists donor_phone_requests_queue_idx
  on public.donor_phone_requests(status, created_at desc);
create index if not exists donor_phone_requests_phone_recent_idx
  on public.donor_phone_requests(requester_phone, created_at desc);
alter table public.donor_phone_requests enable row level security;

-- Requester identity and request text are retained for no more than 90 days
-- when this cleanup runs. The service-role cleanup entry point is also called
-- on new submissions as a backstop if scheduled retention is unavailable.
create or replace function public.prune_donor_phone_requests(p_retention_days integer default 90)
returns integer
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_days integer := least(greatest(coalesce(p_retention_days,90),1),365);
  v_deleted integer;
begin
  delete from public.donor_phone_requests
   where created_at < now() - make_interval(days => v_days);
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$function$;
revoke all on function public.prune_donor_phone_requests(integer) from public, anon, authenticated;
grant execute on function public.prune_donor_phone_requests(integer) to service_role;

-- Supabase lists pg_cron as available on this project. Schedule only this
-- feature's 90-day PII purge; do not trigger unrelated legacy retention deletes.
create extension if not exists pg_cron;
do $schedule$
begin
  if not exists (select 1 from cron.job where jobname='shantichakra-donor-phone-request-purge') then
    perform cron.schedule(
      'shantichakra-donor-phone-request-purge',
      '0 21 * * *',
      'select public.prune_donor_phone_requests(90);'
    );
  end if;
end;
$schedule$;
revoke all on public.donor_phone_requests from public, anon, authenticated;

-- Separate phone-free public projection: match the current donor consent scope
-- exactly (name, blood group, district and upazila). Do not expose other profile
-- fields until donors have separately consented to those fields.
create or replace view public.public_donor_directory as
select id, full_name, blood_group, district, upazila
  from public.donors
 where approved is true and deleted_at is null and public_visible is true;
revoke all on public.public_donor_directory from public;
grant select on public.public_donor_directory to anon, authenticated;

insert into public.permission_catalog(permission_key, description)
values ('donor.contact.requests.manage', 'Review anonymous donor phone requests and contact requesters offline')
on conflict (permission_key) do nothing;
insert into public.role_permissions(role, permission_key)
select role, 'donor.contact.requests.manage'
  from (values ('admin'),('founder'),('president'),('general_secretary')) as v(role)
on conflict (role, permission_key) do nothing;

create or replace function public.submit_donor_phone_request(
  p_donor_id uuid,
  p_requester_name text,
  p_requester_phone text,
  p_request_message text
) returns table (request_id uuid, access_token text)
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_name text := nullif(trim(coalesce(p_requester_name, '')), '');
  v_phone text := regexp_replace(coalesce(p_requester_phone, ''), '[^0-9+]', '', 'g');
  v_message text := nullif(trim(coalesce(p_request_message, '')), '');
  v_token text;
  v_id uuid;
  v_recent integer;
begin
  if v_phone ~ '^01[3-9][0-9]{8}$' then
    v_phone := '+88' || v_phone;
  elsif v_phone ~ '^8801[3-9][0-9]{8}$' then
    v_phone := '+' || v_phone;
  end if;
  if v_name is null or length(v_name) < 2 or length(v_name) > 120 then
    raise exception 'Enter a valid requester name' using errcode = '22023';
  end if;
  if v_phone !~ '^\+8801[3-9][0-9]{8}$' then
    raise exception 'Enter a valid Bangladesh mobile number' using errcode = '22023';
  end if;
  if v_message is null or length(v_message) < 8 or length(v_message) > 600 then
    raise exception 'Explain why you need to contact this donor' using errcode = '22023';
  end if;
  if not exists (select 1 from public.donors d where d.id=p_donor_id and d.approved and d.deleted_at is null and d.public_visible is true) then
    raise exception 'Donor listing not found' using errcode = 'P0002';
  end if;
  perform public.prune_donor_phone_requests(90);
  select count(*) into v_recent
    from public.donor_phone_requests r
   where r.requester_phone=v_phone and r.created_at > now() - interval '24 hours';
  if v_recent >= 5 then
    raise exception 'Request limit reached; try again later' using errcode = 'P0001';
  end if;
  select count(*) into v_recent
    from public.donor_phone_requests r
   where r.donor_id=p_donor_id and r.created_at > now() - interval '1 hour';
  if v_recent >= 12 then
    raise exception 'This donor has too many recent requests' using errcode = 'P0001';
  end if;
  v_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into public.donor_phone_requests(donor_id,requester_name,requester_phone,request_message,token_hash)
  values (p_donor_id,v_name,v_phone,v_message,encode(extensions.digest(v_token,'sha256'),'hex'))
  returning id into v_id;
  return query select v_id, v_token;
end;
$function$;
revoke all on function public.submit_donor_phone_request(uuid,text,text,text) from public;
grant execute on function public.submit_donor_phone_request(uuid,text,text,text) to anon, authenticated;

create or replace function public.get_donor_phone_request_status(p_access_token text)
returns table (request_status text, donor_phone text, donor_name text, blood_group text, expires_at timestamptz)
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_hash text;
  v_req public.donor_phone_requests%rowtype;
  v_phone text;
  v_donor_name text;
  v_blood_group text;
begin
  if length(coalesce(p_access_token,'')) <> 64 or p_access_token !~ '^[a-f0-9]{64}$' then
    return;
  end if;
  v_hash := encode(extensions.digest(p_access_token,'sha256'),'hex');
  select r.* into v_req from public.donor_phone_requests r where r.token_hash=v_hash;
  if not found then return; end if;
  if v_req.status='pending' and v_req.request_expires_at <= now() then
    return query select 'expired'::text, null::text, null::text, null::text, v_req.request_expires_at;
    return;
  end if;
  if v_req.status='approved' and (v_req.access_expires_at is null or v_req.access_expires_at <= now()) then
    return query select 'expired'::text, null::text, null::text, null::text, v_req.access_expires_at;
    return;
  end if;
  if v_req.status='approved' and v_req.access_expires_at > now() then
    select d.phone, d.full_name, d.blood_group
      into v_phone, v_donor_name, v_blood_group
      from public.donors d
     where d.id=v_req.donor_id and d.approved and d.deleted_at is null and d.public_visible is true;
    if v_phone is not null then
      insert into public.activity_logs(actor,action,detail)
      values (null,'donor_phone_request_reveal','request_id='||v_req.id::text);
      return query select 'approved'::text, v_phone, v_donor_name, v_blood_group, v_req.access_expires_at;
      return;
    end if;
  end if;
  return query select v_req.status, null::text, null::text, null::text,
    case when v_req.status='approved' then v_req.access_expires_at else v_req.request_expires_at end;
end;
$function$;
revoke all on function public.get_donor_phone_request_status(text) from public;
grant execute on function public.get_donor_phone_request_status(text) to anon, authenticated;

create or replace function public.list_donor_phone_requests()
returns table (
  id uuid, donor_id uuid, donor_name text, blood_group text,
  requester_name text, requester_phone text, request_message text,
  status text, created_at timestamptz, request_expires_at timestamptz,
  access_expires_at timestamptz
)
language plpgsql
stable
security definer
set search_path to 'public', 'extensions'
as $function$
begin
  if not public.has_permission('donor.contact.requests.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return query
    select r.id, r.donor_id, d.full_name, d.blood_group,
           r.requester_name, r.requester_phone, r.request_message,
           case when r.status='pending' and r.request_expires_at <= now() then 'expired' else r.status end,
           r.created_at, r.request_expires_at, r.access_expires_at
      from public.donor_phone_requests r
      join public.donors d on d.id=r.donor_id
     order by (r.status='pending' and r.request_expires_at > now()) desc, r.created_at desc
     limit 250;
end;
$function$;
revoke all on function public.list_donor_phone_requests() from public, anon;
grant execute on function public.list_donor_phone_requests() to authenticated;

create or replace function public.review_donor_phone_request(p_request_id uuid,p_approve boolean)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not public.has_permission('donor.contact.requests.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  update public.donor_phone_requests
     set status=case when p_approve then 'approved' else 'rejected' end,
         reviewed_by=v_uid, reviewed_at=now(),
         access_expires_at=case when p_approve then now()+interval '7 days' else null end
   where id=p_request_id and status='pending' and request_expires_at > now()
     and exists (select 1 from public.donors d where d.id=donor_phone_requests.donor_id and d.approved and d.deleted_at is null and d.public_visible is true);
  if not found then raise exception 'Request not found, expired, or already reviewed' using errcode = 'P0002'; end if;
  insert into public.activity_logs(actor,action,detail)
  values(v_uid::text,case when p_approve then 'donor_phone_request_approved' else 'donor_phone_request_rejected' end,
         'request_id='||p_request_id::text);
  return true;
end;
$function$;
revoke all on function public.review_donor_phone_request(uuid,boolean) from public, anon;
grant execute on function public.review_donor_phone_request(uuid,boolean) to authenticated;

create or replace function public.list_donor_request_reviewers()
returns table (user_id uuid, full_name text, role text, is_active boolean, has_grant boolean, expires_at timestamptz)
language plpgsql
stable
security definer
set search_path to 'public', 'extensions'
as $function$
begin
  if not public.has_permission('members.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return query
    select p.id,p.full_name,p.role,p.is_active,
           exists(select 1 from public.user_permission_grants g where g.user_id=p.id and g.permission_key='donor.contact.requests.manage' and g.org_id is null and (g.expires_at is null or g.expires_at>now())),
           (select g.expires_at from public.user_permission_grants g where g.user_id=p.id and g.permission_key='donor.contact.requests.manage' and g.org_id is null and (g.expires_at is null or g.expires_at>now()) order by g.created_at desc limit 1)
      from public.profiles p
     where p.is_active and p.role not in ('admin','founder','president','general_secretary','partner_org')
     order by p.full_name nulls last
     limit 250;
end;
$function$;
revoke all on function public.list_donor_request_reviewers() from public, anon;
grant execute on function public.list_donor_request_reviewers() to authenticated;

create or replace function public.set_donor_request_reviewer(p_user_id uuid,p_grant boolean,p_days integer default 90)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_uid uuid := auth.uid();
  v_days integer := least(greatest(coalesce(p_days,90),1),365);
begin
  if v_uid is null or not public.has_permission('members.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if not exists(select 1 from public.profiles where id=p_user_id and is_active and role not in ('admin','founder','president','general_secretary','partner_org')) then
    raise exception 'Reviewer must be an active non-executive member' using errcode = '22023';
  end if;
  if p_grant then
    insert into public.user_permission_grants(user_id,permission_key,org_id,granted_by,expires_at,note)
    values(p_user_id,'donor.contact.requests.manage',null,v_uid,now()+(v_days||' days')::interval,'Designated donor contact request reviewer')
    on conflict (user_id,permission_key,(coalesce(org_id,'00000000-0000-0000-0000-000000000000'::uuid)))
    do update set granted_by=excluded.granted_by,created_at=now(),expires_at=excluded.expires_at,note=excluded.note;
  else
    delete from public.user_permission_grants where user_id=p_user_id and permission_key='donor.contact.requests.manage' and org_id is null;
  end if;
  insert into public.activity_logs(actor,action,detail)
  values(v_uid::text,case when p_grant then 'donor_request_reviewer_grant' else 'donor_request_reviewer_revoke' end,'user_id='||p_user_id::text);
  return true;
end;
$function$;
revoke all on function public.set_donor_request_reviewer(uuid,boolean,integer) from public, anon;
grant execute on function public.set_donor_request_reviewer(uuid,boolean,integer) to authenticated;

-- Extend the existing 90-day/180-day/365-day cleanup entry point. If a pg_cron
-- schedule already invokes it, requester data will be pruned alongside existing
-- retention tasks without creating or changing any cron schedule here.
create or replace function public.run_retention_cleanup()
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_contact_events integer;
  v_activity_logs integer;
  v_donor_phone_requests integer;
begin
  select public.prune_contact_events(90) into v_contact_events;
  with deleted as (
    delete from public.activity_logs where created_at < now() - interval '180 days' returning 1
  ) select count(*)::integer into v_activity_logs from deleted;
  delete from public.donors where deleted_at is not null and deleted_at < now() - interval '180 days';
  delete from public.blood_requests where deleted_at is not null and deleted_at < now() - interval '180 days';
  update public.blood_requests set deleted_at=now()
   where deleted_at is null and status in ('completed','cancelled')
     and created_at < now() - interval '365 days';
  select public.prune_donor_phone_requests(90) into v_donor_phone_requests;
  return jsonb_build_object(
    'pruned_contact_events',v_contact_events,
    'pruned_activity_logs',v_activity_logs,
    'pruned_donor_phone_requests',v_donor_phone_requests,
    'ran_at',now()
  );
end;
$function$;
revoke all on function public.run_retention_cleanup() from public, anon, authenticated;
grant execute on function public.run_retention_cleanup() to service_role;

commit;
