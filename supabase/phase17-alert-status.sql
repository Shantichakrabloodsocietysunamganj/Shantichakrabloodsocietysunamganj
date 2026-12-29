-- Schema migration 17-খ: admin-visible delivery health for the Telegram alerts.
-- Companion to phase17-request-alerts.sql. APPLIED to production on 2026-12-29
-- through the Supabase connector; keep this file as the source of truth.
--
-- Why: request_alerts is locked down (no RLS policy, no grants), so the admin
-- dashboard has no way to see whether the bot is actually delivering. These two
-- functions give an administrator the outbox health, and a one-tap test message
-- that exercises the very same vault secret and pg_net path as a real alert.
--
-- Nothing here returns personal data: only counts, timestamps and Telegram's own
-- HTTP status. The test message is fixed text.
begin;

-- ---------------------------------------------------------------------------
-- 1) Health of the alert pipeline
-- ---------------------------------------------------------------------------
create or replace function public.alert_delivery_status()
returns table (
  configured boolean,
  last_sent_at timestamptz,
  last_attempt_at timestamptz,
  waiting integer,
  failed integer,
  last_error text,
  sent_24h integer,
  last_http_status integer,
  last_http_at timestamptz,
  cron_last_run timestamptz,
  cron_ok boolean
)
language plpgsql stable security definer
set search_path = ''
as $function$
declare
  v_last_net bigint;
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  select max(a.net_id) into v_last_net from public.request_alerts a;

  return query
  select
    -- Both vault secrets present means the sender will not bail out early.
    (select count(*) = 2 from vault.decrypted_secrets s
      where s.name in ('telegram_bot_token', 'telegram_chat_id')),
    (select max(a.sent_at) from public.request_alerts a),
    (select max(a.last_attempt_at) from public.request_alerts a),
    -- Queued but never attempted, and still allowed a retry.
    (select count(*)::int from public.request_alerts a
      where a.sent_at is null and a.net_id is null and a.attempts < 5),
    (select count(*)::int from public.request_alerts a
      where a.sent_at is null and a.last_error is not null),
    (select a.last_error from public.request_alerts a
      where a.last_error is not null order by a.last_attempt_at desc nulls last limit 1),
    (select count(*)::int from public.request_alerts a
      where a.sent_at > now() - interval '24 hours'),
    (select h.status_code from net._http_response h where h.id = v_last_net),
    (select h.created from net._http_response h where h.id = v_last_net),
    (select max(d.start_time) from cron.job_run_details d
      join cron.job j on j.jobid = d.jobid
      where j.jobname = 'shantichakra-request-alerts'),
    (select bool_and(x.status = 'succeeded') from (
        select d.status from cron.job_run_details d
          join cron.job j on j.jobid = d.jobid
         where j.jobname = 'shantichakra-request-alerts'
         order by d.start_time desc limit 3
     ) x);
end;
$function$;

-- ---------------------------------------------------------------------------
-- 2) Send one test message through the real path
-- ---------------------------------------------------------------------------
-- Returns the pg_net request id, or null when the vault is not configured.
-- The text is fixed: no request data, no personal information.
create or replace function public.send_test_alert()
returns bigint language plpgsql security definer
set search_path = ''
as $function$
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return public.scbs_post_telegram(
    '🧪 পরীক্ষা বার্তা' || E'\n\n' ||
    'শান্তিচক্র ওয়েবসাইট থেকে পাঠানো হচ্ছে — নতুন রক্তের অনুরোধ এলে এই বটেই বার্তা আসবে।' || E'\n' ||
    'সময়: ' || to_char(now() at time zone 'Asia/Dhaka', 'DD-MM-YYYY HH24:MI')
  );
end;
$function$;

revoke all on function public.alert_delivery_status() from public, anon;
revoke all on function public.send_test_alert() from public, anon;
grant execute on function public.alert_delivery_status() to authenticated;
grant execute on function public.send_test_alert() to authenticated;

commit;
