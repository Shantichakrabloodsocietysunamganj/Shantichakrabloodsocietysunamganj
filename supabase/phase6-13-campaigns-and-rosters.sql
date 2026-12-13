-- =====================================================================
-- PHASE 6.13 — Campaign schedules and consent-aware donor roster.
-- Compatible with the existing public.campaigns/campaign_donors tables.
-- Reviewed against production schema 2026-12-13; additive/idempotent.
-- Apply after phase6-6-invitations-and-grants.sql.
-- =====================================================================
begin;

-- These tables already exist in production. Extend them rather than creating
-- competing blood_campaigns/campaign_donors tables with incompatible shapes.
alter table public.campaigns
  add column if not exists status text not null default 'scheduled'
  check (status in ('scheduled','cancelled','completed'));

alter table public.campaign_donors
  add column if not exists district text not null default 'সুনামগঞ্জ',
  add column if not exists organization_id uuid references public.organizations(id) on delete set null,
  add column if not exists consent_to_public_listing boolean not null default false;

create index if not exists campaigns_public_schedule_idx
  on public.campaigns (starts_at, ends_at) where deleted_at is null and is_public;
create index if not exists campaign_donors_public_lookup_idx
  on public.campaign_donors (blood_group, district, upazila, full_name) where deleted_at is null;

create table if not exists public.campaign_contact_requests (
  id uuid primary key default gen_random_uuid(),
  campaign_donor_id uuid not null references public.campaign_donors(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  message text check (message is null or length(message) <= 500),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (campaign_donor_id, requester_id)
);
create index if not exists campaign_contact_requests_queue_idx
  on public.campaign_contact_requests (status, created_at desc);

alter table public.campaigns enable row level security;
alter table public.campaign_donors enable row level security;
alter table public.campaign_contact_requests enable row level security;

-- Phone-free projections. Keep the pre-existing masked-phone view untouched
-- for compatibility; this new directory only exposes consented fields.
create or replace view public.public_blood_campaigns as
  select id, title, kind, details, venue, district, upazila, starts_at, ends_at,
         status, (starts_at <= now() and ends_at > now() and status = 'scheduled') as is_live
    from public.campaigns
   where deleted_at is null and is_public and status <> 'cancelled'
     and ends_at > now() - interval '30 days';
revoke all on public.public_blood_campaigns from public, anon, authenticated;
grant select on public.public_blood_campaigns to anon, authenticated;

create or replace view public.public_partner_organizations as
  select id, name from public.organizations where type='partner' and status='active';
revoke all on public.public_partner_organizations from public, anon, authenticated;
grant select on public.public_partner_organizations to anon, authenticated;

create or replace view public.public_campaign_roster as
  select d.id, d.campaign_id, c.title as campaign_title, d.organization_id,
         coalesce(o.name, 'শান্তিচক্র ব্লাড সোসাইটি') as organization_name,
         d.full_name, d.blood_group, d.district, d.upazila, d.created_at
    from public.campaign_donors d
    left join public.organizations o on o.id = d.organization_id
    left join public.campaigns c on c.id = d.campaign_id
   where d.deleted_at is null and d.consent_to_public_listing;
revoke all on public.public_campaign_roster from public, anon, authenticated;
grant select on public.public_campaign_roster to anon, authenticated;

-- campaigns.manage and officer role defaults already exist in the production
-- capability catalog. Keep the inserts idempotent for fresh installations.
insert into public.permission_catalog (permission_key, description)
values ('campaigns.manage', 'Create blood campaigns and manage collaborative donor rosters')
on conflict (permission_key) do nothing;
insert into public.role_permissions (role, permission_key)
values ('admin','campaigns.manage'), ('founder','campaigns.manage'),
       ('president','campaigns.manage'), ('general_secretary','campaigns.manage')
on conflict do nothing;

create or replace function public.grant_campaigns_permission(
  p_user_id uuid, p_grant boolean, p_days integer default 90, p_note text default null
) returns boolean language plpgsql security definer
set search_path to 'public','extensions' as $function$
declare
  v_exp timestamptz;
  v_actor_role text;
begin
  select role into v_actor_role from public.profiles where id=auth.uid() and is_active;
  if not public.has_permission('members.manage', null) and coalesce(v_actor_role,'') <> 'general_secretary' then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id=p_user_id and is_active) then
    raise exception 'Member not found or inactive' using errcode = 'P0002';
  end if;
  if p_grant then
    v_exp := now() + (least(greatest(coalesce(p_days,90),1),365) || ' days')::interval;
    insert into public.user_permission_grants(user_id,permission_key,org_id,granted_by,expires_at,note)
    values(p_user_id,'campaigns.manage',null,auth.uid(),v_exp,nullif(trim(coalesce(p_note,'')),''))
    on conflict (user_id,permission_key,(coalesce(org_id,'00000000-0000-0000-0000-000000000000'::uuid)))
    do update set granted_by=excluded.granted_by,created_at=now(),expires_at=excluded.expires_at,note=excluded.note;
  else
    delete from public.user_permission_grants where user_id=p_user_id and permission_key='campaigns.manage' and org_id is null;
  end if;
  insert into public.activity_logs(actor,action,detail)
  values(auth.uid()::text,case when p_grant then 'campaigns_permission_granted' else 'campaigns_permission_revoked' end,
         'user_id='||p_user_id::text);
  return true;
