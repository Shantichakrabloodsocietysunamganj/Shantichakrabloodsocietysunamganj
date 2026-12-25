-- Schema migration 17: tell the team about new blood requests, and let one
-- person take responsibility for each.
-- NOT AUTOMATICALLY APPLIED. See MIGRATIONS.md for setup, order and rollback.
--
-- Telegram receives only the blood group, upazila, needed date and links. It
-- never receives a name, phone number, hospital, illness or free-text note.
--
-- The bot token and chat id live in Supabase Vault, never in this file or in
-- the website's environment:
--   telegram_bot_token, telegram_chat_id
-- Until both exist, requests are saved normally and nothing is sent.
begin;

create extension if not exists pg_net with schema extensions;

-- ---------------------------------------------------------------
-- 1) Outbox: one row per request, so a failed message is retried.
-- ---------------------------------------------------------------
create table if not exists public.request_alerts (
  request_id uuid primary key references public.blood_requests(id) on delete cascade,
  created_at timestamptz not null default now(),
  attempts integer not null default 0,
  last_attempt_at timestamptz,
  net_id bigint,
  sent_at timestamptz,
  last_error text
);
alter table public.request_alerts enable row level security;
revoke all on public.request_alerts from public, anon, authenticated;

create table if not exists public.request_claims (
  request_id uuid primary key references public.blood_requests(id) on delete cascade,
  claimed_by uuid not null references public.profiles(id) on delete cascade,
  claimed_at timestamptz not null default now()
);
alter table public.request_claims enable row level security;
revoke all on public.request_claims from public, anon, authenticated;

-- Which optional details the group message may show. Everything is off by
-- default. Only an administrator can change it (see set_alert_settings).
create table if not exists public.alert_settings (
  id boolean primary key default true check (id),
  show_units boolean not null default false,
  show_hospital boolean not null default false,
  show_contact_name boolean not null default false,
  show_contact_phone boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);
insert into public.alert_settings (id) values (true) on conflict do nothing;
alter table public.alert_settings enable row level security;
revoke all on public.alert_settings from public, anon, authenticated;

-- ---------------------------------------------------------------
-- 2) Sending
-- ---------------------------------------------------------------
-- Returns the pg_net request id, or null when Telegram is not configured.
create or replace function public.scbs_post_telegram(p_text text)
returns bigint language plpgsql security definer
set search_path = ''
as $function$
declare v_token text; v_chat text;
begin
  select decrypted_secret into v_token from vault.decrypted_secrets where name = 'telegram_bot_token';
  select decrypted_secret into v_chat from vault.decrypted_secrets where name = 'telegram_chat_id';
  if coalesce(btrim(v_token), '') = '' or coalesce(btrim(v_chat), '') = '' then
    return null;
  end if;
  return net.http_post(
    url := 'https://api.telegram.org/bot' || btrim(v_token) || '/sendMessage',
    body := jsonb_build_object(
      'chat_id', btrim(v_chat),
      'text', p_text,
      'link_preview_options', jsonb_build_object('is_disabled', true)
    ),
    headers := '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds := 10000
  );
end;
$function$;

create or replace function public.scbs_send_request_alert(p_request_id uuid)
returns void language plpgsql security definer
set search_path = ''
as $function$
declare
  r record;
  s record;
  v_net_id bigint;
  v_today date := (now() at time zone 'Asia/Dhaka')::date;
  v_site constant text := 'https://shantichakrabloodsociety.rahatahmed.site';
  v_extra text := '';
