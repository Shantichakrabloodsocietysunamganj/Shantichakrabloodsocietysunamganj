-- =====================================================================
--  PHASE 19 — BLOOD SOCIAL PLATFORM (additive, privacy-preserving)
--  Run AFTER all previous phases. Safe to re-run.
--
--  Adds the real backend for the Facebook-style blood community:
--  community posts, reactions, comments/replies, shares, saves,
--  reports/moderation, blood-request responses, structured donation
--  verification, campaign participation, notification links/preferences,
--  donor matching and real aggregate statistics.
--
--  Compatibility rules:
--   * Existing routes/tables/data are preserved.
--   * Existing blood_request statuses keep their meaning; new lifecycle
--     values responding/arranged/expired are added.
--   * Legacy donation rows are backfilled as verified (they were created
--     through the staff ledger). Member-submitted records are pending.
--   * Phone numbers stay behind the existing audited contact flows.
--     Matching/history RPCs return phone-free fields only.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Member social profile + donor availability vocabulary
-- ---------------------------------------------------------------------
alter table public.profiles
  add column if not exists bio text
    check (bio is null or length(bio) <= 300),
  add column if not exists cover_url text
    check (cover_url is null or cover_url ~ '^https://[^[:space:]]+$'),
  add column if not exists show_blood_group_in_posts boolean not null default false;

alter table public.donors
  add column if not exists availability_status text not null default 'available'
    check (availability_status in ('available', 'temporarily_unavailable', 'not_donating'));

-- Phase 11 added prior_donation_date in the repository but it is missing
-- on live production; create it idempotently so the donation-history
-- sync below (recreated with verification-state awareness) can run.
alter table public.donors
  add column if not exists prior_donation_date date;

update public.donors
   set availability_status = case when is_available then 'available' else 'temporarily_unavailable' end
 where availability_status is null
    or (availability_status = 'available' and not is_available)
    or (availability_status <> 'available' and is_available);

-- Keep the legacy boolean (used by older screens/RPCs) and the richer
-- status in step whenever only one side is changed by older code.
create or replace function public.scbs_sync_donor_availability()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if tg_op = 'INSERT' then
    new.is_available := new.availability_status = 'available';
  elsif tg_op = 'UPDATE' then
    if new.availability_status is distinct from old.availability_status
       and new.is_available is not distinct from old.is_available then
      new.is_available := new.availability_status = 'available';
    elsif new.is_available is distinct from old.is_available
       and new.availability_status is not distinct from old.availability_status then
      new.availability_status := case when new.is_available then 'available' else 'temporarily_unavailable' end;
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.scbs_sync_donor_availability() from public, anon, authenticated;
drop trigger if exists scbs_donor_availability_sync on public.donors;
create trigger scbs_donor_availability_sync
  before insert or update on public.donors
  for each row execute function public.scbs_sync_donor_availability();

-- ---------------------------------------------------------------------
-- 2) Blood-request lifecycle: add responding / arranged / expired
--    (pending and approved are retained for backward compatibility)
-- ---------------------------------------------------------------------
alter table public.blood_requests
  drop constraint if exists blood_requests_status_check;
alter table public.blood_requests
  add constraint blood_requests_status_check
  check (status in ('pending', 'approved', 'responding', 'arranged', 'completed', 'cancelled', 'expired'));

create index if not exists blood_requests_open_needed_idx
  on public.blood_requests (needed_date, status)
  where deleted_at is null;

-- ---------------------------------------------------------------------
-- 3) Structured donation records on the existing donations ledger
-- ---------------------------------------------------------------------
alter table public.donations
  add column if not exists blood_group text
    check (blood_group is null or blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  add column if not exists location text
    check (location is null or length(location) <= 200),
  add column if not exists hospital_or_org text
    check (hospital_or_org is null or length(hospital_or_org) <= 200),
  add column if not exists verification_status text not null default 'verified'
    check (verification_status in ('pending', 'verified', 'rejected')),
  add column if not exists submitted_by uuid references public.profiles(id) on delete set null,
  add column if not exists verified_by uuid references public.profiles(id) on delete set null,
  add column if not exists verified_at timestamptz;

update public.donations d
   set blood_group = donor.blood_group,
       verified_at = coalesce(d.verified_at, d.created_at, now())
  from public.donors donor
 where donor.id = d.donor_id
   and (d.blood_group is null or d.verified_at is null);

create index if not exists donations_verification_idx
  on public.donations (verification_status, donated_at desc);

-- The pre-existing history-sync trigger must only advance a donor's
-- last_donation_date for verified ledger rows. Replace its latest-date
-- computation; the statement/transition-table structure is unchanged.
create or replace function public.sync_donation_history() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare targets uuid[]; target uuid; saved date; prior date; latest date; recorded boolean;
begin
  if tg_op='INSERT' then
    select array_agg(distinct donor_id) into targets from added;
  else
    if tg_op='UPDATE' then
      if exists(select 1 from removed r left join added a using(id)
                where a.id is null or a.donor_id is distinct from r.donor_id) then
        raise exception 'Donation reassignment requires separate review';
      end if;
    end if;
    select array_agg(distinct donor_id) into targets from removed;
  end if;
  for target,saved,prior in
  select id,last_donation_date,prior_donation_date from public.donors
    where id=any(targets) order by id for update
  loop
    if tg_op='INSERT' then
      select exists(select 1 from public.donations d where d.donor_id=target and d.donated_at=saved
        and not exists(select 1 from added a where a.id=d.id)) into recorded;
    else
      select exists(select 1 from removed where donor_id=target and donated_at=saved) into recorded;
      if not recorded and tg_op='UPDATE' then
        select exists(select 1 from public.donations d where d.donor_id=target and d.donated_at=saved
          and not exists(select 1 from added a where a.id=d.id)) into recorded;
      elsif not recorded then
        select exists(select 1 from public.donations where donor_id=target and donated_at=saved) into recorded;
      end if;
    end if;
    if not recorded then prior:=saved; end if;
    select max(donated_at) into latest
      from public.donations
     where donor_id=target
       and coalesce(verification_status, 'verified') = 'verified';
    update public.donors set prior_donation_date=prior,last_donation_date=greatest(prior,latest) where id=target;
  end loop;
  return null;
end $$;
revoke all on function public.sync_donation_history() from public,anon,authenticated;

-- ---------------------------------------------------------------------
-- 4) Notifications: deep links, metadata, actor, and member preferences
-- ---------------------------------------------------------------------
alter table public.notifications
  add column if not exists link text
    check (link is null or (length(link) <= 500 and link ~ '^/(?!/)')),
  add column if not exists actor_id uuid references public.profiles(id) on delete set null,
  add column if not exists metadata jsonb not null default '{}'::jsonb;

create table if not exists public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.notification_preferences enable row level security;
revoke all on public.notification_preferences from public, anon;
grant select, insert, update, delete on public.notification_preferences to authenticated;
drop policy if exists "Own notification preferences" on public.notification_preferences;
create policy "Own notification preferences"
  on public.notification_preferences
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create or replace function public.scbs_notify_user(
  p_user_id uuid,
  p_type text,
  p_title text,
  p_body text default null,
  p_link text default null,
  p_actor_id uuid default null,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_key text;
  v_enabled boolean;
begin
  if p_user_id is null then return; end if;
  if not exists (select 1 from public.profiles where id = p_user_id and is_active) then return; end if;

  v_key := case p_type
    when 'matching_blood_request' then 'matching_requests'
    when 'emergency_blood_request' then 'matching_requests'
    when 'blood_request_response' then 'request_updates'
    when 'blood_request_status' then 'request_updates'
    when 'post_comment' then 'community_activity'
    when 'post_reaction' then 'community_activity'
    when 'donation_record' then 'donation_records'
    when 'campaign' then 'campaigns'
    else null
  end;

  if v_key is not null then
    select lower(coalesce(p.preferences ->> v_key, 'true')) not in ('false', '0', 'no')
      into v_enabled
      from public.notification_preferences p
     where p.user_id = p_user_id;
    if v_enabled is false then return; end if;
  end if;

  insert into public.notifications (user_id, title, body, type, link, actor_id, metadata)
  values (p_user_id, left(p_title, 160), left(p_body, 500), p_type, p_link, p_actor_id, coalesce(p_metadata, '{}'::jsonb));
end;
$$;
revoke all on function public.scbs_notify_user(uuid, text, text, text, text, uuid, jsonb)
  from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 5) Community tables
