-- =====================================================================
--  PHASE 23 — BLOOD DONATION AUTOMATION & TRUST ECOSYSTEM (additive)
--  Run AFTER phase22-advanced-blood-features.sql. Safe to re-run.
--
--  1) Notification engine: per-recipient delivery log for the in-app
--     channel (+ staff-gated delivery stats). Push/email/SMS have no
--     configured provider in this project — the log schema supports
--     them, but nothing pretends to send through unconfigured channels.
--  2) Availability: get_my_notification_preferences() so the donor
--     finder can default its "near" anchor from saved preferences.
--  3) Secure conversations: request-linked 2-party messaging with
--     participant-only RPCs, blocks, reports, rate limits, and a
--     phone-number guard so contact details stay off-platform.
--  4) Donation verification: requester confirmation step + owner/staff
--     record listing (phone-free).
--  5) QR + certificates: per-donation qr_token + certificate_id,
--     issuance RPC (donor owner or staff, verified only), and a
--     public verification RPC returning authorised fields only.
--  6) Fraud flags for human review (never auto-punishing).
--  7) Daily operations report RPC for CSV/PDF exports (frontend).
--  8) Audit triggers writing activity_logs (existing staff-read log).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Notification delivery log + matching v3 (logs in-app sends)
-- ---------------------------------------------------------------------
create table if not exists public.notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references public.blood_requests(id) on delete set null,
  user_id uuid references public.profiles(id) on delete cascade,
  channel text not null default 'in_app' check (channel in ('in_app', 'push', 'email', 'sms', 'telegram')),
  status text not null check (status in ('sent', 'skipped', 'failed', 'not_configured')),
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists notification_deliveries_request_idx
  on public.notification_deliveries (request_id, created_at desc);
create index if not exists notification_deliveries_created_idx
  on public.notification_deliveries (created_at desc);
alter table public.notification_deliveries enable row level security;
revoke all on public.notification_deliveries from public, anon, authenticated;

create or replace function public.scbs_notify_matching_request()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_groups text[];
  v_emergency boolean;
  v_count integer;
  v_staff uuid;
begin
  if new.status <> 'approved' then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'approved' then return new; end if;
  -- Anti-spam cooldown: never re-notify donors for the same request
  -- within one hour (e.g. approved -> pending -> approved flips).
  if exists (select 1 from public.blood_request_events e
              where e.request_id = new.id and e.event_type = 'donors_notified'
                and e.created_at >= now() - interval '1 hour') then
    return new;
  end if;

  v_emergency := coalesce(new.request_type, 'normal') = 'emergency'
    or new.needed_date <= (now() at time zone 'Asia/Dhaka')::date + 1;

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

  with sent as (
    insert into public.notifications (user_id, title, body, type, link, metadata)
    select distinct on (d.user_id)
           d.user_id,
           case when v_emergency then 'জরুরি রক্তের অনুরোধ' else 'আপনার গ্রুপের রক্তের অনুরোধ' end,
           'গ্রুপ ' || new.blood_group || ' · ' || new.hospital || ' · ' || coalesce(new.upazila, ''),
           case when v_emergency then 'emergency_blood_request' else 'matching_blood_request' end,
           '/requests/' || new.id::text,
           jsonb_build_object('request_id', new.id, 'blood_group', new.blood_group, 'emergency', v_emergency)
      from public.donors d
      join public.profiles p on p.id = d.user_id
      left join public.notification_preferences np on np.user_id = d.user_id
     where d.user_id is not null
       and d.user_id <> new.requested_by
       and d.approved and d.deleted_at is null and d.public_visible
       and d.is_available and d.availability_status = 'available'
       and d.blood_group = any(v_groups)
       and (d.last_donation_date is null
            or d.last_donation_date <= (now() at time zone 'Asia/Dhaka')::date - 90)
       and p.is_active
       and lower(coalesce(np.preferences ->> 'matching_requests', 'true')) not in ('false', '0', 'no')
     order by d.user_id,
              (case when d.upazila = new.upazila then 0 when d.district = new.district then 1 else 2 end),
              (case when d.blood_group = new.blood_group then 0 else 1 end),
              d.created_at asc
    returning user_id
  ), logged as (
    insert into public.notification_deliveries (request_id, user_id, channel, status, metadata)
    select new.id, s.user_id, 'in_app', 'sent',
           jsonb_build_object('emergency', v_emergency, 'blood_group', new.blood_group)
      from sent s
    returning id
  )
  select count(*) into v_count from sent;

  insert into public.blood_request_events (request_id, event_type, status, actor_id, metadata, created_at)
  values (new.id, 'donors_notified', null, auth.uid(),
          jsonb_build_object('notified_count', v_count, 'emergency', v_emergency), now());

  if v_emergency then
    for v_staff in
      select p.id from public.profiles p
        left join public.notification_preferences np on np.user_id = p.id
       where p.is_active and p.id <> new.requested_by
         and p.role in ('admin','founder','president','general_secretary','cashier','moderator')
         and lower(coalesce(np.preferences ->> 'matching_requests', 'true')) not in ('false', '0', 'no')
    loop
      perform public.scbs_notify_user(
        v_staff, 'emergency_blood_request', 'জরুরি রক্তের অনুরোধ',
        'গ্রুপ ' || new.blood_group || ' · ' || new.hospital || ' · ' || coalesce(new.upazila, ''),
        '/requests/' || new.id::text, new.requested_by,
        jsonb_build_object('request_id', new.id, 'emergency', true));
      insert into public.notification_deliveries (request_id, user_id, channel, status, reason, metadata)
      values (new.id, v_staff, 'in_app', 'sent', 'staff_emergency_alert',
              jsonb_build_object('emergency', true));
    end loop;
  end if;
  return new;