begin
  select b.id, b.blood_group, b.upazila, b.needed_date, b.units_needed, b.hospital,
         b.contact_name, b.contact_phone into r
    from public.blood_requests b
   where b.id = p_request_id and b.deleted_at is null and b.status in ('pending', 'approved');
  if not found then return; end if;
  select * into s from public.alert_settings where id;

  -- Optional lines, only when an administrator switched them on. Free text
  -- from the public form is cleaned the same way as the upazila below.
  if s.show_units then
    v_extra := v_extra || 'ইউনিট: ' || r.units_needed || E'\n';
  end if;
  if s.show_hospital then
    v_extra := v_extra || 'হাসপাতাল: ' || left(regexp_replace(r.hospital, '[[:cntrl:]/:.@<>#]+', ' ', 'g'), 80) || E'\n';
  end if;
  if s.show_contact_name then
    v_extra := v_extra || 'যোগাযোগ: ' || left(regexp_replace(r.contact_name, '[[:cntrl:]/:.@<>#]+', ' ', 'g'), 60) || E'\n';
  end if;
  if s.show_contact_phone then
    v_extra := v_extra || 'ফোন: ' || left(regexp_replace(r.contact_phone, '[^0-9+ -]+', '', 'g'), 20) || E'\n';
  end if;

  -- The public form is open to everyone: a flood must not flood the group.
  -- Skipped alerts stay in the outbox and go out with a later retry.
  if (select count(*) from public.request_alerts
       where last_attempt_at > now() - interval '10 minutes') >= 10 then
    update public.request_alerts set last_error = 'rate limited' where request_id = p_request_id;
    return;
  end if;

  v_net_id := public.scbs_post_telegram(
    '🩸 নতুন রক্তের অনুরোধ' || E'\n\n' ||
    'গ্রুপ: ' || r.blood_group || E'\n' ||
    -- Visitor-supplied text: drop what could form a link, mention or new line.
    'উপজেলা: ' || left(regexp_replace(r.upazila, '[[:cntrl:]/:.@<>#]+', ' ', 'g'), 60) || E'\n' ||
    v_extra ||
    'তারিখ: ' || to_char(r.needed_date, 'DD-MM-YYYY') ||
      case r.needed_date when v_today then ' (আজ)' when v_today + 1 then ' (আগামীকাল)' else '' end
      || E'\n\n' ||
    'বিস্তারিত: ' || v_site || '/requests/' || r.id || E'\n' ||
    '"আমি দেখছি" জানাতে: ' || v_site || '/dashboard'
  );
  if v_net_id is null then
    update public.request_alerts set last_error = 'not configured' where request_id = p_request_id;
    return;
  end if;
  update public.request_alerts
     set net_id = v_net_id, attempts = attempts + 1, last_attempt_at = now(), last_error = null
   where request_id = p_request_id;
end;
$function$;

-- Saving the request always wins: an alert problem must never lose a request.
create or replace function public.scbs_queue_request_alert()
returns trigger language plpgsql security definer
set search_path = ''
as $function$
begin
  begin
    insert into public.request_alerts (request_id) values (new.id) on conflict do nothing;
  exception when others then
    raise warning 'request alert not queued: %', sqlstate;
    return null;
  end;
  begin
    perform public.scbs_send_request_alert(new.id);
  exception when others then
    raise warning 'request alert not sent: %', sqlstate;
  end;
  return null;
end;
$function$;

drop trigger if exists scbs_queue_request_alert on public.blood_requests;
create trigger scbs_queue_request_alert
  after insert on public.blood_requests
  for each row when (new.status in ('pending', 'approved'))
  execute function public.scbs_queue_request_alert();

-- Every five minutes: record what Telegram answered, retry what failed.
-- Alerts older than six hours are dropped, so connecting the bot later does
-- not release a backlog.
create or replace function public.dispatch_request_alerts()
returns void language plpgsql security definer
set search_path = ''
as $function$
declare v_id uuid;
begin
  update public.request_alerts a
     set sent_at = case when h.status_code = 200 then now() end,
         last_error = case when h.status_code = 200 then null
                           else left(coalesce(h.status_code::text || ' ' || h.content, h.error_msg, 'no response'), 200) end,
         net_id = case when h.status_code = 200 then a.net_id end
    from net._http_response h
   where h.id = a.net_id and a.sent_at is null;

  update public.request_alerts
     set net_id = null, last_error = 'no response'
   where sent_at is null and net_id is not null and last_attempt_at < now() - interval '10 minutes';

  for v_id in
    select request_id from public.request_alerts
     where sent_at is null and net_id is null and attempts < 5
       and created_at > now() - interval '6 hours'
     order by created_at
     limit 10
  loop
    begin
      perform public.scbs_send_request_alert(v_id);
    exception when others then
      update public.request_alerts set last_error = 'send failed ' || sqlstate where request_id = v_id;
    end;
  end loop;
end;
$function$;