-- ---------------------------------------------------------------------
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  category text not null check (category in (
    'blood_needed', 'blood_donated', 'donor_availability', 'campaign',
    'success_story', 'emergency_blood_request', 'awareness', 'organization_announcement')),
  content text not null check (length(btrim(content)) between 1 and 5000),
  image_urls text[] not null default '{}'
    check (cardinality(image_urls) <= 4),
  blood_group text
    check (blood_group is null or blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  linked_request_id uuid references public.blood_requests(id) on delete set null,
  linked_campaign_id uuid references public.campaigns(id) on delete set null,
  status text not null default 'published'
    check (status in ('published', 'hidden', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists community_posts_feed_idx
  on public.community_posts (created_at desc, id desc)
  where deleted_at is null and status = 'published';
create index if not exists community_posts_author_idx
  on public.community_posts (author_id, created_at desc);
create index if not exists community_posts_category_idx
  on public.community_posts (category, created_at desc)
  where deleted_at is null and status = 'published';

create table if not exists public.post_reactions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null check (reaction in ('like', 'support')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (post_id, user_id)
);
create index if not exists post_reactions_post_idx on public.post_reactions (post_id, reaction);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.post_comments(id) on delete cascade,
  body text not null default '' check (length(body) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (deleted_at is not null or length(btrim(body)) between 1 and 1000)
);
-- Live production was created with the aliases parent_comment_id / content;
-- normalize to the canonical columns used by the app + RPCs (idempotent).
alter table public.post_comments add column if not exists parent_id uuid references public.post_comments(id) on delete cascade;
alter table public.post_comments add column if not exists body text not null default '' check (length(body) <= 1000);
do $norm$
begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='post_comments' and column_name='parent_comment_id') then
    update public.post_comments set parent_id = parent_comment_id where parent_id is null and parent_comment_id is not null;
  end if;
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='post_comments' and column_name='content') then
    update public.post_comments set body = content where (body is null or body = '') and content is not null;
  end if;
end $norm$;
alter table public.post_comments drop column if exists parent_comment_id;
alter table public.post_comments drop column if exists content;
create index if not exists post_comments_post_idx
  on public.post_comments (post_id, created_at asc);

create table if not exists public.post_shares (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create table if not exists public.saved_posts (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create table if not exists public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('misleading', 'fraud', 'spam', 'unsafe', 'other')),
  details text check (details is null or length(details) <= 500),
  status text not null default 'open'
    check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists post_reports_one_open_per_member_idx
  on public.post_reports (post_id, reporter_id)
  where status in ('open', 'reviewing');
create index if not exists post_reports_queue_idx
  on public.post_reports (status, created_at desc);

create table if not exists public.blood_request_responses (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.blood_requests(id) on delete cascade,
  donor_user_id uuid not null references public.profiles(id) on delete cascade,
  donor_id uuid references public.donors(id) on delete set null,
  message text check (message is null or length(btrim(message)) <= 500),
  status text not null default 'interested'
    check (status in ('interested', 'contact_requested', 'confirmed', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (request_id, donor_user_id)
);
create index if not exists blood_request_responses_request_idx
  on public.blood_request_responses (request_id, created_at desc);
create index if not exists blood_request_responses_donor_idx
  on public.blood_request_responses (donor_user_id, created_at desc);

create table if not exists public.campaign_participations (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'donor' check (kind in ('donor', 'volunteer')),
  status text not null default 'registered'
    check (status in ('registered', 'attended', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, user_id)
);
create index if not exists campaign_participations_campaign_idx
  on public.campaign_participations (campaign_id, status);

-- Campaign photos/reports (optional fields; existing campaigns unaffected)
alter table public.campaigns
  add column if not exists cover_url text
    check (cover_url is null or cover_url ~ '^https://[^[:space:]]+$'),
  add column if not exists report_text text
    check (report_text is null or length(report_text) <= 2000),
  add column if not exists report_url text
    check (report_url is null or report_url ~ '^https://[^[:space:]]+$');

create or replace view public.public_blood_campaigns as
select id, title, kind, details, venue, district, upazila, starts_at, ends_at,
       status,
       ((starts_at <= now()) and (ends_at > now()) and (status = 'scheduled')) as is_live,
       cover_url, report_text, report_url
  from public.campaigns
 where deleted_at is null and is_public and status <> 'cancelled'
   and ends_at > now() - interval '30 days';
revoke all on public.public_blood_campaigns from public;
grant select on public.public_blood_campaigns to anon, authenticated;

-- ---------------------------------------------------------------------
-- 6) RLS + grants for community tables
-- ---------------------------------------------------------------------
alter table public.community_posts enable row level security;
alter table public.post_reactions enable row level security;
alter table public.post_comments enable row level security;
alter table public.post_shares enable row level security;
alter table public.saved_posts enable row level security;
alter table public.post_reports enable row level security;
alter table public.blood_request_responses enable row level security;
alter table public.campaign_participations enable row level security;

revoke all on public.community_posts from public, anon, authenticated;
grant select on public.community_posts to anon, authenticated;
-- Direct writes are intentionally not granted: create/edit/delete go
-- through the validated security-definer RPCs below.
drop policy if exists "Community posts public read" on public.community_posts;
create policy "Community posts public read"
  on public.community_posts for select
  using (deleted_at is null and (status = 'published' or author_id = auth.uid() or public.is_staff()));

revoke all on public.post_reactions from public, anon, authenticated;
grant select, insert, update, delete on public.post_reactions to authenticated;
drop policy if exists "Own reactions read" on public.post_reactions;
create policy "Own reactions read" on public.post_reactions for select
  using (user_id = auth.uid() or public.is_staff());
drop policy if exists "Own reactions write" on public.post_reactions;
create policy "Own reactions write" on public.post_reactions for insert
  with check (user_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_active)
    and exists (select 1 from public.community_posts cp where cp.id = post_id and cp.status = 'published' and cp.deleted_at is null));
drop policy if exists "Own reactions update" on public.post_reactions;
create policy "Own reactions update" on public.post_reactions for update
  using (user_id = auth.uid() or public.is_staff())
  with check ((user_id = auth.uid() or public.is_staff())
    and exists (select 1 from public.community_posts cp where cp.id = post_id and cp.status = 'published' and cp.deleted_at is null));
drop policy if exists "Own reactions delete" on public.post_reactions;
create policy "Own reactions delete" on public.post_reactions for delete
  using (user_id = auth.uid() or public.is_staff());

revoke all on public.post_comments from public, anon, authenticated;
grant select on public.post_comments to anon, authenticated;
grant insert, update, delete on public.post_comments to authenticated;
drop policy if exists "Community comments read" on public.post_comments;
create policy "Community comments read" on public.post_comments for select
  using (exists (select 1 from public.community_posts cp
                  where cp.id = post_id and cp.deleted_at is null
                    and (cp.status = 'published' or cp.author_id = auth.uid() or public.is_staff()))
         or author_id = auth.uid() or public.is_staff());
drop policy if exists "Own comments insert" on public.post_comments;
create policy "Own comments insert" on public.post_comments for insert
  with check (author_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_active)
    and exists (select 1 from public.community_posts cp where cp.id = post_id and cp.status = 'published' and cp.deleted_at is null));
drop policy if exists "Own comments update" on public.post_comments;
create policy "Own comments update" on public.post_comments for update
  using (author_id = auth.uid() or public.is_staff())
  with check (author_id = auth.uid() or public.is_staff());
drop policy if exists "Own comments delete" on public.post_comments;
create policy "Own comments delete" on public.post_comments for delete
  using (author_id = auth.uid() or public.is_staff());

revoke all on public.post_shares from public, anon, authenticated;
grant select, insert, delete on public.post_shares to authenticated;
drop policy if exists "Own shares read" on public.post_shares;
create policy "Own shares read" on public.post_shares for select
  using (user_id = auth.uid() or public.is_staff());
drop policy if exists "Own shares insert" on public.post_shares;
create policy "Own shares insert" on public.post_shares for insert
  with check (user_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_active)
    and exists (select 1 from public.community_posts cp where cp.id = post_id and cp.status = 'published' and cp.deleted_at is null));
drop policy if exists "Own shares delete" on public.post_shares;
create policy "Own shares delete" on public.post_shares for delete
  using (user_id = auth.uid() or public.is_staff());

revoke all on public.saved_posts from public, anon, authenticated;
grant select, insert, delete on public.saved_posts to authenticated;
drop policy if exists "Own saves read" on public.saved_posts;
create policy "Own saves read" on public.saved_posts for select
  using (user_id = auth.uid() or public.is_staff());
drop policy if exists "Own saves insert" on public.saved_posts;
create policy "Own saves insert" on public.saved_posts for insert
  with check (user_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_active)
    and exists (select 1 from public.community_posts cp where cp.id = post_id and cp.status = 'published' and cp.deleted_at is null));