end;
$$;
revoke all on function public.scbs_notify_matching_request() from public, anon, authenticated;

create or replace function public.get_notification_delivery_stats(p_days integer default 30)
returns jsonb
language plpgsql
security definer
stable
set search_path = public, extensions
as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 30), 1), 365);
  v_result jsonb;
begin
  if not public.is_staff() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'period_days', v_days,
    'in_app_sent', (select count(*) from public.notification_deliveries
                     where channel = 'in_app' and status = 'sent'
                       and created_at >= now() - (v_days || ' days')::interval),
    'distinct_recipients', (select count(distinct user_id) from public.notification_deliveries
                     where channel = 'in_app' and status = 'sent'
                       and created_at >= now() - (v_days || ' days')::interval),
    'distinct_requests', (select count(distinct request_id) from public.notification_deliveries
                     where channel = 'in_app' and status = 'sent'
                       and created_at >= now() - (v_days || ' days')::interval),
    'telegram_broadcasts', (select count(*) from public.request_alerts
                     where last_attempt_at >= now() - (v_days || ' days')::interval),
    'push_configured', false,
    'email_configured', false,
    'sms_configured', false
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.get_notification_delivery_stats(integer) from public, anon;
grant execute on function public.get_notification_delivery_stats(integer) to authenticated;

-- ---------------------------------------------------------------------
-- 2) Own notification preferences (for finder defaults)
-- ---------------------------------------------------------------------
create or replace function public.get_my_notification_preferences()
returns jsonb
language sql
security definer
stable
set search_path = public, extensions
as $$
  select coalesce(
    (select preferences from public.notification_preferences where user_id = auth.uid()),
    '{}'::jsonb);
$$;
revoke all on function public.get_my_notification_preferences() from public, anon;
grant execute on function public.get_my_notification_preferences() to authenticated;