-- ---------------------------------------------------------------
-- 3) "আমি দেখছি": the team's list and who is handling each request
-- ---------------------------------------------------------------
-- No patient name, phone or medical detail: the request page already handles
-- contact through its rate-limited endpoint.
create or replace function public.list_active_requests_for_staff()
returns table (
  id uuid, blood_group text, units_needed integer, blood_component text,
  hospital text, district text, upazila text, needed_date date,
  created_at timestamptz, claimed_by_name text, claimed_by_me boolean
)
language plpgsql stable security definer
set search_path = ''
as $function$
begin
  if not coalesce(public.is_staff(), false) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return query
    select b.id, b.blood_group::text, b.units_needed::integer, b.blood_component::text,
           b.hospital::text, b.district::text, b.upazila::text, b.needed_date, b.created_at,
           case when c.request_id is not null then coalesce(nullif(btrim(p.full_name), ''), '—') end,
           coalesce(c.claimed_by = auth.uid(), false)
      from public.blood_requests b
      left join public.request_claims c on c.request_id = b.id
      left join public.profiles p on p.id = c.claimed_by
     where b.deleted_at is null and b.status in ('pending', 'approved')
       and b.needed_date >= (now() at time zone 'Asia/Dhaka')::date - 3
     order by b.needed_date, b.created_at
     limit 50;
end;
$function$;

create or replace function public.claim_blood_request(p_request_id uuid)
returns void language plpgsql security definer
set search_path = ''
as $function$
declare v_owner uuid;
begin
  if not coalesce(public.is_staff(), false) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.blood_requests
                  where id = p_request_id and deleted_at is null and status in ('pending', 'approved')) then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;
  -- The primary key decides when two people press the button together.
  insert into public.request_claims (request_id, claimed_by)
  values (p_request_id, auth.uid()) on conflict (request_id) do nothing;
  select claimed_by into v_owner from public.request_claims where request_id = p_request_id;
  if v_owner is distinct from auth.uid() then
    raise exception 'Already claimed' using errcode = '23505';
  end if;
end;
$function$;

-- The person who took it, or an administrator, can hand it back.
create or replace function public.release_blood_request(p_request_id uuid)
returns void language plpgsql security definer
set search_path = ''
as $function$
begin
  if not coalesce(public.is_staff(), false) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  delete from public.request_claims
   where request_id = p_request_id
     and (claimed_by = auth.uid() or coalesce(public.is_admin(), false));
  if not found then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
end;
$function$;

-- Administrators only: which optional details the group message shows.
create or replace function public.get_alert_settings()
returns table (show_units boolean, show_hospital boolean, show_contact_name boolean, show_contact_phone boolean)
language plpgsql stable security definer
set search_path = ''
as $function$
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return query select s.show_units, s.show_hospital, s.show_contact_name, s.show_contact_phone
                 from public.alert_settings s where s.id;
end;
$function$;

create or replace function public.set_alert_settings(
  p_units boolean, p_hospital boolean, p_contact_name boolean, p_contact_phone boolean
)
returns void language plpgsql security definer
set search_path = ''
as $function$
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  update public.alert_settings
     set show_units = coalesce(p_units, false),
         show_hospital = coalesce(p_hospital, false),
         show_contact_name = coalesce(p_contact_name, false),
         show_contact_phone = coalesce(p_contact_phone, false),
         updated_at = now(),
         updated_by = auth.uid()
   where id;
end;
$function$;

revoke all on function public.get_alert_settings() from public, anon;
revoke all on function public.set_alert_settings(boolean, boolean, boolean, boolean) from public, anon;
grant execute on function public.get_alert_settings() to authenticated;
grant execute on function public.set_alert_settings(boolean, boolean, boolean, boolean) to authenticated;

revoke all on function public.scbs_post_telegram(text) from public, anon, authenticated;
revoke all on function public.scbs_send_request_alert(uuid) from public, anon, authenticated;
revoke all on function public.scbs_queue_request_alert() from public, anon, authenticated;
revoke all on function public.dispatch_request_alerts() from public, anon, authenticated;
revoke all on function public.list_active_requests_for_staff() from public, anon;
revoke all on function public.claim_blood_request(uuid) from public, anon;
revoke all on function public.release_blood_request(uuid) from public, anon;
grant execute on function public.list_active_requests_for_staff() to authenticated;
grant execute on function public.claim_blood_request(uuid) to authenticated;
grant execute on function public.release_blood_request(uuid) to authenticated;

commit;

-- cron.schedule() replaces a job of the same name, so this file can be rerun.
create extension if not exists pg_cron;
do $schedule$
begin
  perform cron.schedule('shantichakra-request-alerts', '*/5 * * * *', 'select public.dispatch_request_alerts();');
end;
$schedule$;