end;
$function$;
revoke all on function public.grant_campaigns_permission(uuid,boolean,integer,text) from public,anon;
grant execute on function public.grant_campaigns_permission(uuid,boolean,integer,text) to authenticated;

create or replace function public.list_campaigns_permissions()
returns table(user_id uuid, full_name text, role text, has_grant boolean, expires_at timestamptz, role_access boolean)
language plpgsql stable security definer set search_path to 'public','extensions' as $function$
declare v_actor_role text;
begin
 select role into v_actor_role from public.profiles where id=auth.uid() and is_active;
 if not public.has_permission('members.manage',null) and coalesce(v_actor_role,'') <> 'general_secretary' then raise exception 'Not authorized' using errcode='42501'; end if;
 return query select p.id,p.full_name,p.role,
   exists(select 1 from public.user_permission_grants g where g.user_id=p.id and g.permission_key='campaigns.manage' and g.org_id is null and (g.expires_at is null or g.expires_at>now())),
   (select g.expires_at from public.user_permission_grants g where g.user_id=p.id and g.permission_key='campaigns.manage' and g.org_id is null and (g.expires_at is null or g.expires_at>now()) limit 1),
   exists(select 1 from public.role_permissions rp where rp.role=p.role and rp.permission_key='campaigns.manage')
 from public.profiles p where p.is_active order by p.full_name nulls last;
end;
$function$;
revoke all on function public.list_campaigns_permissions() from public,anon;
grant execute on function public.list_campaigns_permissions() to authenticated;

create or replace function public.save_blood_campaign(
 p_id uuid default null,p_title text default '',p_description text default null,
 p_location text default null,p_starts_at timestamptz default null,p_ends_at timestamptz default null,
 p_status text default 'scheduled'
) returns uuid language plpgsql security definer set search_path to 'public','extensions' as $function$
declare v_id uuid;
begin
 if not public.has_permission('campaigns.manage',null) then raise exception 'Not authorized' using errcode='42501'; end if;
 if length(trim(coalesce(p_title,''))) not between 3 and 120 or p_starts_at is null or p_ends_at is null or p_ends_at<=p_starts_at then
  raise exception 'Invalid campaign details' using errcode='22023'; end if;
 if p_status not in ('scheduled','cancelled','completed') then raise exception 'Invalid status' using errcode='22023'; end if;
 if p_id is null then
  insert into public.campaigns(title,kind,details,venue,starts_at,ends_at,status,is_public,created_by)
   values(trim(p_title),'blood_grouping',nullif(trim(coalesce(p_description,'')),''),nullif(trim(coalesce(p_location,'')),''),p_starts_at,p_ends_at,p_status,true,auth.uid()) returning id into v_id;
 else
  update public.campaigns set title=trim(p_title),details=nullif(trim(coalesce(p_description,'')),''),venue=nullif(trim(coalesce(p_location,'')),''),starts_at=p_starts_at,ends_at=p_ends_at,status=p_status,is_public=true
   where id=p_id and deleted_at is null returning id into v_id;
  if v_id is null then raise exception 'Campaign not found' using errcode='P0002'; end if;
 end if;
 insert into public.activity_logs(actor,action,detail) values(auth.uid()::text,'blood_campaign_saved','campaign_id='||v_id::text);
 return v_id;