drop policy if exists "Own saves delete" on public.saved_posts;
create policy "Own saves delete" on public.saved_posts for delete
  using (user_id = auth.uid() or public.is_staff());

revoke all on public.post_reports from public, anon, authenticated;
grant select, insert, update on public.post_reports to authenticated;
drop policy if exists "Own reports read" on public.post_reports;
create policy "Own reports read" on public.post_reports for select
  using (reporter_id = auth.uid() or public.is_staff());
drop policy if exists "Own reports insert" on public.post_reports;
create policy "Own reports insert" on public.post_reports for insert
  with check (reporter_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_active)
    and exists (select 1 from public.community_posts cp where cp.id = post_id and cp.status = 'published' and cp.deleted_at is null));
drop policy if exists "Staff reports update" on public.post_reports;
create policy "Staff reports update" on public.post_reports for update
  using (public.is_staff())
  with check (public.is_staff());

revoke all on public.blood_request_responses from public, anon, authenticated;
grant select, update on public.blood_request_responses to authenticated;
drop policy if exists "Request participants read responses" on public.blood_request_responses;
create policy "Request participants read responses"
  on public.blood_request_responses for select
  using (donor_user_id = auth.uid() or public.is_staff()
         or exists (select 1 from public.blood_requests br
                     where br.id = request_id and br.requested_by = auth.uid()));
drop policy if exists "Request participants update responses" on public.blood_request_responses;
create policy "Request participants update responses"
  on public.blood_request_responses for update
  using (donor_user_id = auth.uid() or public.is_staff()
         or exists (select 1 from public.blood_requests br
                     where br.id = request_id and br.requested_by = auth.uid()))
  with check (donor_user_id = auth.uid() or public.is_staff()
         or exists (select 1 from public.blood_requests br
                     where br.id = request_id and br.requested_by = auth.uid()));

revoke all on public.campaign_participations from public, anon, authenticated;
grant select, update on public.campaign_participations to authenticated;
drop policy if exists "Own participations read" on public.campaign_participations;
create policy "Own participations read" on public.campaign_participations for select
  using (user_id = auth.uid() or public.is_staff()
         or exists (select 1 from public.campaigns c where c.id = campaign_id and c.created_by = auth.uid()));
drop policy if exists "Own participations update" on public.campaign_participations;
create policy "Own participations update" on public.campaign_participations for update
  using (user_id = auth.uid() or public.is_staff())
  with check (user_id = auth.uid() or public.is_staff());

-- Immutability guards for direct-write tables (comments/reactions/reports)
create or replace function public.scbs_guard_community_children()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_url text;
begin
  if tg_table_name = 'post_comments' then
    if tg_op = 'INSERT' or tg_op = 'UPDATE' then
      if new.parent_id is not null and not exists (
        select 1 from public.post_comments parent
         where parent.id = new.parent_id
           and parent.post_id = new.post_id
           and parent.deleted_at is null
      ) then
        raise exception 'Invalid reply parent' using errcode = '22023';
      end if;
    end if;
    if tg_op = 'UPDATE' and (new.post_id is distinct from old.post_id or new.author_id is distinct from old.author_id) then
      raise exception 'Comment destination is immutable' using errcode = '42501';
    end if;
  elsif tg_table_name = 'post_reactions' then
    if tg_op = 'UPDATE' and (new.post_id is distinct from old.post_id or new.user_id is distinct from old.user_id) then
      raise exception 'Reaction destination is immutable' using errcode = '42501';
    end if;
  elsif tg_table_name = 'post_reports' then
    if tg_op = 'UPDATE' and (new.post_id is distinct from old.post_id or new.reporter_id is distinct from old.reporter_id) then
      raise exception 'Report destination is immutable' using errcode = '42501';
    end if;
  elsif tg_table_name = 'community_posts' then
    if tg_op = 'INSERT' or tg_op = 'UPDATE' then
      if new.category not in ('blood_needed','blood_donated','donor_availability','campaign','success_story','emergency_blood_request','awareness','organization_announcement') then
        raise exception 'Invalid post category' using errcode = '22023';
      end if;
      if length(btrim(coalesce(new.content, ''))) < 1 or length(new.content) > 5000 then
        raise exception 'Post content must be 1-5000 characters' using errcode = '22023';
      end if;
      if new.blood_group is not null and new.blood_group not in ('A+','A-','B+','B-','AB+','AB-','O+','O-') then
        raise exception 'Invalid blood group' using errcode = '22023';
      end if;
      if cardinality(coalesce(new.image_urls, '{}')) > 4 then
        raise exception 'At most 4 photos' using errcode = '22023';
      end if;
      foreach v_url in array coalesce(new.image_urls, '{}') loop
        if v_url is null or length(v_url) > 2048 or v_url !~ '^https://[^[:space:]]+$' then
          raise exception 'Invalid photo URL' using errcode = '22023';
        end if;
      end loop;
    end if;
    if tg_op = 'UPDATE' and new.author_id is distinct from old.author_id then
      raise exception 'Post author is immutable' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.scbs_guard_community_children() from public, anon, authenticated;
drop trigger if exists scbs_guard_comments on public.post_comments;
create trigger scbs_guard_comments before insert or update on public.post_comments
  for each row execute function public.scbs_guard_community_children();
drop trigger if exists scbs_guard_reactions on public.post_reactions;
create trigger scbs_guard_reactions before update on public.post_reactions
  for each row execute function public.scbs_guard_community_children();
drop trigger if exists scbs_guard_reports on public.post_reports;
create trigger scbs_guard_reports before update on public.post_reports
  for each row execute function public.scbs_guard_community_children();
drop trigger if exists scbs_guard_posts on public.community_posts;
create trigger scbs_guard_posts before insert or update on public.community_posts
  for each row execute function public.scbs_guard_community_children();

-- ---------------------------------------------------------------------
-- 7) Public feed projection (phone-free; blood group only when shared)
-- ---------------------------------------------------------------------
create or replace view public.public_community_posts as
select
  p.id,
  p.author_id,
  p.category,
  p.content,
  p.image_urls,
  p.blood_group,
  p.linked_request_id,
  p.linked_campaign_id,
  p.status,
  p.created_at,
  p.updated_at,
  case when coalesce(pr.full_name, '') like '%@%' or coalesce(pr.full_name, '') = ''
       then 'সম্প্রদায়ের সদস্য' else pr.full_name end as author_name,
  pr.avatar_url as author_avatar_url,
  case when pr.show_blood_group_in_posts then pr.blood_group else null end as author_blood_group,
  coalesce(pr.is_verified, false) as author_is_verified_member,
  exists (
    select 1 from public.donors d
     where d.user_id = p.author_id and d.is_verified and d.approved and d.deleted_at is null
  ) as author_is_verified_donor,
  donor.availability_status as author_availability,
  (select count(*)::bigint from public.post_reactions r where r.post_id = p.id) as reaction_count,
  (select count(*)::bigint from public.post_reactions r where r.post_id = p.id and r.reaction = 'like') as like_count,
  (select count(*)::bigint from public.post_reactions r where r.post_id = p.id and r.reaction = 'support') as support_count,
  (select count(*)::bigint from public.post_comments c where c.post_id = p.id and c.deleted_at is null) as comment_count,
  (select count(*)::bigint from public.post_shares s where s.post_id = p.id) as share_count,
  br.blood_group as linked_request_blood_group,
  br.units_needed as linked_request_units_needed,
  br.hospital as linked_request_hospital,
  br.district as linked_request_district,
  br.upazila as linked_request_upazila,
  br.needed_date as linked_request_needed_date,
  br.status as linked_request_status,
  camp.title as linked_campaign_title,
  camp.starts_at as linked_campaign_starts_at,
  camp.venue as linked_campaign_venue
