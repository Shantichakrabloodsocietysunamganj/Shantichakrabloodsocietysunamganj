-- =====================================================================
--  PHASE 6.8 — চাঁদার বিলিং-শুরু + রসিদ API
--  (লাইভে প্রয়োগ করা হয়েছে: phase6_8_dues_billing_start_and_receipts
--   এবং সংশোধিত সংস্করণ phase6_9_fix_get_dues_arrears)
--
--  কেন (লাইভে যাচাই করা বাগ):
--    `/dashboard/dues` বকেয়া গুনত জানুয়ারি থেকে, সদস্য কবে যোগ দিয়েছেন
--    তা না দেখে। লাইভে সব সদস্যের `joined_at` = 2026-12-05, চাঁদার
--    প্রথম হার-রেকর্ড 2026-12-01 — তবু প্রত্যেকের নামে ১১ মাসের (৳৫৫০)
--    ভুয়া বকেয়া দেখানো হচ্ছিল, আর "রিমাইন্ডার কপি" করলে সেই ভুল অঙ্কই
--    SMS-এ যেত। অর্থের হিসাবে এটি বিশ্বাসভঙ্গের কারণ।
--
--  সমাধান:
--    bstart = max(যোগদানের মাস, প্রথম নথিভুক্ত হারের মাস)
--    bstart-এর আগের কোনো মাস আর বকেয়া নয়, এবং ওই মাসগুলোর দেওয়া টাকা
--    আলাদা করে দেখানো হয় (`out_of_window_paid`) — যাতে ক্যাশিয়ার
--    সমন্বয় করতে পারেন।
--
--  নতুন RPC:
--    • dues_billing_start(member)      — একজন সদস্যের বিলিং-শুরু
--    • get_dues_arrears(year, through) — বকেয়া (নিজের / সবার)
--    • get_dues_receipts(year)         — রসিদের তালিকা
--    • get_dues_receipt(id)            — একটি রসিদ (প্রিন্টের জন্য)
--
--  নীতি: সদস্য শুধু নিজের সারি; `dues.manage`/`finance.read` থাকলে সবার।
--  পুনরায় চালানো নিরাপদ (idempotent)।
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- ১) বিলিং-শুরু: যোগদানের মাস ও প্রথম নথিভুক্ত হারের মধ্যে যেটি পরে
-- ---------------------------------------------------------------------
create or replace function public.dues_billing_start(p_member_id uuid)
returns date
language plpgsql
stable security definer
set search_path = 'public', 'extensions'
as $function$
declare
  v_join date;
  v_first_rate date;
begin
  select date_trunc('month', coalesce(p.joined_at, p.created_at::date))::date
    into v_join
    from public.profiles p
   where p.id = p_member_id;
  if v_join is null then
    return null;
  end if;
  select min(r.effective_from) into v_first_rate from public.dues_rate_history r;
  if v_first_rate is null then
    return v_join;
  end if;
  return greatest(v_join, v_first_rate);
end;
$function$;

revoke all on function public.dues_billing_start(uuid) from public, anon;
grant execute on function public.dues_billing_start(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- ২) বকেয়ার হিসাব — একটাই সত্যের źród্য (পর্দা, CSV, রিমাইন্ডার সব)
--
--    প্রথম সংস্করণে lateral সাবকোয়েরিতে ৩টি কলাম রেখে একটিমাত্র
--    কলাম-উপনাম দেওয়া হয়েছিল; plpgsql তৈরি হওয়ার সময় তা ধরে না,
--    তাই কল করলেই ভেঙে যেত। এখন সরল CTE-ধাপে লেখা।
-- ---------------------------------------------------------------------
create or replace function public.get_dues_arrears(
  p_year integer,
  p_through_month integer default null
)
returns table (
  member_id           uuid,
  full_name           text,
  member_no           text,
  member_role         text,
  billing_start       date,
  due_count           integer,
  due_amount          numeric,
  paid_count          integer,
  due_months          integer[],
  unknown_rate_months integer[],
  out_of_window_paid  integer
)
language plpgsql
stable security definer
set search_path = 'public', 'extensions'
as $function$
declare
  v_self_only boolean := not (
    public.has_permission('dues.manage', null)
    or public.has_permission('finance.read', null)
  );
  v_limit integer;
  v_year_now integer := extract(year from current_date)::integer;
  v_month_now integer := extract(month from current_date)::integer;
  v_fallback numeric := coalesce(
    (select s.monthly_dues_amount from public.site_settings s where s.id = 1), 0
  );
