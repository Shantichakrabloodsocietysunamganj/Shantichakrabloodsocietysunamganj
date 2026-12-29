-- First-party traffic counting — no cookies, no Google, no personal data.
-- APPLIED to production on 2026-12-29; keep this file as the source of truth.
--
-- Why not GA4: the site must answer two ordinary questions ("how many people
-- opened the site this week?" and "how many opened the request form but did not
-- submit?") without asking every visitor for consent to be tracked by a third
-- party. This table stores one row per (day, path) — a counter. There is no IP,
-- no user agent, no cookie, no session id, so nothing here can identify anyone.
--
-- Write path: POST /api/track → rpc('log_page_view') → +1 on today's row.
-- Read path:  rpc('traffic_summary') → admin dashboard card only.
begin;

create table if not exists public.page_views (
  day date not null,
  path text not null,
  hits bigint not null default 0,
  primary key (day, path)
);

alter table public.page_views enable row level security;
revoke all on public.page_views from public, anon, authenticated;

comment on table public.page_views is
  'Cookie-free page-view counters, one row per day and path. No identifiers.';

-- ---------------------------------------------------------------------------
-- 1) Count one view
-- ---------------------------------------------------------------------------
-- Deliberately tolerant: a malformed path is ignored rather than raising, so a
-- bug in the beacon can never surface an error to a visitor. Only real internal
-- paths are counted ('/…', no query string), which also keeps junk rows out.
create or replace function public.log_page_view(p_path text)
returns void language plpgsql security definer
set search_path = ''
as $function$
declare
  v_path text := left(coalesce(p_path, ''), 120);
begin
  if v_path = '' or v_path !~ '^/[A-Za-z0-9/_\[\]-]*$' then
    return;
  end if;
  -- query string বা ট্রেইলিং স্ল্যাশ আলাদা সারি বানাবে না
  v_path := rtrim(v_path, '/');
  if v_path = '' then v_path := '/'; end if;

  insert into public.page_views as pv (day, path, hits)
  values ((now() at time zone 'Asia/Dhaka')::date, v_path, 1)
  on conflict (day, path) do update set hits = pv.hits + 1;
end;
$function$;

grant execute on function public.log_page_view(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2) Read the summary (admins only)
-- ---------------------------------------------------------------------------
-- Returns today / last 7 days / the 7 days before that (for a trend), the top
-- paths of the week, and how often the request form was opened — the numerator
-- of the "opened the form → actually posted" funnel.
create or replace function public.traffic_summary()
returns table (
  today_hits bigint,
  week_hits bigint,
  prev_week_hits bigint,
  request_form_opens bigint,
  requests_created bigint,
  top_paths jsonb
)
language plpgsql stable security definer
set search_path = ''
as $function$
declare
  v_today date := (now() at time zone 'Asia/Dhaka')::date;
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  return query
  select
    coalesce((select sum(hits) from public.page_views where day = v_today), 0)::bigint,
    coalesce((select sum(hits) from public.page_views where day > v_today - 7), 0)::bigint,
    coalesce((select sum(hits) from public.page_views
               where day <= v_today - 7 and day > v_today - 14), 0)::bigint,
    coalesce((select sum(hits) from public.page_views
               where path = '/request-blood' and day > v_today - 7), 0)::bigint,
    coalesce((select count(*) from public.blood_requests
               where created_at > now() - interval '7 days' and deleted_at is null), 0)::bigint,
    coalesce((
      select jsonb_agg(jsonb_build_object('path', t.path, 'hits', t.hits) order by t.hits desc)
      from (
        select path, sum(hits)::bigint as hits
        from public.page_views
        where day > v_today - 7
        group by path
        order by hits desc
        limit 8
      ) t
    ), '[]'::jsonb);
end;
$function$;

revoke all on function public.traffic_summary() from public, anon;
grant execute on function public.traffic_summary() to authenticated;

commit;
