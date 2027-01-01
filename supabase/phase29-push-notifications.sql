-- ============================================================
-- Phase 29 — Web Push notifications (self-hosted VAPID)
-- ------------------------------------------------------------
-- Every new row in notifications triggers a pg_net POST to the app's
-- /api/push/dispatch route, which sends Web Push to the user's
-- subscribed devices (VAPID, via the `web-push` library on Vercel).
-- VAPID keys + webhook secret live in environment variables — this file
-- never contains a real secret (push_config.webhook_secret is generated
-- inside the database below).
--
-- Enablement procedure:
--   1. Apply this file, set the Vercel env vars
--      (NEXT_PUBLIC_VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY /
--       VAPID_SUBJECT / PUSH_WEBHOOK_SECRET), deploy.
--   2. Confirm push_config.webhook_secret = PUSH_WEBHOOK_SECRET.
--   3. update public.push_config set enabled = true where id = 1;
-- While enabled=false the trigger is a no-op (safe default).
-- ============================================================

-- ---------------------------------------------------------------
-- 1) pg_net (DB -> HTTPS dispatch)
-- ---------------------------------------------------------------
create extension if not exists pg_net;

-- ---------------------------------------------------------------
-- 2) push_subscriptions — one row per browser/device subscription
-- ---------------------------------------------------------------
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx
  on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public, anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;

drop policy if exists "own push subscriptions read" on public.push_subscriptions;
create policy "own push subscriptions read" on public.push_subscriptions
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "own push subscriptions insert" on public.push_subscriptions;
create policy "own push subscriptions insert" on public.push_subscriptions
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "own push subscriptions update" on public.push_subscriptions;
create policy "own push subscriptions update" on public.push_subscriptions
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own push subscriptions delete" on public.push_subscriptions;
create policy "own push subscriptions delete" on public.push_subscriptions
  for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------
-- 3) push_config — single-row dispatch configuration (owner-only)
-- ---------------------------------------------------------------
create table if not exists public.push_config (
  id int primary key check (id = 1),
  enabled boolean not null default false,
  webhook_secret text not null,
  dispatch_url text not null default 'https://shantichakrabloodsociety.rahatahmed.site/api/push/dispatch',
  updated_at timestamptz not null default now()
);
alter table public.push_config enable row level security;
revoke all on public.push_config from public, anon, authenticated;

insert into public.push_config (id, enabled, webhook_secret)
values (1, false, replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
on conflict (id) do nothing;

-- ---------------------------------------------------------------
-- 4) User subscription RPCs
-- ---------------------------------------------------------------
create or replace function public.upsert_my_push_subscription(
  p_endpoint text, p_p256dh text, p_auth text, p_user_agent text default null
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'লগইন আবশ্যক' using errcode = '42501'; end if;
  if p_endpoint is null or p_endpoint not like 'https://%'
     or char_length(p_endpoint) > 1024
     or coalesce(p_p256dh, '') = '' or coalesce(p_auth, '') = '' then
    raise exception 'অবৈধ সদস্যতা তথ্য' using errcode = '22023';
  end if;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (v_uid, p_endpoint, p_p256dh, p_auth, nullif(left(coalesce(p_user_agent, ''), 300), ''))
  on conflict (endpoint) do update
    set user_id = excluded.user_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        user_agent = excluded.user_agent,
        last_seen_at = now();
  return true;
end;
$$;

create or replace function public.remove_my_push_subscription(p_endpoint text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'লগইন আবশ্যক' using errcode = '42501'; end if;
  delete from public.push_subscriptions
   where user_id = v_uid and endpoint = p_endpoint;
  return found;
end;
$$;

create or replace function public.get_my_push_subscription_endpoints()
returns text[]
language sql
security definer
stable
set search_path = public, pg_temp
as $$
  select coalesce(array_agg(endpoint), '{}'::text[])
    from public.push_subscriptions
   where user_id = auth.uid();
$$;

-- ---------------------------------------------------------------
-- 5) Dispatch-side RPCs (called by /api/push/dispatch, secret-guarded)
-- ---------------------------------------------------------------
create or replace function public.push_secret_ok(p_secret text)
returns boolean
language sql
security definer
stable
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.push_config
     where id = 1 and p_secret is not null and webhook_secret = p_secret
  );