-- ---------------------------------------------------------------------
-- 3) Secure request-linked conversations
-- ---------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.blood_requests(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  donor_user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'closed')),
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (request_id, donor_user_id),
  check (requester_id <> donor_user_id)
);
create table if not exists public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.user_blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  reason text check (reason is null or char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  unique (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create table if not exists public.conversation_reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid references public.conversation_messages(id) on delete set null,
  conversation_id uuid references public.conversations(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('misleading', 'fraud', 'spam', 'unsafe', 'other')),
  details text check (details is null or char_length(details) <= 500),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists conversations_requester_idx
  on public.conversations (requester_id, last_message_at desc);
create index if not exists conversations_donor_idx
  on public.conversations (donor_user_id, last_message_at desc);
create index if not exists conversation_messages_thread_idx
  on public.conversation_messages (conversation_id, created_at asc);
create index if not exists user_blocks_blocker_idx
  on public.user_blocks (blocker_id);
create index if not exists conversation_reports_status_idx
  on public.conversation_reports (status, created_at desc);
alter table public.conversations enable row level security;
alter table public.conversation_messages enable row level security;
alter table public.user_blocks enable row level security;
alter table public.conversation_reports enable row level security;
revoke all on public.conversations from public, anon, authenticated;
revoke all on public.conversation_messages from public, anon, authenticated;
revoke all on public.user_blocks from public, anon, authenticated;
revoke all on public.conversation_reports from public, anon, authenticated;

create or replace function public.get_or_create_conversation(
  p_request_id uuid,
  p_donor_user_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_req public.blood_requests%rowtype;
  v_requester uuid;
  v_donor uuid;
  v_id uuid;
  v_today_count integer;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and is_active) then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;
  select * into v_req from public.blood_requests
   where id = p_request_id and deleted_at is null;
  if not found then raise exception 'Request not found' using errcode = '22023'; end if;
  if v_req.status in ('completed', 'cancelled', 'expired') then
    raise exception 'This request is closed' using errcode = '22023';
  end if;

  if v_req.requested_by = v_uid then
    v_requester := v_uid;
    v_donor := p_donor_user_id;
    if v_donor is null then
      raise exception 'Select a donor to message' using errcode = '22023';
    end if;
  elsif v_req.requested_by is null then
    raise exception 'This request has no registered requester to message' using errcode = '42501';
  else
    v_requester := v_req.requested_by;
    v_donor := v_uid;
  end if;
  if v_requester = v_donor then
    raise exception 'Invalid conversation members' using errcode = '22023';
  end if;

  -- Anti-spam gate: messaging unlocks only after the donor responded.
  if not exists (
    select 1 from public.blood_request_responses
     where request_id = v_req.id and donor_user_id = v_donor and status <> 'withdrawn'
  ) then
    raise exception 'Messaging is available after a donor responds to this request' using errcode = '42501';
  end if;

  if exists (
    select 1 from public.user_blocks
     where (blocker_id = v_requester and blocked_id = v_donor)
        or (blocker_id = v_donor and blocked_id = v_requester)
  ) then
    raise exception 'Messaging is blocked' using errcode = '42501';
  end if;

  select id into v_id from public.conversations
   where request_id = v_req.id and donor_user_id = v_donor;
  if found then
    update public.conversations set status = 'open' where id = v_id;
    return v_id;
  end if;

  select count(*)::integer into v_today_count
    from public.conversations
   where (requester_id = v_uid or donor_user_id = v_uid)
     and created_at >= date_trunc('day', now());
  if v_today_count >= 5 then
    raise exception 'You have started many conversations today. Please slow down.' using errcode = '42501';
  end if;

  insert into public.conversations (request_id, requester_id, donor_user_id)
  values (v_req.id, v_requester, v_donor)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.get_or_create_conversation(uuid, uuid) from public, anon;
grant execute on function public.get_or_create_conversation(uuid, uuid) to authenticated;

create or replace function public.send_conversation_message(
  p_conversation_id uuid,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_conv public.conversations%rowtype;
  v_req public.blood_requests%rowtype;
  v_body text := btrim(coalesce(p_body, ''));
  v_other uuid;
  v_hour_count integer;
  v_new_id uuid;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and is_active) then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;
  select * into v_conv from public.conversations where id = p_conversation_id;
  if not found then raise exception 'Conversation not found' using errcode = '22023'; end if;
  if v_uid not in (v_conv.requester_id, v_conv.donor_user_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;
  if v_conv.status <> 'open' then
    raise exception 'This conversation is closed' using errcode = '22023';
  end if;
  select * into v_req from public.blood_requests where id = v_conv.request_id and deleted_at is null;
  if not found or v_req.status in ('completed', 'cancelled', 'expired') then
    raise exception 'This request is closed' using errcode = '22023';
  end if;
  v_other := case when v_uid = v_conv.requester_id then v_conv.donor_user_id else v_conv.requester_id end;
  if exists (
    select 1 from public.user_blocks
     where (blocker_id = v_uid and blocked_id = v_other)
        or (blocker_id = v_other and blocked_id = v_uid)
  ) then
    raise exception 'Messaging is blocked' using errcode = '42501';
  end if;
  if char_length(v_body) < 1 or char_length(v_body) > 1000 then
    raise exception 'Message must be 1-1000 characters' using errcode = '22023';
  end if;
  -- Keep personal phone numbers off-platform (privacy by design).
  if v_body like '%+880%' or v_body ~* '(^|[^0-9])0?1[3-9][0-9]{8}([^0-9]|$)' then
    raise exception 'Phone numbers cannot be shared in messages. Please coordinate inside the platform.' using errcode = '22023';
  end if;
  select count(*)::integer into v_hour_count
    from public.conversation_messages
   where sender_id = v_uid and created_at > now() - interval '1 hour';
  if v_hour_count >= 20 then
    raise exception 'You are sending messages too quickly. Please wait a little.' using errcode = '42501';
  end if;

  insert into public.conversation_messages (conversation_id, sender_id, body)
  values (v_conv.id, v_uid, v_body)
  returning id into v_new_id;
  update public.conversations set last_message_at = now() where id = v_conv.id;

  if not exists (
    select 1 from public.notification_preferences np
     where np.user_id = v_other
       and lower(coalesce(np.preferences ->> 'request_updates', 'true')) in ('false', '0', 'no')
  ) then
    perform public.scbs_notify_user(
      v_other, 'conversation_message', 'নতুন বার্তা',
      left(v_body, 120),
      '/messages/' || v_conv.id::text, v_uid,
      jsonb_build_object('conversation_id', v_conv.id, 'request_id', v_conv.request_id));
  end if;
  return v_new_id;
end;
$$;
revoke all on function public.send_conversation_message(uuid, text) from public, anon;
grant execute on function public.send_conversation_message(uuid, text) to authenticated;

create or replace function public.get_my_conversations()
returns table (
  id uuid,
  request_id uuid,
  blood_group text,
  hospital text,
  upazila text,
  needed_date date,
  request_status text,
  other_user_id uuid,
  other_name text,
  other_avatar_url text,
  last_message_body text,
  last_message_at timestamptz,
  unread_count integer,
  i_am_requester boolean
)
language sql
security definer
stable
set search_path = public, extensions
as $$
  select c.id, c.request_id, br.blood_group, br.hospital, br.upazila, br.needed_date, br.status,
         case when c.requester_id = auth.uid() then c.donor_user_id else c.requester_id end,
         op.full_name, op.avatar_url,
         lm.body, c.last_message_at,
         (select count(*)::integer from public.conversation_messages m
           where m.conversation_id = c.id and m.sender_id <> auth.uid() and m.read_at is null),
         (c.requester_id = auth.uid())
    from public.conversations c
    join public.blood_requests br on br.id = c.request_id and br.deleted_at is null
    join public.profiles op on op.id = (case when c.requester_id = auth.uid() then c.donor_user_id else c.requester_id end)
    left join lateral (
      select m2.body from public.conversation_messages m2
       where m2.conversation_id = c.id
       order by m2.created_at desc limit 1
    ) lm on true
   where (c.requester_id = auth.uid() or c.donor_user_id = auth.uid())
     and not exists (
       select 1 from public.user_blocks b
        where b.blocker_id = auth.uid()
          and b.blocked_id = (case when c.requester_id = auth.uid() then c.donor_user_id else c.requester_id end))
   order by c.last_message_at desc
   limit 50;
$$;
revoke all on function public.get_my_conversations() from public, anon;
grant execute on function public.get_my_conversations() to authenticated;

create or replace function public.get_conversation_thread(p_conversation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_conv public.conversations%rowtype;
  v_req public.blood_requests%rowtype;
  v_other public.profiles%rowtype;
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;
  select * into v_conv from public.conversations where id = p_conversation_id;
  if not found then raise exception 'Conversation not found' using errcode = '22023'; end if;
  if v_uid not in (v_conv.requester_id, v_conv.donor_user_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;
  select * into v_req from public.blood_requests where id = v_conv.request_id;
  select * into v_other from public.profiles
   where id = (case when v_uid = v_conv.requester_id then v_conv.donor_user_id else v_conv.requester_id end);

  update public.conversation_messages
     set read_at = now()
   where conversation_id = v_conv.id and sender_id <> v_uid and read_at is null;

  select jsonb_build_object(
    'conversation', jsonb_build_object(
      'id', v_conv.id,
      'request_id', v_conv.request_id,
      'status', v_conv.status,
      'i_am_requester', v_uid = v_conv.requester_id,
      'other_user_id', v_other.id,
      'other_name', v_other.full_name,
      'other_avatar_url', v_other.avatar_url,
      'blood_group', v_req.blood_group,
      'hospital', v_req.hospital,
      'upazila', v_req.upazila,
      'district', v_req.district,
      'needed_date', v_req.needed_date,
      'request_status', v_req.status),
    'messages', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id, 'sender_id', m.sender_id, 'body', m.body,
        'read_at', m.read_at, 'created_at', m.created_at,
        'is_mine', m.sender_id = v_uid) order by m.created_at asc)
        from public.conversation_messages m
       where m.conversation_id = v_conv.id), '[]'::jsonb)
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.get_conversation_thread(uuid) from public, anon;
grant execute on function public.get_conversation_thread(uuid) to authenticated;

create or replace function public.block_user(p_user_id uuid, p_reason text default null)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Sign-in required' using errcode = '42501'; end if;
  if p_user_id = v_uid then raise exception 'You cannot block yourself' using errcode = '22023'; end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'User not found' using errcode = '22023';
  end if;
  insert into public.user_blocks (blocker_id, blocked_id, reason)
  values (v_uid, p_user_id, nullif(btrim(coalesce(p_reason, '')), ''))
  on conflict (blocker_id, blocked_id) do nothing;
  update public.conversations set status = 'closed'
   where (requester_id = v_uid and donor_user_id = p_user_id)
      or (requester_id = p_user_id and donor_user_id = v_uid);
  return true;
end;
$$;
revoke all on function public.block_user(uuid, text) from public, anon;
grant execute on function public.block_user(uuid, text) to authenticated;

create or replace function public.unblock_user(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Sign-in required' using errcode = '42501'; end if;
  delete from public.user_blocks where blocker_id = v_uid and blocked_id = p_user_id;
  return found;
end;
$$;
revoke all on function public.unblock_user(uuid) from public, anon;
grant execute on function public.unblock_user(uuid) to authenticated;

create or replace function public.report_conversation_message(
  p_message_id uuid,
  p_reason text,
  p_details text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_msg public.conversation_messages%rowtype;
  v_conv public.conversations%rowtype;
  v_new_id uuid;
begin
  if v_uid is null then raise exception 'Sign-in required' using errcode = '42501'; end if;
  if p_reason not in ('misleading', 'fraud', 'spam', 'unsafe', 'other') then
    raise exception 'Invalid report reason' using errcode = '22023';
  end if;
  if char_length(coalesce(p_details, '')) > 500 then
    raise exception 'Details are too long' using errcode = '22023';
  end if;
  select * into v_msg from public.conversation_messages where id = p_message_id;
  if not found then raise exception 'Message not found' using errcode = '22023'; end if;
  select * into v_conv from public.conversations where id = v_msg.conversation_id;
  if v_uid not in (v_conv.requester_id, v_conv.donor_user_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;
  if v_msg.sender_id = v_uid then
    raise exception 'You can only report messages from the other person' using errcode = '22023';
  end if;
  insert into public.conversation_reports (message_id, conversation_id, reporter_id, reason, details)
  values (v_msg.id, v_conv.id, v_uid, p_reason, nullif(btrim(coalesce(p_details, '')), ''))
  returning id into v_new_id;
  return v_new_id;
end;
$$;
revoke all on function public.report_conversation_message(uuid, text, text) from public, anon;
grant execute on function public.report_conversation_message(uuid, text, text) to authenticated;

create or replace function public.get_conversation_reports()
returns table (
  report_id uuid,
  message_id uuid,
  conversation_id uuid,
  request_id uuid,
  reporter_name text,
  reason text,
  details text,
  status text,
  message_body text,
  message_sender_id uuid,
  created_at timestamptz
)
language plpgsql
security definer
stable
set search_path = public, extensions
as $$
begin
  if not public.is_staff() then return; end if;
  return query
  select r.id, r.message_id, r.conversation_id, r.conversation_id, rp.full_name,
         r.reason, r.details, r.status, m.body, m.sender_id, r.created_at
    from public.conversation_reports r
    join public.profiles rp on rp.id = r.reporter_id
    left join public.conversation_messages m on m.id = r.message_id
    left join public.conversations cv on cv.id = r.conversation_id
   where r.status in ('open', 'reviewing')
   order by 11 desc
   limit 50;
end;
$$;
revoke all on function public.get_conversation_reports() from public, anon;
grant execute on function public.get_conversation_reports() to authenticated;

-- ---------------------------------------------------------------------
-- 4) Donation verification: requester confirmation + record listing
-- ---------------------------------------------------------------------
create or replace function public.confirm_donation_by_requester(p_donation_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_don public.donations%rowtype;
  v_req public.blood_requests%rowtype;
begin
  if v_uid is null then raise exception 'Sign-in required' using errcode = '42501'; end if;
  select * into v_don from public.donations where id = p_donation_id;
  if not found then raise exception 'Donation record not found' using errcode = '22023'; end if;
  if v_don.verification_status <> 'pending' then
    raise exception 'This record is already decided' using errcode = '22023';
  end if;
  if v_don.request_id is null then
    raise exception 'This donation is not linked to your request' using errcode = '42501';
  end if;
  select * into v_req from public.blood_requests where id = v_don.request_id and deleted_at is null;
  if not found then raise exception 'Request not found' using errcode = '22023'; end if;
  if v_req.requested_by is distinct from v_uid then
    raise exception 'Only the requester can confirm this donation' using errcode = '42501';
  end if;
  if exists (select 1 from public.profiles where id = v_uid and role in ('admin','founder','president','general_secretary','cashier','moderator')) then
    return public.review_donation_record(p_donation_id, 'verified');
  end if;
  -- The requester's confirmation is recorded, but admin review is still
  -- required before the record becomes verified / certificate-eligible.
  update public.donations
     set note = left(coalesce(note || '; ', '') || 'requester_confirmed:' || now()::date, 500)
   where id = p_donation_id;
  insert into public.activity_logs (actor, action, detail)
  values (v_uid::text, 'donation_requester_confirmed',
          'Donation ' || p_donation_id || ' confirmed by requester; awaiting admin review');
  return true;
end;
$$;
revoke all on function public.confirm_donation_by_requester(uuid) from public, anon;
grant execute on function public.confirm_donation_by_requester(uuid) to authenticated;

create or replace function public.get_my_donation_records(p_limit integer default 20)
returns table (
  id uuid,
  donated_at date,
  blood_group text,
  units smallint,
  location text,
  hospital_or_org text,
  verification_status text,
  request_id uuid,
  request_status text,
  submitted_by uuid,
  can_confirm boolean,
  can_review boolean,
  qr_token text,
  certificate_id text,
  certificate_issued_at timestamptz
)
language plpgsql
security definer
stable
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_is_staff boolean := public.is_staff();
  v_limit integer := least(greatest(coalesce(p_limit, 20), 1), 50);
begin
  if v_uid is null then return; end if;
  return query
  select dn.id, dn.donated_at, dn.blood_group, dn.units, dn.location, dn.hospital_or_org,
         dn.verification_status, dn.request_id, br.status as request_status,
         dn.submitted_by,
         (dn.verification_status = 'pending' and br.requested_by = v_uid) as can_confirm,
         (dn.verification_status = 'pending' and v_is_staff) as can_review,
         dn.qr_token, dn.certificate_id, dn.certificate_issued_at
    from public.donations dn
    left join public.blood_requests br on br.id = dn.request_id
    left join public.donors d on d.id = dn.donor_id
   where dn.submitted_by = v_uid
      or br.requested_by = v_uid
      or d.user_id = v_uid
      or v_is_staff
   order by dn.donated_at desc
   limit v_limit;
end;
$$;
revoke all on function public.get_my_donation_records(integer) from public, anon;
grant execute on function public.get_my_donation_records(integer) to authenticated;

-- ---------------------------------------------------------------------
-- 5) QR verification + certificates (verified records only)
-- ---------------------------------------------------------------------
alter table public.donations
  add column if not exists qr_token text,
  add column if not exists certificate_id text,
  add column if not exists certificate_issued_at timestamptz;
create unique index if not exists donations_qr_token_uidx
  on public.donations (qr_token) where qr_token is not null;
create unique index if not exists donations_certificate_id_uidx
  on public.donations (certificate_id) where certificate_id is not null;

create or replace function public.issue_donation_certificate(p_donation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_don public.donations%rowtype;
  v_owner uuid;
  v_token text;
  v_cert text;
  v_result jsonb;
begin
  if v_uid is null then raise exception 'Sign-in required' using errcode = '42501'; end if;
  select * into v_don from public.donations where id = p_donation_id;
  if not found then raise exception 'Donation record not found' using errcode = '22023'; end if;
  if v_don.verification_status <> 'verified' then
    raise exception 'Only verified donation records can receive a certificate' using errcode = '22023';
  end if;
  select d.user_id into v_owner from public.donors d where d.id = v_don.donor_id;
  if v_owner is distinct from v_uid and not public.is_staff() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if v_don.qr_token is not null and v_don.certificate_id is not null then
    select jsonb_build_object(
      'id', v_don.id, 'qr_token', v_don.qr_token, 'certificate_id', v_don.certificate_id,
      'donated_on', v_don.donated_at)
    into v_result;
    return v_result;
  end if;
  update public.donations
     set qr_token = coalesce(qr_token,
            'scbs_' || substr(md5(gen_random_uuid()::text || id::text), 1, 30)),
         certificate_id = coalesce(certificate_id,
            'SCBS-CERT-' || to_char(donated_at, 'YYYY') || '-' || upper(substr(md5(id::text || gen_random_uuid()::text), 1, 8))),
         certificate_issued_at = coalesce(certificate_issued_at, now())
   where id = v_don.id
   returning qr_token, certificate_id into v_token, v_cert;
  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'donation_certificate_issued',
          'Certificate ' || v_cert || ' issued for donation ' || v_don.id);
  select jsonb_build_object(
    'id', v_don.id, 'qr_token', v_token, 'certificate_id', v_cert,
    'donated_on', v_don.donated_at)
  into v_result;
  return v_result;
end;
$$;
revoke all on function public.issue_donation_certificate(uuid) from public, anon;
grant execute on function public.issue_donation_certificate(uuid) to authenticated;

create or replace function public.get_public_donation_certificate(p_token text)
returns jsonb
language plpgsql
security definer
stable
set search_path = public, extensions
as $$
declare
  v_don public.donations%rowtype;
  v_donor_name text;
  v_result jsonb;
begin
  if p_token is null or btrim(p_token) = '' then return null; end if;
  select * into v_don from public.donations where qr_token = btrim(p_token);
  if not found or v_don.verification_status <> 'verified' then return null; end if;
  select p.full_name into v_donor_name
    from public.profiles p
    join public.donors d on d.user_id = p.id
   where d.id = v_don.donor_id;
  select jsonb_build_object(
    'organization', 'শান্তিচক্র রক্তদান সংস্থা',
    'donor_name', v_donor_name,
    'donated_on', v_don.donated_at,
    'certificate_id', v_don.certificate_id,
    'verified', true,
    'verified_at', v_don.verified_at,
    'issued_at', v_don.certificate_issued_at,
    'qr_token', v_don.qr_token)
  into v_result;
  return v_result;
end;
$$;
revoke all on function public.get_public_donation_certificate(text) from public, anon, authenticated;
grant execute on function public.get_public_donation_certificate(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 6) Fraud review flags (human review only — nothing auto-punishes)
-- ---------------------------------------------------------------------
create table if not exists public.fraud_flags (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('donation', 'blood_request', 'donor', 'user', 'post', 'comment', 'conversation_message')),
  entity_id text not null,
  flag_type text not null check (flag_type in ('duplicate_donation', 'rapid_responses', 'multiple_requests', 'repeated_reports', 'new_account_donation', 'generic')),
  reason text not null,
  metadata jsonb not null default '{}'::jsonb,
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists fraud_flags_status_idx on public.fraud_flags (status, created_at desc);
create unique index if not exists fraud_flags_open_uidx
  on public.fraud_flags (entity_type, entity_id, flag_type) where status = 'open';
alter table public.fraud_flags enable row level security;
revoke all on public.fraud_flags from public, anon, authenticated;

create or replace function public.get_fraud_flags()
returns table (
  id uuid,
  entity_type text,
  entity_id text,
  flag_type text,
  reason text,
  status text,
  created_at timestamptz
)
language plpgsql
security definer
stable
set search_path = public, extensions
as $$
begin
  if not public.is_staff() then return; end if;
  return query
  select f.id, f.entity_type, f.entity_id, f.flag_type, f.reason, f.status, f.created_at
    from public.fraud_flags f
   where f.status in ('open', 'reviewing')
   order by f.created_at desc
   limit 50;
end;
$$;
revoke all on function public.get_fraud_flags() from public, anon;
grant execute on function public.get_fraud_flags() to authenticated;

create or replace function public.review_fraud_flag(
  p_flag_id uuid,
  p_status text
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_uid uuid := auth.uid();
begin
  if not public.is_staff() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_status not in ('open', 'reviewing', 'resolved', 'dismissed') then
    raise exception 'Invalid status' using errcode = '22023';
  end if;
  update public.fraud_flags
     set status = p_status,
         reviewed_by = case when p_status in ('open', 'reviewing') then null else v_uid end,
         reviewed_at = case when p_status in ('open', 'reviewing') then null else now() end
   where id = p_flag_id;
  if not found then raise exception 'Flag not found' using errcode = '22023'; end if;
  insert into public.activity_logs (actor, action, detail)
  values (v_uid::text, 'fraud_flag_reviewed',
          'Flag ' || p_flag_id || ' set to ' || p_status);
  return true;
end;
$$;
revoke all on function public.review_fraud_flag(uuid, text) from public, anon;
grant execute on function public.review_fraud_flag(uuid, text) to authenticated;

create or replace function public.refresh_fraud_flags()
returns integer
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_inserted integer := 0;
begin
  if not public.is_staff() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  with ins as (
    insert into public.fraud_flags (entity_type, entity_id, flag_type, reason, metadata)
    select 'donation', d.id::text, 'duplicate_donation',
           'Same donor submitted a donation for the same date twice',
           jsonb_build_object('donation_id', d.id, 'donor_id', d.donor_id)
      from public.donations d
     where d.created_at >= now() - interval '7 days'
       and exists (select 1 from public.donations d2
                    where d2.donor_id = d.donor_id and d2.id <> d.id
                      and d2.donated_at = d.donated_at)
    on conflict (entity_type, entity_id, flag_type) where status = 'open' do nothing
    returning id
  )
  select count(*)::integer into v_inserted from ins;

  with ins2 as (
    insert into public.fraud_flags (entity_type, entity_id, flag_type, reason, metadata)
    select 'user', r.donor_user_id::text, 'rapid_responses',
           'Donor responded to many different requests quickly',
           jsonb_build_object('responses_1h', c)
      from (
        select donor_user_id, count(*) as c
          from public.blood_request_responses
         where created_at >= now() - interval '1 hour'
         group by donor_user_id
        having count(*) >= 5
      ) agg
      join public.blood_request_responses r on r.donor_user_id = agg.donor_user_id
    on conflict (entity_type, entity_id, flag_type) where status = 'open' do nothing
    returning id
  )
  select v_inserted + count(*)::integer into v_inserted from ins2;

  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'fraud_flags_refreshed', v_inserted || ' new flags created for review');
  return v_inserted;
end;
$$;
revoke all on function public.refresh_fraud_flags() from public, anon;
grant execute on function public.refresh_fraud_flags() to authenticated;

-- ---------------------------------------------------------------------
-- 7) Daily operations report (CSV/PDF generated in the frontend)
-- ---------------------------------------------------------------------
create or replace function public.get_daily_operations_report(p_days integer default 30)
returns jsonb
language plpgsql
security definer
stable
set search_path = public, extensions
as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 30), 1), 365);
  v_from timestamptz := now() - (v_days || ' days')::interval;
  v_result jsonb;