from public.community_posts p
join public.profiles pr on pr.id = p.author_id
left join lateral (
  select availability_status
    from public.donors d
   where d.user_id = p.author_id and d.deleted_at is null
   order by d.is_verified desc, d.created_at asc
   limit 1
) donor on true
left join public.blood_requests br on br.id = p.linked_request_id
left join public.campaigns camp on camp.id = p.linked_campaign_id
where p.deleted_at is null
  and (p.status = 'published' or p.author_id = auth.uid() or public.is_staff());
revoke all on public.public_community_posts from public;
grant select on public.public_community_posts to anon, authenticated;

-- Phone-free comment projection (author identity only; deleted comments
-- keep their thread position with an empty body).
create or replace view public.public_community_comments as
select
  c.id,
  c.post_id,
  c.author_id,
  c.parent_id,
  case when c.deleted_at is null then c.body else '' end as body,
  c.created_at,
  c.updated_at,
  c.deleted_at,
  case when coalesce(pr.full_name, '') like '%@%' or coalesce(pr.full_name, '') = ''
       then 'সম্প্রদায়ের সদস্য' else pr.full_name end as author_name,
  pr.avatar_url as author_avatar_url,
  case when pr.show_blood_group_in_posts then pr.blood_group else null end as author_blood_group,
  exists (
    select 1 from public.donors d
     where d.user_id = c.author_id and d.is_verified and d.approved and d.deleted_at is null
  ) as author_is_verified_donor
from public.post_comments c
join public.profiles pr on pr.id = c.author_id
where exists (
  select 1 from public.community_posts cp
   where cp.id = c.post_id and cp.deleted_at is null
     and (cp.status = 'published' or cp.author_id = auth.uid() or public.is_staff())
);
revoke all on public.public_community_comments from public;
grant select on public.public_community_comments to anon, authenticated;