$$;
revoke all on function public.push_secret_ok(text) from public;

create or replace function public.get_push_subscriptions_for_dispatch(
  p_secret text, p_user_id uuid
)
returns table (endpoint text, p256dh text, auth text)
language plpgsql
security definer
stable
set search_path = public, pg_temp
as $$
begin
  if not public.push_secret_ok(p_secret) then return; end if;
  return query
    select s.endpoint, s.p256dh, s.auth
      from public.push_subscriptions s
     where s.user_id = p_user_id;
end;
$$;

create or replace function public.log_push_delivery(
  p_secret text, p_notification_id uuid, p_user_id uuid,
  p_status text, p_reason text default null, p_endpoint text default null
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.push_secret_ok(p_secret) then return false; end if;
  if p_status not in ('sent', 'skipped', 'failed', 'not_configured') then
    p_status := 'failed';
  end if;
  insert into public.notification_deliveries (user_id, channel, status, reason, metadata)
  values (
    p_user_id, 'push', p_status, nullif(left(coalesce(p_reason, ''), 300), ''),
    jsonb_build_object(
      'notification_id', p_notification_id,
      'endpoint_hash', case when p_endpoint is null then null else left(md5(p_endpoint), 12) end
    )
  );
  return true;
end;
$$;

create or replace function public.delete_push_subscription_by_endpoint(
  p_secret text, p_endpoint text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.push_secret_ok(p_secret) then return false; end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
  return found;
end;
$$;

revoke all on function public.upsert_my_push_subscription(text, text, text, text) from public;
revoke all on function public.remove_my_push_subscription(text) from public;
revoke all on function public.get_my_push_subscription_endpoints() from public;
revoke all on function public.get_push_subscriptions_for_dispatch(text, uuid) from public;
revoke all on function public.log_push_delivery(text, uuid, uuid, text, text, text) from public;
revoke all on function public.delete_push_subscription_by_endpoint(text, text) from public;

grant execute on function public.upsert_my_push_subscription(text, text, text, text) to authenticated;
grant execute on function public.remove_my_push_subscription(text) to authenticated;
grant execute on function public.get_my_push_subscription_endpoints() to authenticated;
grant execute on function public.get_push_subscriptions_for_dispatch(text, uuid) to anon, authenticated;
grant execute on function public.log_push_delivery(text, uuid, uuid, text, text, text) to anon, authenticated;
grant execute on function public.delete_push_subscription_by_endpoint(text, text) to anon, authenticated;

-- ---------------------------------------------------------------
-- 6) Delivery stats: push_configured now reads push_config
-- ---------------------------------------------------------------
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
    'push_configured', coalesce((select enabled from public.push_config where id = 1), false),
    'email_configured', false,
    'sms_configured', false
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.get_notification_delivery_stats(integer) from public, anon;
grant execute on function public.get_notification_delivery_stats(integer) to authenticated;

-- ---------------------------------------------------------------
-- 7) Dispatch trigger: every new notification -> pg_net POST
--    (never blocks/fails the notification insert itself)
-- ---------------------------------------------------------------
create or replace function public.push_dispatch_on_notification()
returns trigger
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare v_cfg record;
begin
  begin
    select enabled, webhook_secret, dispatch_url
      into v_cfg
      from public.push_config
     where id = 1;
    if not found or not v_cfg.enabled or new.user_id is null then
      return new;
    end if;
    perform net.http_post(
      url := v_cfg.dispatch_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-push-secret', v_cfg.webhook_secret
      ),
      body := jsonb_build_object(
        'notification_id', new.id,
        'user_id', new.user_id,
        'title', new.title,
        'body', coalesce(new.body, ''),
        'link', new.link,
        'type', new.type
      ),
      timeout_milliseconds := 8000
    );
  exception when others then
    raise notice 'push dispatch skipped: %', sqlerrm;
  end;
  return new;
end;
$$;
revoke all on function public.push_dispatch_on_notification() from public, anon, authenticated;

drop trigger if exists trg_push_dispatch on public.notifications;
create trigger trg_push_dispatch
  after insert on public.notifications
  for each row execute function public.push_dispatch_on_notification();