begin
  if not public.is_staff() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'period_days', v_days,
    'generated_at', now(),
    'requests_total', (select count(*) from public.blood_requests where created_at >= v_from and deleted_at is null),
    'requests_completed', (select count(*) from public.blood_requests where created_at >= v_from and deleted_at is null and status = 'completed'),
    'requests_cancelled', (select count(*) from public.blood_requests where created_at >= v_from and deleted_at is null and status = 'cancelled'),
    'requests_expired', (select count(*) from public.blood_requests where created_at >= v_from and deleted_at is null and status = 'expired'),
    'requests_pending', (select count(*) from public.blood_requests where created_at >= v_from and deleted_at is null and status = 'pending'),
    'requests_approved', (select count(*) from public.blood_requests where created_at >= v_from and deleted_at is null and status = 'approved'),
    'donations_verified', (select count(*) from public.donations where verification_status = 'verified' and verified_at >= v_from),
    'donations_pending', (select count(*) from public.donations where verification_status = 'pending' and created_at >= v_from),
    'donations_rejected', (select count(*) from public.donations where verification_status = 'rejected' and created_at >= v_from),
    'new_donors', (select count(*) from public.donors where created_at >= v_from),
    'new_users', (select count(*) from public.profiles where created_at >= v_from),
    'campaigns', (select count(*) from public.campaigns where created_at >= v_from and status = 'published'),
    'by_blood_group', coalesce((
      select jsonb_object_agg(blood_group, c)
        from (select blood_group, count(*) as c from public.blood_requests
               where created_at >= v_from and deleted_at is null and blood_group is not null
               group by blood_group) g), '{}'::jsonb),
    'by_status', coalesce((
      select jsonb_object_agg(status, c)
        from (select status, count(*) as c from public.blood_requests
               where created_at >= v_from and deleted_at is null
               group by status) s), '{}'::jsonb),
    'unfulfilled', (select count(*) from public.blood_requests
                     where created_at >= v_from and deleted_at is null
                       and status in ('expired', 'cancelled')),
    'open_reports_posts', (select count(*) from public.post_reports where status = 'open'),
    'open_conversation_reports', (select count(*) from public.conversation_reports where status = 'open'),
    'open_fraud_flags', (select count(*) from public.fraud_flags where status = 'open')
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.get_daily_operations_report(integer) from public, anon;
grant execute on function public.get_daily_operations_report(integer) to authenticated;

