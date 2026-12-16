-- =====================================================================
-- phase12 — সদস্যের বাৎসরিক চাঁদা সারাংশ (G8)
-- =====================================================================
-- Additive ONLY: একটি read-only RPC। কোনো টেবিল, কলাম, RLS policy
-- বা বিদ্যমান ডেটা বদলায় না।
--
-- কে পায়: যেকোনো লগইন-করা ব্যবহারকারী, শুধু নিজের বছরের হিসাব।
-- anon পায় না। অন্য সদস্যের চাঁদা দেখার কোনো পথ এখানে নেই।
--
-- প্রয়োগের আগে: BEGIN ... ROLLBACK ড্রাই-রান, তারপর backup,
-- তারপর প্রয়োগ, তারপর "অন্য সদস্য" অ্যাকাউন্টে নেগেটিভ টেস্ট।
-- =====================================================================

create or replace function public.get_my_dues_year(p_year int)
returns table (
  month   int,
  amount  numeric,
  paid    boolean,
  paid_on date
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    m.month,
    d.amount,
    (d.id is not null) as paid,
    d.paid_on
  from generate_series(1, 12) as m(month)
  left join public.dues_payments d
    on d.member_id = auth.uid()
   and d.year = p_year
   and d.month = m.month
   and d.deleted_at is null
  where auth.uid() is not null
  order by m.month;
$$;

revoke all on function public.get_my_dues_year(int) from public, anon;
grant execute on function public.get_my_dues_year(int) to authenticated;

-- ---------------------------------------------------------------------
-- নেগেটিভ/পজিটিভ টেস্ট (ম্যানুয়াল, প্রয়োগের পরে)
--   1. anon হিসেবে: select * from get_my_dues_year(2026)  → permission denied
--   2. সদস্য A হিসেবে: শুধু A-এর জুন ✔ দেখাবে; B-এর কোনো সারি নয়
-- ---------------------------------------------------------------------