-- ---------------------------------------------------------------------
-- 8) Validated RPCs (the only write paths for posts/responses/records)
-- ---------------------------------------------------------------------
create or replace function public.create_community_post(
  p_category text,
  p_content text,
  p_image_urls text[] default '{}',
  p_blood_group text default null,
  p_linked_request_id uuid default null,
  p_linked_campaign_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_content text := btrim(coalesce(p_content, ''));
  v_images text[] := coalesce(p_image_urls, '{}');
  v_url text;
  v_new_id uuid;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and is_active) then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;
  if p_category not in ('blood_needed','blood_donated','donor_availability','campaign','success_story','emergency_blood_request','awareness','organization_announcement') then
    raise exception 'Invalid post category' using errcode = '22023';
  end if;
  if length(v_content) < 1 or length(v_content) > 5000 then
    raise exception 'Post content must be 1-5000 characters' using errcode = '22023';
  end if;
  if p_blood_group is not null and p_blood_group not in ('A+','A-','B+','B-','AB+','AB-','O+','O-') then
    raise exception 'Invalid blood group' using errcode = '22023';
  end if;
  if cardinality(v_images) > 4 then
    raise exception 'At most 4 photos' using errcode = '22023';
  end if;
  foreach v_url in array v_images loop
    if v_url is null or length(v_url) > 2048 or v_url !~ '^https://[^[:space:]]+$' then
      raise exception 'Invalid photo URL' using errcode = '22023';
    end if;
  end loop;
  if p_linked_request_id is not null and not exists (
    select 1 from public.blood_requests br
     where br.id = p_linked_request_id and br.deleted_at is null
       and br.status in ('pending', 'approved', 'responding')
  ) then
    raise exception 'Linked request is not open' using errcode = '22023';
  end if;
  if p_linked_campaign_id is not null and not exists (
    select 1 from public.campaigns c
     where c.id = p_linked_campaign_id and c.deleted_at is null and c.is_public and c.status <> 'cancelled'
  ) then
    raise exception 'Linked campaign is not public' using errcode = '22023';
  end if;
  if (select count(*) from public.community_posts where author_id = v_uid and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many posts. Please try again later.' using errcode = '42900';
  end if;

  insert into public.community_posts (author_id, category, content, image_urls, blood_group, linked_request_id, linked_campaign_id)
  values (v_uid, p_category, v_content, v_images, p_blood_group, p_linked_request_id, p_linked_campaign_id)
  returning id into v_new_id;
  return v_new_id;
end;
$$;
revoke all on function public.create_community_post(text, text, text[], text, uuid, uuid) from public, anon;
grant execute on function public.create_community_post(text, text, text[], text, uuid, uuid) to authenticated;

create or replace function public.update_community_post(
  p_post_id uuid,
  p_category text,
  p_content text,
  p_image_urls text[] default null,
  p_blood_group text default null,
  p_linked_request_id uuid default null,
  p_linked_campaign_id uuid default null
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_post public.community_posts%rowtype;
  v_content text := btrim(coalesce(p_content, ''));
  v_images text[];
  v_url text;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and is_active) then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;
  select * into v_post from public.community_posts where id = p_post_id and deleted_at is null for update;
  if not found then raise exception 'Post not found' using errcode = 'P0002'; end if;
  if v_post.author_id <> v_uid and not public.is_staff() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if v_post.status = 'removed' then raise exception 'Post removed' using errcode = '22023'; end if;
  v_images := coalesce(p_image_urls, v_post.image_urls, '{}');
  if p_category not in ('blood_needed','blood_donated','donor_availability','campaign','success_story','emergency_blood_request','awareness','organization_announcement') then
    raise exception 'Invalid post category' using errcode = '22023';
  end if;
  if length(v_content) < 1 or length(v_content) > 5000 then
    raise exception 'Post content must be 1-5000 characters' using errcode = '22023';
  end if;
  if p_blood_group is not null and p_blood_group not in ('A+','A-','B+','B-','AB+','AB-','O+','O-') then
    raise exception 'Invalid blood group' using errcode = '22023';
  end if;
  if cardinality(v_images) > 4 then raise exception 'At most 4 photos' using errcode = '22023'; end if;
  foreach v_url in array v_images loop
    if v_url is null or length(v_url) > 2048 or v_url !~ '^https://[^[:space:]]+$' then
      raise exception 'Invalid photo URL' using errcode = '22023';
    end if;
  end loop;
  if p_linked_request_id is not null and not exists (
    select 1 from public.blood_requests br where br.id = p_linked_request_id and br.deleted_at is null
      and br.status in ('pending', 'approved', 'responding')) then
    raise exception 'Linked request is not open' using errcode = '22023';
  end if;
  if p_linked_campaign_id is not null and not exists (
    select 1 from public.campaigns c where c.id = p_linked_campaign_id and c.deleted_at is null and c.is_public and c.status <> 'cancelled') then
    raise exception 'Linked campaign is not public' using errcode = '22023';
  end if;

  update public.community_posts
     set category = p_category, content = v_content, image_urls = v_images,
         blood_group = p_blood_group, linked_request_id = p_linked_request_id,
         linked_campaign_id = p_linked_campaign_id, updated_at = now()
   where id = p_post_id;
  return true;
end;
$$;
revoke all on function public.update_community_post(uuid, text, text, text[], text, uuid, uuid) from public, anon;
grant execute on function public.update_community_post(uuid, text, text, text[], text, uuid, uuid) to authenticated;

create or replace function public.delete_community_post(p_post_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_author uuid;
begin
  if auth.uid() is null then raise exception 'Sign-in required' using errcode = '42501'; end if;
  select author_id into v_author from public.community_posts where id = p_post_id and deleted_at is null;
  if not found then return false; end if;
  if v_author <> auth.uid() and not public.is_staff() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  update public.community_posts set deleted_at = now(), status = 'removed', updated_at = now() where id = p_post_id;
  return true;
end;
$$;
revoke all on function public.delete_community_post(uuid) from public, anon;
grant execute on function public.delete_community_post(uuid) to authenticated;

create or replace function public.moderate_community_post(p_post_id uuid, p_action text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.is_staff() then raise exception 'Not authorized' using errcode = '42501'; end if;
  if p_action not in ('hide', 'restore', 'remove', 'publish') then
    raise exception 'Invalid moderation action' using errcode = '22023';
  end if;
  update public.community_posts
     set status = case p_action when 'hide' then 'hidden' when 'remove' then 'removed' else 'published' end,
         deleted_at = case when p_action = 'remove' then now() else null end,
         updated_at = now()
   where id = p_post_id and (deleted_at is null or p_action in ('restore','publish'));
  return found;
end;
$$;
revoke all on function public.moderate_community_post(uuid, text) from public, anon;
grant execute on function public.moderate_community_post(uuid, text) to authenticated;

create or replace function public.submit_blood_request_response(
  p_request_id uuid,
  p_message text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_req public.blood_requests%rowtype;
  v_donor_id uuid;
  v_new_id uuid;
  v_message text := nullif(btrim(coalesce(p_message, '')), '');
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and is_active) then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;
  if length(coalesce(v_message, '')) > 500 then
    raise exception 'Message is too long' using errcode = '22023';
  end if;
  select * into v_req from public.blood_requests where id = p_request_id and deleted_at is null for update;
  if not found then raise exception 'Request not found' using errcode = 'P0002'; end if;
  if v_req.status not in ('pending', 'approved', 'responding')
     or v_req.needed_date < (now() at time zone 'Asia/Dhaka')::date then
    raise exception 'This request is no longer open' using errcode = '22023';
  end if;
  if v_req.requested_by = v_uid then
    raise exception 'You cannot respond to your own request' using errcode = '22023';
  end if;
  if (select count(*) from public.blood_request_responses where donor_user_id = v_uid and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Too many responses today' using errcode = '42900';
  end if;

  select id into v_donor_id
    from public.donors
   where user_id = v_uid and deleted_at is null
   order by is_verified desc, created_at asc
   limit 1;

  if v_req.status = 'approved' then
    update public.blood_requests set status = 'responding' where id = p_request_id;
  end if;

  insert into public.blood_request_responses (request_id, donor_user_id, donor_id, message)
  values (p_request_id, v_uid, v_donor_id, v_message)
  returning id into v_new_id;
  return v_new_id;
end;
$$;
revoke all on function public.submit_blood_request_response(uuid, text) from public, anon;
grant execute on function public.submit_blood_request_response(uuid, text) to authenticated;

create or replace function public.submit_donation_record(
  p_donation_date date,
  p_units int default 1,
  p_location text default null,
  p_hospital_or_org text default null,
  p_note text default null,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_donor public.donors%rowtype;
  v_today date := (now() at time zone 'Asia/Dhaka')::date;
  v_new_id uuid;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and is_active) then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;
  select * into v_donor
    from public.donors
   where user_id = v_uid and deleted_at is null
   order by created_at asc
   limit 1;
  if not found then raise exception 'A donor profile is required' using errcode = '22023'; end if;
  if p_donation_date is null or p_donation_date > v_today or p_donation_date < v_today - interval '40 years' then
    raise exception 'Invalid donation date' using errcode = '22023';
  end if;
  if p_units is null or p_units < 1 or p_units > 10 then
    raise exception 'Units must be 1-10' using errcode = '22023';
  end if;
  if length(coalesce(btrim(p_location), '')) > 200
     or length(coalesce(btrim(p_hospital_or_org), '')) > 200
     or length(coalesce(btrim(p_note), '')) > 500 then
    raise exception 'Donation details are too long' using errcode = '22023';
  end if;
  if p_request_id is not null and not exists (
    select 1 from public.blood_requests where id = p_request_id and deleted_at is null) then
    raise exception 'Linked request not found' using errcode = '22023';
  end if;

  insert into public.donations
    (donor_id, request_id, donated_at, units, note, blood_group, location, hospital_or_org, verification_status, submitted_by)
  values
    (v_donor.id, p_request_id, p_donation_date, p_units, nullif(btrim(coalesce(p_note,'')), ''),
     v_donor.blood_group, nullif(btrim(coalesce(p_location,'')), ''),
     nullif(btrim(coalesce(p_hospital_or_org,'')), ''), 'pending', v_uid)
  returning id into v_new_id;
  return v_new_id;
end;
$$;
revoke all on function public.submit_donation_record(date, int, text, text, text, uuid) from public, anon;
grant execute on function public.submit_donation_record(date, int, text, text, text, uuid) to authenticated;

create or replace function public.review_donation_record(p_donation_id uuid, p_verification_status text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.is_staff() then raise exception 'Not authorized' using errcode = '42501'; end if;
  if p_verification_status not in ('verified', 'rejected', 'pending') then
    raise exception 'Invalid verification status' using errcode = '22023';
  end if;
  update public.donations
     set verification_status = p_verification_status,
         verified_by = auth.uid(),
         verified_at = case when p_verification_status = 'verified' then now() else verified_at end
   where id = p_donation_id;
  return found;
end;
$$;
revoke all on function public.review_donation_record(uuid, text) from public, anon;
grant execute on function public.review_donation_record(uuid, text) to authenticated;

create or replace function public.register_campaign_participation(
  p_campaign_id uuid,
  p_kind text default 'donor'
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_campaign public.campaigns%rowtype;
  v_id uuid;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and is_active) then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;
  if p_kind not in ('donor', 'volunteer') then
    raise exception 'Invalid participation kind' using errcode = '22023';
  end if;
  select * into v_campaign
    from public.campaigns
   where id = p_campaign_id and deleted_at is null and is_public and status <> 'cancelled' and ends_at > now();
  if not found then raise exception 'Campaign not open for registration' using errcode = '22023'; end if;

  insert into public.campaign_participations (campaign_id, user_id, kind, status)
  values (p_campaign_id, v_uid, p_kind, 'registered')
  on conflict (campaign_id, user_id)
  do update set kind = excluded.kind, status = 'registered', updated_at = now()
  returning id into v_id;

  if v_campaign.created_by is not null and v_campaign.created_by <> v_uid then
    perform public.scbs_notify_user(
      v_campaign.created_by, 'campaign',
      'ক্যাম্পেইনে নতুন অংশগ্রহণ',
      v_campaign.title, '/campaigns', v_uid,
      jsonb_build_object('campaign_id', p_campaign_id, 'kind', p_kind));
  end if;
  return v_id;
end;
$$;
revoke all on function public.register_campaign_participation(uuid, text) from public, anon;
grant execute on function public.register_campaign_participation(uuid, text) to authenticated;

create or replace function public.cancel_campaign_participation(p_campaign_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if auth.uid() is null then raise exception 'Sign-in required' using errcode = '42501'; end if;
  update public.campaign_participations
     set status = 'cancelled', updated_at = now()
   where campaign_id = p_campaign_id and user_id = auth.uid();
  return found;
end;
$$;
revoke all on function public.cancel_campaign_participation(uuid) from public, anon;
grant execute on function public.cancel_campaign_participation(uuid) to authenticated;

create or replace function public.update_my_social_profile(
  p_bio text default null,
  p_cover_url text default null,
  p_avatar_url text default null,
  p_show_blood_group_in_posts boolean default false,
  p_availability_status text default null
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and is_active) then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;
  if length(coalesce(p_bio, '')) > 300
     or (p_cover_url is not null and p_cover_url !~ '^https://[^[:space:]]+$')
     or (p_avatar_url is not null and p_avatar_url !~ '^https://[^[:space:]]+$')
     or (p_availability_status is not null and p_availability_status not in ('available','temporarily_unavailable','not_donating')) then
    raise exception 'Invalid profile details' using errcode = '22023';
  end if;

  update public.profiles
     set bio = nullif(btrim(coalesce(p_bio, '')), ''),
         cover_url = p_cover_url,
         avatar_url = p_avatar_url,
         show_blood_group_in_posts = coalesce(p_show_blood_group_in_posts, false),
         updated_at = now()
   where id = v_uid;

  if p_availability_status is not null then
    update public.donors
       set availability_status = p_availability_status,
           is_available = p_availability_status = 'available'
     where user_id = v_uid and deleted_at is null;
  end if;
end;
$$;
revoke all on function public.update_my_social_profile(text, text, text, boolean, text) from public, anon;
grant execute on function public.update_my_social_profile(text, text, text, boolean, text) to authenticated;

create or replace function public.expire_stale_blood_requests()
returns integer
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_count integer;
begin
  if not public.is_staff() then raise exception 'Not authorized' using errcode = '42501'; end if;
  update public.blood_requests
     set status = 'expired'
   where deleted_at is null
     and status in ('pending', 'approved', 'responding')
     and needed_date < (now() at time zone 'Asia/Dhaka')::date;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.expire_stale_blood_requests() from public, anon;
grant execute on function public.expire_stale_blood_requests() to authenticated;

create or replace function public.get_matching_donors(p_request_id uuid, p_limit integer default 6)
returns table (
  id uuid,
  full_name text,
  blood_group text,
  district text,
  upazila text,
  match_rank integer
)
language plpgsql
security definer
stable
set search_path = public, extensions
as $$
declare
  v_req public.blood_requests%rowtype;
  v_groups text[];
  v_limit integer := least(greatest(coalesce(p_limit, 6), 1), 12);
begin
  select * into v_req from public.blood_requests where id = p_request_id and deleted_at is null;
  if not found then return; end if;
  v_groups := case v_req.blood_group
    when 'O-' then array['O-']
    when 'O+' then array['O-','O+']
    when 'A-' then array['O-','A-']
    when 'A+' then array['O-','O+','A-','A+']
    when 'B-' then array['O-','B-']
    when 'B+' then array['O-','O+','B-','B+']
    when 'AB-' then array['O-','A-','B-','AB-']
    when 'AB+' then array['O-','O+','A-','A+','B-','B+','AB-','AB+']
    else array[]::text[]
  end;
  return query
  select d.id, d.full_name, d.blood_group, d.district, d.upazila,
         (case when d.upazila = v_req.upazila then 0 when d.district = v_req.district then 1 else 2 end
          + case when d.blood_group = v_req.blood_group then 0 else 10 end)::integer as match_rank
    from public.donors d
   where d.approved and d.deleted_at is null and d.public_visible
     and d.is_available and d.availability_status = 'available'
     and d.blood_group = any(v_groups)
   order by match_rank, d.full_name asc
   limit v_limit;
end;
$$;
revoke all on function public.get_matching_donors(uuid, integer) from public;
grant execute on function public.get_matching_donors(uuid, integer) to anon, authenticated;

create or replace function public.get_public_donor_donation_history(p_donor_id uuid)
returns table (
  donated_at date,
  units integer,
  blood_group text,
  location text,
  hospital_or_org text
)
language sql
security definer
stable
set search_path = public, extensions
as $$
  select d.donated_at, d.units, d.blood_group, d.location, d.hospital_or_org
    from public.donations d
    join public.donors donor on donor.id = d.donor_id
   where d.donor_id = p_donor_id
     and coalesce(d.verification_status, 'verified') = 'verified'
     and donor.approved and donor.deleted_at is null and donor.public_visible
   order by d.donated_at desc, d.created_at desc
   limit 50;
$$;
revoke all on function public.get_public_donor_donation_history(uuid) from public;
grant execute on function public.get_public_donor_donation_history(uuid) to anon, authenticated;

create or replace function public.get_blood_platform_stats()
returns table (
  total_donors bigint,
  verified_donors bigint,
  available_donors bigint,
  active_requests bigint,
  fulfilled_requests bigint,
  verified_donations bigint,
  verified_donation_units bigint,
  total_posts bigint,
  total_request_responses bigint,
  campaign_participants bigint,
  blood_group_distribution jsonb,
  monthly_donations jsonb
)
language plpgsql
security definer
stable
set search_path = public, extensions
as $$
declare
  v_groups jsonb;
  v_months jsonb;
begin
  select coalesce(jsonb_object_agg(g.blood_group, g.n), '{}'::jsonb)
    into v_groups
    from (
      select blood_group, count(*)::bigint as n
        from public.donors
       where deleted_at is null
       group by blood_group
    ) g;

  with months as (
    select date_trunc('month', (now() at time zone 'Asia/Dhaka') - (interval '1 month' * n))::date as month_start
      from generate_series(0, 11) n
  ), per_month as (
    select m.month_start,
           count(d.id)::bigint as donations,
           coalesce(sum(d.units), 0)::bigint as units
      from months m
      left join public.donations d
        on d.donated_at >= m.month_start
       and d.donated_at < (m.month_start + interval '1 month')::date
       and coalesce(d.verification_status, 'verified') = 'verified'
     group by m.month_start
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'month', to_char(month_start, 'YYYY-MM'),
           'donations', donations,
           'units', units
         ) order by month_start), '[]'::jsonb)
    into v_months
    from per_month;

  return query
  select
    (select count(*) from public.donors where deleted_at is null),
    (select count(*) from public.donors where deleted_at is null and is_verified),
    (select count(*) from public.donors where deleted_at is null and is_available and availability_status = 'available'),
    (select count(*) from public.blood_requests where deleted_at is null and status in ('pending','approved','responding','arranged')),
    (select count(*) from public.blood_requests where deleted_at is null and status = 'completed'),
    (select count(*) from public.donations where coalesce(verification_status, 'verified') = 'verified'),
    (select coalesce(sum(units), 0) from public.donations where coalesce(verification_status, 'verified') = 'verified'),
    (select count(*) from public.community_posts where deleted_at is null and status = 'published'),
    (select count(*) from public.blood_request_responses),
    (select count(*) from public.campaign_participations cp join public.campaigns c on c.id = cp.campaign_id
      where cp.status in ('registered', 'attended') and c.deleted_at is null),
    v_groups,
    v_months;
end;
$$;
revoke all on function public.get_blood_platform_stats() from public;
grant execute on function public.get_blood_platform_stats() to anon, authenticated;

-- ---------------------------------------------------------------------
-- 8b) Consent-scoped donor directory search + public donor profile.
--     Only approved, public_visible (explicit listing consent) donors
--     are returned. Phone numbers are never selected.
-- ---------------------------------------------------------------------
create or replace function public.search_public_donors(
  p_blood_group text default null,
  p_district text default null,
  p_upazila text default null,
  p_search text default null,
  p_available_only boolean default false,
  p_limit integer default 24,
  p_offset integer default 0
)
returns table (
  id uuid,
  full_name text,
  blood_group text,
  district text,
  upazila text,
  availability_status text,
  is_verified boolean,
  last_donation_date date,
  total_count bigint
)
language sql
security definer
stable
set search_path = public, extensions
as $$
  select d.id, d.full_name, d.blood_group, d.district, d.upazila,
         d.availability_status, d.is_verified, d.last_donation_date,
         count(*) over()::bigint as total_count
    from public.donors d
   where d.approved and d.deleted_at is null and d.public_visible
     and (p_blood_group is null or p_blood_group = '' or d.blood_group = p_blood_group)
     and (p_district is null or p_district = '' or d.district = p_district)
     and (p_upazila is null or p_upazila = '' or d.upazila = p_upazila)
     and (not coalesce(p_available_only, false)
          or (d.is_available and d.availability_status = 'available'))
     and (p_search is null or btrim(p_search) = ''
          or d.full_name ilike '%' || p_search || '%'
          or d.district ilike '%' || p_search || '%'
          or d.upazila ilike '%' || p_search || '%')
   order by d.full_name asc
   limit least(greatest(coalesce(p_limit, 24), 1), 100)
   offset greatest(coalesce(p_offset, 0), 0);
$$;
revoke all on function public.search_public_donors(text, text, text, text, boolean, integer, integer) from public;
grant execute on function public.search_public_donors(text, text, text, text, boolean, integer, integer) to anon, authenticated;

create or replace function public.get_public_donor_profile(p_donor_id uuid)
returns table (
  id uuid,
  user_id uuid,
  full_name text,
  blood_group text,
  district text,
  upazila text,
  availability_status text,
  is_verified boolean,
  photo_url text,
  last_donation_date date,
  verified_donation_count bigint,
  verified_donation_units bigint,
  bio text,
  cover_url text,
  avatar_url text,
  show_blood_group boolean,
  member_since timestamptz,
  created_at timestamptz
)
language sql
security definer
stable
set search_path = public, extensions
as $$
  select d.id,
         d.user_id,
         case when coalesce(d.full_name, '') like '%@%' or coalesce(d.full_name, '') = ''
              then 'রক্তদাতা' else d.full_name end,
         d.blood_group, d.district, d.upazila,
         d.availability_status, d.is_verified, d.photo_url, d.last_donation_date,
         (select count(*) from public.donations dn
           where dn.donor_id = d.id and coalesce(dn.verification_status, 'verified') = 'verified')::bigint,
         (select coalesce(sum(dn.units), 0) from public.donations dn
           where dn.donor_id = d.id and coalesce(dn.verification_status, 'verified') = 'verified')::bigint,
         p.bio, p.cover_url, p.avatar_url,
         coalesce(p.show_blood_group_in_posts, false),
         coalesce(p.joined_at, p.created_at, d.created_at),
         d.created_at
    from public.donors d
    left join public.profiles p on p.id = d.user_id
   where d.id = p_donor_id
     and d.approved and d.deleted_at is null and d.public_visible;
$$;
revoke all on function public.get_public_donor_profile(uuid) from public;
grant execute on function public.get_public_donor_profile(uuid) to anon, authenticated;

create or replace function public.is_my_blood_request(p_request_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public, extensions
as $$
  select exists (
    select 1 from public.blood_requests
     where id = p_request_id and requested_by = auth.uid()
  );
$$;
revoke all on function public.is_my_blood_request(uuid) from public, anon;
grant execute on function public.is_my_blood_request(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 9) Notification triggers (real backend notifications)
-- ---------------------------------------------------------------------
create or replace function public.scbs_notify_comment()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_author uuid; v_actor text;
begin
  if new.deleted_at is not null then return new; end if;
  select author_id into v_author from public.community_posts where id = new.post_id;
  if v_author is null or v_author = new.author_id then return new; end if;
  select case when coalesce(full_name, '') like '%@%' then 'একজন সদস্য' else full_name end
    into v_actor from public.profiles where id = new.author_id;
  perform public.scbs_notify_user(
    v_author, 'post_comment', 'আপনার পোস্টে নতুন মন্তব্য',
    coalesce(v_actor, 'একজন সদস্য') || ': ' || left(regexp_replace(new.body, '\s+', ' ', 'g'), 100),
    '/community/' || new.post_id::text, new.author_id,
    jsonb_build_object('post_id', new.post_id, 'comment_id', new.id));
  return new;
end;
$$;
revoke all on function public.scbs_notify_comment() from public, anon, authenticated;
drop trigger if exists scbs_notify_post_comment on public.post_comments;
create trigger scbs_notify_post_comment
  after insert on public.post_comments
  for each row execute function public.scbs_notify_comment();

create or replace function public.scbs_notify_reaction()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_author uuid; v_actor text;
begin
  select author_id into v_author from public.community_posts where id = new.post_id;
  if v_author is null or v_author = new.user_id then return new; end if;
  select case when coalesce(full_name, '') like '%@%' then 'একজন সদস্য' else full_name end
    into v_actor from public.profiles where id = new.user_id;
  perform public.scbs_notify_user(
    v_author, 'post_reaction', 'আপনার পোস্টে প্রতিক্রিয়া',
    coalesce(v_actor, 'একজন সদস্য') || (case new.reaction when 'support' then ' সমর্থন জানিয়েছেন।' else ' পছন্দ করেছেন।' end),
    '/community/' || new.post_id::text, new.user_id,
    jsonb_build_object('post_id', new.post_id, 'reaction', new.reaction));
  return new;
end;
$$;
revoke all on function public.scbs_notify_reaction() from public, anon, authenticated;
drop trigger if exists scbs_notify_post_reaction on public.post_reactions;
create trigger scbs_notify_post_reaction
  after insert on public.post_reactions
  for each row execute function public.scbs_notify_reaction();

create or replace function public.scbs_notify_request_response()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_req public.blood_requests%rowtype;
  v_actor text;
  v_staff uuid;
begin
  select * into v_req from public.blood_requests where id = new.request_id;
  if not found then return new; end if;
  select case when coalesce(full_name, '') like '%@%' then 'একজন সদস্য' else full_name end
    into v_actor from public.profiles where id = new.donor_user_id;
  if v_req.requested_by is not null and v_req.requested_by <> new.donor_user_id then
    perform public.scbs_notify_user(
      v_req.requested_by, 'blood_request_response', 'রক্তের অনুরোধে সাড়া পেয়েছেন',
      coalesce(v_actor, 'একজন সদস্য') || ' এই অনুরোধে সাহায্যে এগিয়ে আসতে চান।',
      '/requests/' || new.request_id::text, new.donor_user_id,
      jsonb_build_object('request_id', new.request_id, 'response_id', new.id));
  elsif v_req.requested_by is null then
    for v_staff in
      select id from public.profiles
       where is_active and role in ('admin','founder','president','general_secretary','cashier','moderator')
    loop
      perform public.scbs_notify_user(
        v_staff, 'blood_request_response', 'রক্তের অনুরোধে নতুন সাড়া',
        coalesce(v_actor, 'একজন সদস্য') || ' অনুরোধটিতে সাহায্যে এগিয়ে আসতে চান।',
        '/requests/' || new.request_id::text, new.donor_user_id,
        jsonb_build_object('request_id', new.request_id, 'response_id', new.id));
    end loop;
  end if;
  return new;
end;
$$;
revoke all on function public.scbs_notify_request_response() from public, anon, authenticated;
drop trigger if exists scbs_notify_blood_request_response on public.blood_request_responses;
create trigger scbs_notify_blood_request_response
  after insert on public.blood_request_responses
  for each row execute function public.scbs_notify_request_response();

create or replace function public.scbs_notify_request_status()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_title text; v_body text;
begin
  if new.requested_by is null or old.status is not distinct from new.status then return new; end if;
  if new.status not in ('arranged', 'completed', 'cancelled', 'expired') then return new; end if;
  v_title := case new.status
    when 'arranged' then 'রক্ত ব্যবস্থা হয়েছে'
    when 'completed' then 'অনুরোধ সম্পন্ন হিসেবে চিহ্নিত'
    when 'cancelled' then 'অনুরোধ বাতিল হয়েছে'
    else 'অনুরোধের মেয়াদ শেষ হয়েছে'
  end;
  v_body := 'আপনার রক্তের অনুরোধের অবস্থা এখন: ' || v_title || '। বিস্তারিত দেখতে অনুরোধটি খুলুন।';
  perform public.scbs_notify_user(
    new.requested_by, 'blood_request_status', v_title, v_body,
    '/requests/' || new.id::text, auth.uid(),
    jsonb_build_object('request_id', new.id, 'status', new.status));
  return new;
end;
$$;
revoke all on function public.scbs_notify_request_status() from public, anon, authenticated;
drop trigger if exists scbs_notify_blood_request_status on public.blood_requests;
create trigger scbs_notify_blood_request_status
  after update of status on public.blood_requests
  for each row execute function public.scbs_notify_request_status();

create or replace function public.scbs_notify_matching_request()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_groups text[];
begin
  v_groups := case new.blood_group
    when 'O-' then array['O-']
    when 'O+' then array['O-','O+']
    when 'A-' then array['O-','A-']
    when 'A+' then array['O-','O+','A-','A+']
    when 'B-' then array['O-','B-']
    when 'B+' then array['O-','O+','B-','B+']
    when 'AB-' then array['O-','A-','B-','AB-']
    when 'AB+' then array['O-','O+','A-','A+','B-','B+','AB-','AB+']
    else array[]::text[]
  end;
  insert into public.notifications (user_id, title, body, type, link, metadata)
  select distinct on (d.user_id)
         d.user_id,
         'আপনার গ্রুপের রক্তের অনুরোধ',
         'গ্রুপ ' || new.blood_group || ' · ' || new.hospital || ' · ' || coalesce(new.upazila, ''),
         'matching_blood_request',
         '/requests/' || new.id::text,
         jsonb_build_object('request_id', new.id, 'blood_group', new.blood_group)
    from public.donors d
    join public.profiles p on p.id = d.user_id
    left join public.notification_preferences np on np.user_id = d.user_id
   where d.user_id is not null
     and d.user_id <> new.requested_by
     and d.approved and d.deleted_at is null and d.public_visible
     and d.is_available and d.availability_status = 'available'
     and d.blood_group = any(v_groups)
     and p.is_active
     and lower(coalesce(np.preferences ->> 'matching_requests', 'true')) not in ('false', '0', 'no')
   order by d.user_id,
            (case when d.upazila = new.upazila then 0 when d.district = new.district then 1 else 2 end),
            (case when d.blood_group = new.blood_group then 0 else 1 end),
            d.created_at asc;
  return new;
end;
$$;
revoke all on function public.scbs_notify_matching_request() from public, anon, authenticated;
drop trigger if exists scbs_notify_matching_blood_request on public.blood_requests;
create trigger scbs_notify_matching_blood_request
  after insert on public.blood_requests
  for each row execute function public.scbs_notify_matching_request();

create or replace function public.scbs_notify_donation_pending()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_staff uuid; v_donor text;
begin
  if new.verification_status <> 'pending' then return new; end if;
  select full_name into v_donor from public.donors where id = new.donor_id;
  for v_staff in
    select id from public.profiles
     where is_active and role in ('admin','founder','president','general_secretary','cashier','moderator')
  loop
    perform public.scbs_notify_user(
      v_staff, 'donation_record', 'যাচাইয়ের জন্য নতুন রক্তদান রেকর্ড',
      coalesce(v_donor, 'একজন দাতা') || ' নতুন রক্তদানের তথ্য জমা দিয়েছেন।',
      '/admin/community', new.submitted_by,
      jsonb_build_object('donation_id', new.id));
  end loop;
  return new;
end;
$$;
revoke all on function public.scbs_notify_donation_pending() from public, anon, authenticated;
drop trigger if exists scbs_notify_donation_pending on public.donations;
create trigger scbs_notify_donation_pending
  after insert on public.donations
  for each row execute function public.scbs_notify_donation_pending();

create or replace function public.scbs_notify_donation_review()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_target uuid;
begin
  if old.verification_status is not distinct from new.verification_status then return new; end if;
  if new.verification_status not in ('verified', 'rejected') then return new; end if;
  v_target := coalesce(new.submitted_by, (select user_id from public.donors where id = new.donor_id));
  if v_target is null then return new; end if;
  perform public.scbs_notify_user(
    v_target, 'donation_record',
    case new.verification_status when 'verified' then 'রক্তদানের রেকর্ড যাচাই হয়েছে' else 'রক্তদানের রেকর্ড যাচাই হয়নি' end,
    case new.verification_status
      when 'verified' then 'আপনার জমা দেওয়া রক্তদানের তথ্য যাচাই সম্পন্ন হয়েছে।'
      else 'আপনার জমা দেওয়া রক্তদানের তথ্য যাচাইয়ে গৃহীত হয়নি। প্রয়োজনে সমিতির কার্যালয়ে যোগাযোগ করুন।'
    end,
    '/dashboard', auth.uid(),
    jsonb_build_object('donation_id', new.id, 'verification_status', new.verification_status));
  return new;
end;
$$;
revoke all on function public.scbs_notify_donation_review() from public, anon, authenticated;
drop trigger if exists scbs_notify_donation_review on public.donations;
create trigger scbs_notify_donation_review
  after update of verification_status on public.donations
  for each row execute function public.scbs_notify_donation_review();

create or replace function public.scbs_notify_campaign_created()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not new.is_public or new.deleted_at is not null then return new; end if;
  insert into public.notifications (user_id, title, body, type, link, actor_id, metadata)
  select p.id,
         'নতুন রক্তদান ক্যাম্পেইন',
         new.title || ' — ' || coalesce(new.venue, new.upazila, ''),
         'campaign',
         '/campaigns',
         new.created_by,
         jsonb_build_object('campaign_id', new.id)
    from public.profiles p
    left join public.notification_preferences np on np.user_id = p.id
   where p.is_active and p.id <> new.created_by
     and lower(coalesce(np.preferences ->> 'campaigns', 'true')) not in ('false', '0', 'no');
  return new;
end;
$$;
revoke all on function public.scbs_notify_campaign_created() from public, anon, authenticated;
drop trigger if exists scbs_notify_campaign_created on public.campaigns;
create trigger scbs_notify_campaign_created
  after insert on public.campaigns
  for each row execute function public.scbs_notify_campaign_created();

create or replace function public.scbs_notify_community_post()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_req public.blood_requests%rowtype;
  v_group text;
  v_groups text[];
begin
  if new.status <> 'published' or new.deleted_at is not null then return new; end if;

  if new.category = 'organization_announcement' then
    insert into public.notifications (user_id, title, body, type, link, actor_id, metadata)
    select p.id,
           'সংগঠনের ঘোষণা',
           left(regexp_replace(new.content, '\s+', ' ', 'g'), 180),
           'community_activity',
           '/community/' || new.id::text,
           new.author_id,
           jsonb_build_object('post_id', new.id, 'category', new.category)
      from public.profiles p
      left join public.notification_preferences np on np.user_id = p.id
     where p.is_active and p.id <> new.author_id
       and lower(coalesce(np.preferences ->> 'community_activity', 'true')) not in ('false', '0', 'no');
    return new;
  end if;

  if new.category not in ('blood_needed', 'emergency_blood_request') then return new; end if;

  v_group := new.blood_group;
  if new.linked_request_id is not null then
    select * into v_req from public.blood_requests where id = new.linked_request_id;
    if found then v_group := coalesce(v_group, v_req.blood_group); end if;
  end if;
  if v_group is null then return new; end if;

  v_groups := case v_group
    when 'O-' then array['O-']
    when 'O+' then array['O-','O+']
    when 'A-' then array['O-','A-']
    when 'A+' then array['O-','O+','A-','A+']
    when 'B-' then array['O-','B-']
    when 'B+' then array['O-','O+','B-','B+']
    when 'AB-' then array['O-','A-','B-','AB-']
    when 'AB+' then array['O-','O+','A-','A+','B-','B+','AB-','AB+']
    else array[]::text[]
  end;

  insert into public.notifications (user_id, title, body, type, link, actor_id, metadata)
  select distinct on (d.user_id)
         d.user_id,
         'আপনার গ্রুপের রক্তের অনুরোধ',
         left(regexp_replace(new.content, '\s+', ' ', 'g'), 180),
         'matching_blood_request',
         '/community/' || new.id::text,
         new.author_id,
         jsonb_build_object('post_id', new.id, 'blood_group', v_group)
    from public.donors d
    join public.profiles p on p.id = d.user_id
    left join public.notification_preferences np on np.user_id = d.user_id
   where d.user_id is not null
     and d.user_id <> new.author_id
     and d.approved and d.deleted_at is null and d.public_visible
     and d.is_available and d.availability_status = 'available'
     and d.blood_group = any(v_groups)
     and p.is_active
     and lower(coalesce(np.preferences ->> 'matching_requests', 'true')) not in ('false', '0', 'no')
   order by d.user_id,
            (case when v_req.id is not null and d.upazila = v_req.upazila then 0
                  when v_req.id is not null and d.district = v_req.district then 1 else 2 end),
            (case when d.blood_group = v_group then 0 else 1 end),
            d.created_at asc;
  return new;
end;
$$;
revoke all on function public.scbs_notify_community_post() from public, anon, authenticated;
drop trigger if exists scbs_notify_new_community_post on public.community_posts;
create trigger scbs_notify_new_community_post
  after insert on public.community_posts
  for each row execute function public.scbs_notify_community_post();