-- ---------------------------------------------------------------------
-- 8) Immutable audit trail (definer-written; staff-read only)
-- ---------------------------------------------------------------------
create or replace function public.scbs_audit_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  insert into public.activity_logs (actor, action, detail)
  values (
    coalesce(auth.uid()::text, 'system'),
    'status_change:' || tg_table_name,
    tg_table_name || ':' || (to_jsonb(old) ->> 'id')
      || ' from ' || case when tg_table_name = 'donations'
           then coalesce(to_jsonb(old) ->> 'verification_status', '?')
           else coalesce(to_jsonb(old) ->> 'status', '?') end
      || ' to ' || case when tg_table_name = 'donations'
           then coalesce(to_jsonb(new) ->> 'verification_status', '?')
           else coalesce(to_jsonb(new) ->> 'status', '?') end);
  return new;
end;
$$;
revoke all on function public.scbs_audit_status_change() from public, anon, authenticated;

drop trigger if exists blood_requests_audit_status on public.blood_requests;
create trigger blood_requests_audit_status
  after update of status on public.blood_requests
  for each row
  when (old.status is distinct from new.status)
  execute function public.scbs_audit_status_change();

drop trigger if exists donations_audit_status on public.donations;
create trigger donations_audit_status
  after update of verification_status on public.donations
  for each row
  when (old.verification_status is distinct from new.verification_status)
  execute function public.scbs_audit_status_change();

-- ---------------------------------------------------------------------
-- 9) Staff review of conversation reports
-- ---------------------------------------------------------------------
create or replace function public.review_conversation_report(
  p_report_id uuid,
  p_status text
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_uid uuid := auth.uid();
begin
  if not public.is_staff() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_status not in ('open', 'reviewing', 'resolved', 'dismissed') then
    raise exception 'Invalid status' using errcode = '22023';
  end if;
  update public.conversation_reports
     set status = p_status,
         reviewed_by = case when p_status in ('open', 'reviewing') then null else v_uid end,
         reviewed_at = case when p_status in ('open', 'reviewing') then null else now() end
   where id = p_report_id;
  if not found then raise exception 'Report not found' using errcode = '22023'; end if;
  insert into public.activity_logs (actor, action, detail)
  values (v_uid::text, 'conversation_report_reviewed',
          'Report ' || p_report_id || ' set to ' || p_status);
  return true;
end;
$$;
revoke all on function public.review_conversation_report(uuid, text) from public, anon;
grant execute on function public.review_conversation_report(uuid, text) to authenticated;