end;
$function$;
revoke all on function public.save_blood_campaign(uuid,text,text,text,timestamptz,timestamptz,text) from public,anon;
grant execute on function public.save_blood_campaign(uuid,text,text,text,timestamptz,timestamptz,text) to authenticated;

create or replace function public.add_campaign_donor(
 p_campaign_id uuid,p_organization_id uuid,p_full_name text,p_phone text,p_blood_group text,
 p_district text,p_upazila text,p_consent boolean
) returns uuid language plpgsql security definer
set search_path to 'public','extensions' as $function$
declare v_id uuid;
begin
 if not public.has_permission('campaigns.manage',null) then raise exception 'Not authorized' using errcode='42501'; end if;
 if length(trim(coalesce(p_full_name,''))) not between 2 and 80 or length(trim(coalesce(p_phone,''))) not between 8 and 20 or p_blood_group not in ('A+','A-','B+','B-','AB+','AB-','O+','O-') or length(trim(coalesce(p_upazila,'')))=0 or not coalesce(p_consent,false) then
  raise exception 'Required fields or donor consent missing' using errcode='22023'; end if;
 if p_campaign_id is not null and not exists(select 1 from public.campaigns where id=p_campaign_id and deleted_at is null) then raise exception 'Campaign not found' using errcode='P0002'; end if;
 if p_organization_id is not null and not exists(select 1 from public.organizations where id=p_organization_id and type='partner' and status='active') then raise exception 'Partner organization not active' using errcode='22023'; end if;
 insert into public.campaign_donors(campaign_id,organization_id,full_name,phone,blood_group,district,upazila,added_by,consent_to_public_listing)
 values(p_campaign_id,p_organization_id,trim(p_full_name),trim(p_phone),p_blood_group,trim(coalesce(p_district,'সুনামগঞ্জ')),trim(p_upazila),auth.uid(),true) returning id into v_id;
 insert into public.activity_logs(actor,action,detail) values(auth.uid()::text,'campaign_donor_added','roster_id='||v_id::text);
 return v_id;
end;
$function$;
revoke all on function public.add_campaign_donor(uuid,uuid,text,text,text,text,text,boolean) from public,anon;
grant execute on function public.add_campaign_donor(uuid,uuid,text,text,text,text,text,boolean) to authenticated;

create or replace function public.list_campaign_donors_private()
returns table(id uuid,campaign_id uuid,organization_id uuid,campaign_title text,full_name text,phone text,blood_group text,district text,upazila text,created_at timestamptz)
language plpgsql stable security definer set search_path to 'public','extensions' as $function$
begin
 if not public.has_permission('campaigns.manage',null) then raise exception 'Not authorized' using errcode='42501'; end if;
 return query select d.id,d.campaign_id,d.organization_id,c.title,d.full_name,d.phone,d.blood_group,d.district,d.upazila,d.created_at
 from public.campaign_donors d left join public.campaigns c on c.id=d.campaign_id
 where d.deleted_at is null order by d.created_at desc;
end;
$function$;
revoke all on function public.list_campaign_donors_private() from public,anon;
grant execute on function public.list_campaign_donors_private() to authenticated;

create or replace function public.submit_campaign_contact_request(p_roster_id uuid,p_message text default null)
returns uuid language plpgsql security definer set search_path to 'public','extensions' as $function$
declare v_id uuid;
begin
 if auth.uid() is null then raise exception 'Sign in to request contact access' using errcode='42501'; end if;
 if not exists(select 1 from public.profiles where id=auth.uid() and is_active) then raise exception 'Active member account required' using errcode='42501'; end if;
 if not exists(select 1 from public.campaign_donors where id=p_roster_id and deleted_at is null and consent_to_public_listing) then raise exception 'Donor not found' using errcode='P0002'; end if;
 insert into public.campaign_contact_requests(campaign_donor_id,requester_id,message)
 values(p_roster_id,auth.uid(),nullif(left(trim(coalesce(p_message,'')),500),''))
 on conflict(campaign_donor_id,requester_id) do update set status='pending',message=excluded.message,reviewed_by=null,reviewed_at=null,created_at=now()
 returning id into v_id;
 return v_id;