begin
  if auth.uid() is null then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_year is null or p_year < 2000 or p_year > 2100 then
    raise exception 'Invalid year' using errcode = '22023';
  end if;

  v_limit := coalesce(
    p_through_month,
    case
      when p_year < v_year_now then 12
      when p_year = v_year_now then v_month_now
      else 0
    end
  );
  v_limit := greatest(0, least(12, v_limit));

  return query
  with memb as (
    select p.id, p.full_name, p.member_no, p.role,
           public.dues_billing_start(p.id) as bstart
      from public.profiles p
     where p.role <> 'partner_org'
       and p.is_active
       and (not v_self_only or p.id = auth.uid())
  ), paid as (
    select d.member_id,
           array_agg(d.month order by d.month) as months,
           count(*)::integer as n
      from public.dues_payments d
     where d.deleted_at is null
       and d.year = p_year
     group by d.member_id
  ), owed as (
    -- bstart-এর আগের মাস কখনো বকেয়া নয়
    select m.id,
           g.mn,
           public.get_monthly_dues_rate(make_date(p_year, g.mn, 1)) as rate
      from memb m
      cross join generate_series(1, v_limit) as g(mn)
     where make_date(p_year, g.mn, 1) >= coalesce(m.bstart, make_date(p_year, 1, 1))
  ), due as (
    select o.id,
           count(*)::integer as n,
           coalesce(sum(coalesce(o.rate, v_fallback)), 0)::numeric as amt,
           array_agg(o.mn order by o.mn) as months,
           array_agg(o.mn order by o.mn) filter (where o.rate is null) as unknowns
      from owed o
      left join paid pd on pd.member_id = o.id
     where not (o.mn = any (coalesce(pd.months, '{}'::integer[])))
     group by o.id
  ), old as (
    select d2.member_id, count(*)::integer as n
      from public.dues_payments d2
      join memb m2 on m2.id = d2.member_id
     where d2.deleted_at is null
       and d2.year = p_year
       and m2.bstart is not null
       and make_date(p_year, d2.month, 1) < m2.bstart
     group by d2.member_id
  )
  select m.id,
         m.full_name,
         m.member_no,
         m.role,
         m.bstart,
         coalesce(due.n, 0),
         coalesce(due.amt, 0),
         coalesce(pd.n, 0),
         coalesce(due.months, '{}'::integer[]),
         coalesce(due.unknowns, '{}'::integer[]),
         coalesce(old.n, 0)
    from memb m
    left join paid pd on pd.member_id = m.id
    left join due on due.id = m.id
    left join old on old.member_id = m.id
   order by coalesce(due.n, 0) desc, m.full_name nulls last;
end;
$function$;

revoke all on function public.get_dues_arrears(integer, integer) from public, anon;
grant execute on function public.get_dues_arrears(integer, integer) to authenticated;

comment on function public.get_dues_arrears(integer, integer) is
  'বকেয়া তালিকা: বিলিং-শুরু = max(যোগদানের মাস, প্রথম হার-রেকর্ড)। আর্থিক পদাধিকারী পাবেন সব, সদস্য শুধু নিজের।';

-- ---------------------------------------------------------------------
-- ৩) রসিদ — সদস্য নিজের, আর্থিক পদাধিকারী সবার
-- ---------------------------------------------------------------------
create or replace function public.get_dues_receipts(p_year integer)
returns table (
  id           uuid,
  member_id    uuid,
  full_name    text,
  member_no    text,
  blood_group  text,
  dues_year    integer,
  dues_month   integer,
  amount       numeric,
  paid_on      date,
  method       text,
  voucher_no   text,
  receipt_code text,
  voided       boolean
)
language plpgsql
stable security definer
set search_path = 'public', 'extensions'
as $function$
declare
  v_self_only boolean := not (
    public.has_permission('dues.manage', null)
    or public.has_permission('finance.read', null)
  );
begin
  if auth.uid() is null then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_year is null or p_year < 2000 or p_year > 2100 then
    raise exception 'Invalid year' using errcode = '22023';
  end if;

  return query
  select d.id,
         d.member_id,
         p.full_name,
         p.member_no,
         p.blood_group,
         d.year,
         d.month,
         d.amount,
         d.paid_on,
         d.method,
         f.voucher_no,
         upper(substr(md5(d.id::text), 1, 10)),
         (d.deleted_at is not null)
    from public.dues_payments d
    join public.profiles p on p.id = d.member_id
    left join public.finance_transactions f on f.id = d.txn_id
   where d.year = p_year
     and (not v_self_only or d.member_id = auth.uid())
   order by d.month,
            case when d.deleted_at is null then 0 else 1 end,
            p.full_name nulls last;
end;
$function$;

revoke all on function public.get_dues_receipts(integer) from public, anon;
grant execute on function public.get_dues_receipts(integer) to authenticated;

create or replace function public.get_dues_receipt(p_id uuid)
returns table (
  id           uuid,
  member_id    uuid,
  full_name    text,
  member_no    text,
  blood_group  text,
  upazila      text,
  dues_year    integer,
  dues_month   integer,
  amount       numeric,
  paid_on      date,
  method       text,
  voucher_no   text,
  recorded_by  text,
  receipt_code text,
  voided       boolean
)
language plpgsql
stable security definer
set search_path = 'public', 'extensions'
as $function$
declare
  v_self_only boolean := not (
    public.has_permission('dues.manage', null)
    or public.has_permission('finance.read', null)
  );
begin
  if auth.uid() is null then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  return query
  select d.id,
         d.member_id,
         p.full_name,
         p.member_no,
         p.blood_group,
         p.upazila,
         d.year,
         d.month,
         d.amount,
         d.paid_on,
         d.method,
         f.voucher_no,
         r.full_name,
         upper(substr(md5(d.id::text), 1, 10)),
         (d.deleted_at is not null)
    from public.dues_payments d
    join public.profiles p on p.id = d.member_id
    left join public.finance_transactions f on f.id = d.txn_id
    left join public.profiles r on r.id = d.recorded_by
   where d.id = p_id
     and (not v_self_only or d.member_id = auth.uid());
end;
$function$;

revoke all on function public.get_dues_receipt(uuid) from public, anon;
grant execute on function public.get_dues_receipt(uuid) to authenticated;

commit;