end;
$function$;
revoke all on function public.submit_campaign_contact_request(uuid,text) from public,anon;
grant execute on function public.submit_campaign_contact_request(uuid,text) to authenticated;

create or replace function public.list_campaign_contact_requests()
returns table(id uuid,roster_id uuid,donor_name text,blood_group text,requester_id uuid,requester_name text,requester_phone text,request_message text,status text,created_at timestamptz)
language plpgsql stable security definer set search_path to 'public','extensions' as $function$
begin
 if not public.has_permission('campaigns.manage',null) then raise exception 'Not authorized' using errcode='42501'; end if;
 return query select r.id,d.id,d.full_name,d.blood_group,p.id,p.full_name,p.phone,r.message,r.status,r.created_at
 from public.campaign_contact_requests r join public.campaign_donors d on d.id=r.campaign_donor_id join public.profiles p on p.id=r.requester_id order by r.created_at desc;
end;
$function$;
revoke all on function public.list_campaign_contact_requests() from public,anon;
grant execute on function public.list_campaign_contact_requests() to authenticated;

create or replace function public.review_campaign_contact_request(p_request_id uuid,p_approve boolean)
returns boolean language plpgsql security definer set search_path to 'public','extensions' as $function$
begin
 if not public.has_permission('campaigns.manage',null) then raise exception 'Not authorized' using errcode='42501'; end if;
 update public.campaign_contact_requests set status=case when p_approve then 'approved' else 'rejected' end,reviewed_by=auth.uid(),reviewed_at=now() where id=p_request_id;
 if not found then raise exception 'Request not found' using errcode='P0002'; end if;
 insert into public.activity_logs(actor,action,detail) values(auth.uid()::text,case when p_approve then 'campaign_contact_approved' else 'campaign_contact_rejected' end,'request_id='||p_request_id::text);
 return true;
end;
$function$;
revoke all on function public.review_campaign_contact_request(uuid,boolean) from public,anon;
grant execute on function public.review_campaign_contact_request(uuid,boolean) to authenticated;

create or replace function public.get_my_campaign_contact_requests()
returns table(roster_id uuid,status text)
language sql stable security definer set search_path to 'public','extensions' as $function$
 select campaign_donor_id,status from public.campaign_contact_requests where requester_id=auth.uid();
$function$;
revoke all on function public.get_my_campaign_contact_requests() from public,anon;
grant execute on function public.get_my_campaign_contact_requests() to authenticated;

create or replace function public.get_campaign_donor_phone(p_roster_id uuid)
returns text language plpgsql security definer set search_path to 'public','extensions' as $function$
declare v_phone text;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if not exists(select 1 from public.profiles where id=auth.uid() and is_active) then raise exception 'Active member account required' using errcode='42501'; end if;
 if not (public.has_permission('campaigns.manage',null) or exists(select 1 from public.campaign_contact_requests r where r.campaign_donor_id=p_roster_id and r.requester_id=auth.uid() and r.status='approved')) then
  raise exception 'Contact not approved' using errcode='42501'; end if;
 select phone into v_phone from public.campaign_donors where id=p_roster_id and deleted_at is null;
 if v_phone is null then raise exception 'Donor not found' using errcode='P0002'; end if;
 insert into public.activity_logs(actor,action,detail) values(auth.uid()::text,'campaign_donor_phone_access','roster_id='||p_roster_id::text);
 return v_phone;
end;
$function$;
revoke all on function public.get_campaign_donor_phone(uuid) from public,anon;
grant execute on function public.get_campaign_donor_phone(uuid) to authenticated;

revoke all on public.campaign_contact_requests from public,anon,authenticated;

commit;