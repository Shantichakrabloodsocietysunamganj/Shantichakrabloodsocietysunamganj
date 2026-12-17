-- =====================================================================
-- phase14 — দ্বিতীয় অনুমোদন: ১০,০০০ টাকার উপরের এন্ট্রি ও বাতিল (G6)
-- =====================================================================
-- সিদ্ধান্ত (প্রতিষ্ঠাতা, ১৪ ডিসেম্বর ২০২৬ — PLAN-2026-12-14 §১১.১):
--   ১০,০০০ টাকা বা তার বেশি অঙ্কের কোনো আর্থিক এন্ট্রি বা বাতিল করতে
--   হলে প্রতিষ্ঠাতা/সভাপতির অনুমোদন লাগবে — এবং সেই অনুমোদনকারী
--   অনুরোধকারীর চেয়ে ভিন্ন একজন হতে হবে ("দ্বিতীয় অনুমোদন")।
--
-- কীভাবে কাজ করে:
--   ১. ক্যাশিয়ার/সা. সম্পাদক ≥১০,০০০ এন্ট্রি করতে গেলে
--      `record_finance_transaction` রোধ করবে; সে হয়
--      `/dashboard/approvals`-এ `finance_entry` অনুরোধ পাঠাবে।
--   ২. প্রতিষ্ঠাতা/সভাপতি `review_finance_approval()` দিয়ে
--      অনুমোদন দিলে ট্রানজ্যাকশন তৈরি/বাতিল হবে (অডিটসহ)।
--   ৩. সরাসরি ডাটাবেস থেকে (RPC ছাড়া) finance অনুরোধের status বদলানো
--      RLS দিয়ে বন্ধ — অনুমোদন মানেই বাস্তব কাজ সম্পন্ন, শুধু লেবেল নয়।
--
-- সীমা/নোট:
--   • প্রতিষ্ঠাতা নিজের এন্ট্রি নিজে অনুমোদন দিতে পারবেন না — সভাপতি
--     বা অন্য প্রতিষ্ঠাতা দরকার। এখন সভাপতি নেই, তাই প্রতিষ্ঠাতার নিজের
--     বড় এন্ট্রি অনুমোদন নেওয়া যাবে না — এটি ইচ্ছাকৃত (দ্বিতীয় ব্যক্তি নীতি)।
--   • চাঁদা (dues) এর স্বয়ংক্রিয় এন্ট্রি এর বাইরে — সেগুলো ছোট অঙ্কের
--     এবং `record_dues_payment`-এর আলাদা নিয়মে যায়।
--   • প্রতিটি পরিবর্তন আগে BEGIN … ROLLBACK ড্রাই-রানে, তারপর প্রয়োগ,
--     তারপর "অন্য অ্যাকাউন্ট হিসেবে" নেগেটিভ টেস্ট।
-- =====================================================================

-- ---------------------------------------------------------------------
-- ১. record_finance_transaction — নতুন স্বাক্ষর (p_created_by যোগ) + অঙ্ক-রোধ
-- ---------------------------------------------------------------------
-- আগের স্বাক্ষর (৯ আর্গুমেন্ট) নিচে DROP করা হয়; ৯ আর্গুমেন্টের পুরোনো
-- কলও নতুন ফাংশনেই মিলে যাবে (শেষ আর্গুমেন্টের ডিফল্ট থাকায়)।
create or replace function public.record_finance_transaction(
  p_txn_type text,
  p_amount numeric,
  p_category text,
  p_txn_date date default current_date,
  p_description text default null,
  p_method text default 'cash',
  p_public_visible boolean default false,
  p_public_category text default null,
  p_public_note text default null,
  p_created_by uuid default null
) returns uuid
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
  v_public_category text := nullif(trim(coalesce(p_public_category, '')), '');
  v_public_note text := nullif(trim(coalesce(p_public_note, '')), '');
  v_approval text := coalesce(current_setting('app.finance_approval', true), '');
begin
  if not public.has_permission('finance.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_txn_type not in ('income', 'expense')
     or p_amount is null or p_amount <= 0 or p_amount > 9999999999.99
     or p_category is null or length(trim(p_category)) not between 1 and 120
     or p_txn_date is null
     or p_method not in ('cash','bkash','nagad','bank','other') then
    raise exception 'Invalid finance transaction' using errcode = '22023';
  end if;
  if coalesce(p_public_visible, false) and (
    v_public_category is null or v_public_category not in (
      'চাঁদা','দান','সদস্য ফি','ইভেন্ট','অন্যান্য','ইভেন্ট খরচ',
      'ব্যানার/প্রচার','সেবা','অফিস/সামগ্রী','পরিবহন'
    ) or length(coalesce(v_public_note, '')) > 240
  ) then
    raise exception 'Public entries need an allow-listed category and a short safe note' using errcode = '22023';
  end if;

  -- G6: ১০,০০০+ অঙ্ক সরাসরি লেখা যাবে না; শুধু অনুমোদন-প্রক্রিয়া থেকে।
  if p_amount >= 10000 and v_approval = '' then
    raise exception 'Entries of 10000 taka or more need a second approval from a founder or the president'
      using errcode = '42501';
  end if;
  -- অনুমোদন-প্রক্রিয়া ছাড়া অন্যের নামে এন্ট্রি লেওয়া যাবে না।
  if p_created_by is not null and v_approval = '' then
    raise exception 'Recording on behalf of another member requires an approved finance request'
      using errcode = '42501';
  end if;
  if p_created_by is not null and not exists (
    select 1 from public.profiles where id = p_created_by and is_active
  ) then
    raise exception 'Invalid creator' using errcode = '22023';
  end if;

  insert into public.finance_transactions (
    txn_type, amount, category, txn_date, description, method, created_by,
    public_visible, public_category, public_note
  ) values (
    p_txn_type, p_amount, trim(p_category), p_txn_date,
    nullif(trim(coalesce(p_description, '')), ''), p_method,
    coalesce(p_created_by, auth.uid()),
    coalesce(p_public_visible, false),
    case when coalesce(p_public_visible, false) then v_public_category else null end,
    case when coalesce(p_public_visible, false) then v_public_note else null end
  ) returning id into v_id;

  insert into public.activity_logs (actor, action, detail)
  values (
    auth.uid()::text, 'finance_record',
    'transaction_id=' || v_id::text
      || case when v_approval <> '' then '; approval_id=' || v_approval else '' end
      || case when p_created_by is not null and p_created_by <> auth.uid()
              then '; on_behalf_of=' || p_created_by::text else '' end
  );
  return v_id;
end;
$$;

drop function public.record_finance_transaction(text, numeric, text, date, text, text, boolean, text, text);

revoke all on function public.record_finance_transaction(text, numeric, text, date, text, text, boolean, text, text, uuid) from public, anon;
grant execute on function public.record_finance_transaction(text, numeric, text, date, text, text, boolean, text, text, uuid) to authenticated;

-- ---------------------------------------------------------------------
-- ২. _create_finance_reversal — বাতিলেও একই অঙ্ক-রোধ
-- ---------------------------------------------------------------------
-- (void_finance_transaction এর মাধ্যমে ক্লায়েন্ট ডাকে; দুই পথই এই
--  ফাংশন দিয়ে যায়, তাই এখানে রোধ মানেই পুরো বাতিল-পথে রোধ।)
create or replace function public._create_finance_reversal(
  p_transaction_id uuid,
  p_reason text
) returns uuid
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_source public.finance_transactions%rowtype;
  v_reversal_id uuid;
begin
  if not public.has_permission('finance.manage', null) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_reason, ''))) not between 8 and 500 then
    raise exception 'A correction reason of 8–500 characters is required' using errcode = '22023';
  end if;

  select * into v_source
  from public.finance_transactions
  where id = p_transaction_id and deleted_at is null
  for update;
  if not found then
    raise exception 'Transaction not found' using errcode = 'P0002';
  end if;
  if v_source.reversal_of is not null then
    raise exception 'A reversal entry cannot itself be voided' using errcode = '22023';
  end if;
  if v_source.voided_at is not null then
    select id into v_reversal_id from public.finance_transactions where reversal_of = v_source.id;
    if v_reversal_id is not null then return v_reversal_id; end if;
    raise exception 'Voided transaction has no reversal entry' using errcode = '23514';
  end if;

  -- G6: ১০,০০০+ অঙ্কের বাতিলও দ্বিতীয় অনুমোদন ছাড়া নয়।
  -- (উপরের ইতিমধ্যে-বাতিল শাখা আগেই ফিরে গেছে — তাই idempotent
  --  পুনরায় কল অনুমোদন ছাড়াই চলবে।)
  if v_source.amount >= 10000
     and coalesce(current_setting('app.finance_approval', true), '') = '' then
    raise exception 'Voiding 10000 taka or more needs a second approval from a founder or the president'
      using errcode = '42501';
  end if;

  if exists (
    select 1 from public.dues_payments
    where txn_id = p_transaction_id and deleted_at is null
  ) then
    raise exception 'Void linked dues from the dues screen' using errcode = '22023';
  end if;

  update public.finance_transactions
  set voided_at = now(), voided_by = auth.uid(), void_reason = trim(p_reason)
  where id = p_transaction_id;

  insert into public.finance_transactions (
    txn_type, amount, category, txn_date, description, method, created_by,
    public_visible, public_category, public_note, reversal_of
  ) values (
    case when v_source.txn_type = 'income' then 'expense' else 'income' end,
    v_source.amount, v_source.category, current_date,
    'বাতিলের বিপরীত এন্ট্রি · ' || coalesce(v_source.voucher_no, v_source.id::text),
    v_source.method, auth.uid(), v_source.public_visible,
    v_source.public_category,
    case when v_source.public_visible then 'বাতিলের বিপরীত এন্ট্রি' else null end,
    v_source.id
  ) returning id into v_reversal_id;

  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'finance_void',
          'transaction_id=' || p_transaction_id::text || '; reversal_id=' || v_reversal_id::text);
  return v_reversal_id;
end;
$$;

-- ---------------------------------------------------------------------
-- ৩. review_finance_approval — প্রতিষ্ঠাতা/সভাপতির দ্বিতীয় অনুমোদন
-- ---------------------------------------------------------------------
create or replace function public.review_finance_approval(
  p_approval_id uuid,
  p_approve boolean,
  p_note text default null
) returns boolean
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_row public.approval_requests%rowtype;
  v_actor_role text;
  v_requester_can boolean;
  v_txn_id uuid;
begin
  -- কে অনুমোদন দিতে পারবে: শুধু প্রতিষ্ঠাতা/সভাপতি (মডারেটর/ক্যাশিয়ার নয়)।
  select role into v_actor_role
  from public.profiles where id = auth.uid() and is_active;
  if v_actor_role not in ('admin', 'founder', 'president') then
    raise exception 'Only a founder or the president may approve finance requests'
      using errcode = '42501';
  end if;

  select * into v_row
  from public.approval_requests where id = p_approval_id for update;
  if not found then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;
  if v_row.request_type not in ('finance_entry', 'finance_void') then
    raise exception 'Not a finance approval request' using errcode = '22023';
  end if;
  if v_row.status <> 'pending' then
    raise exception 'This request has already been reviewed' using errcode = '22023';
  end if;
  -- দ্বিতীয় অনুমোদন: নিজের অনুরোধ নিজে অনুমোদন দেওয়া যাবে না।
  if v_row.requested_by = auth.uid() then
    raise exception 'A second person must approve — you cannot review your own request'
      using errcode = '42501';
  end if;
  -- অনুরোধকারী এখনও finance.manage আছে কিনা (রোল বদলে গেলে অনুরোধ মরা)।
  select exists (
    select 1
    from public.role_permissions rp
    join public.profiles p on p.role = rp.role
    where p.id = v_row.requested_by
      and p.is_active
      and rp.permission_key = 'finance.manage'
  ) into v_requester_can;
  if not v_requester_can then
    raise exception 'The requester no longer holds finance.manage'
      using errcode = '42501';
  end if;

  if not coalesce(p_approve, false) then
    update public.approval_requests
    set status = 'rejected',
        reviewed_by = auth.uid(),
        review_note = nullif(trim(coalesce(p_note, '')), ''),
        reviewed_at = now()
    where id = p_approval_id;
    insert into public.activity_logs (actor, action, detail)
    values (auth.uid()::text, 'finance_approval',
            'approval_id=' || p_approval_id::text || '; decision=rejected');
    return false;
  end if;

  -- অনুমোদন দিলে: ট্রানজ্যাকশন-স্থানীয় টোকেন দিয়ে অঙ্ক-রোধ খোলা হয়।
  perform set_config('app.finance_approval', p_approval_id::text, true);

  if v_row.request_type = 'finance_entry' then
    v_txn_id := public.record_finance_transaction(
      (v_row.payload->>'txn_type')::text,
      (v_row.payload->>'amount')::numeric,
      (v_row.payload->>'category')::text,
      (v_row.payload->>'txn_date')::date,
      v_row.payload->>'description',
      coalesce(v_row.payload->>'method', 'cash'),
      coalesce((v_row.payload->>'public_visible')::boolean, false),
      v_row.payload->>'public_category',
      v_row.payload->>'public_note',
      v_row.requested_by            -- এন্ট্রিটি অনুরোধকারীর নামে লেখা হয়
    );
  else
    perform public.void_finance_transaction(
      (v_row.payload->>'transaction_id')::uuid,
      v_row.payload->>'reason'
    );
  end if;

  update public.approval_requests
  set status = 'approved',
      reviewed_by = auth.uid(),
      review_note = nullif(trim(coalesce(p_note, '')), ''),
      reviewed_at = now()
  where id = p_approval_id;

  insert into public.activity_logs (actor, action, detail)
  values (auth.uid()::text, 'finance_approval',
          'approval_id=' || p_approval_id::text
            || '; decision=approved; type=' || v_row.request_type
            || case when v_txn_id is not null then '; transaction_id=' || v_txn_id::text else '' end);
  return true;
end;
$$;

revoke all on function public.review_finance_approval(uuid, boolean, text) from public, anon;
grant execute on function public.review_finance_approval(uuid, boolean, text) to authenticated;

-- ---------------------------------------------------------------------
-- ৪. RLS — finance অনুরোধের সরাসরি status-পরিবর্তন বন্ধ
-- ---------------------------------------------------------------------
-- আগে is_admin() যে কোনো row বদলাতে পারত — ফলে "approved" লেবেল বসে
-- যেত, অথচ এন্ট্রি/বাতিল কোথাও হত না। এখন finance টাইপ শুধু
-- review_finance_approval() দিয়েই সিদ্ধান্ত নেবে (executable approval)।
drop policy if exists "Admin approval review" on public.approval_requests;
create policy "Admin approval review"
  on public.approval_requests
  for update
  using (public.is_admin() and request_type not in ('finance_entry', 'finance_void'))
  with check (public.is_admin() and request_type not in ('finance_entry', 'finance_void'));

-- অনুরোধ তৈরি: finance টাইপ তৈরি করতে হলে অনুরোধকারীকে নিজে
-- finance.manage থাকতে হবে (মডারেটর বা সাধারণ সদস্য টাইপ করে ফেলতে পারবে না)।
drop policy if exists "Staff approval request" on public.approval_requests;
create policy "Staff approval request"
  on public.approval_requests
  for insert with check (
    public.is_staff()
    and requested_by = auth.uid()
    and (
      request_type not in ('finance_entry', 'finance_void')
      -- has_permission() security definer — role_permissions-এ RLS আছে
      -- (কোনো policy নেই), তাই policy-এর ভেতরে সরাসরি EXISTS লিখলে কলার
      -- হিসেবে ০ সারি ফিরে সব অনুরোধই ব্লক হয়ে যেত।
      or public.has_permission('finance.manage', null)
    )
  );

-- মূল্যায়ন-হওয়া finance অনুরোধ মুছে ফেলা যাবে না (অডিট স্থায়ী)।
-- চাহিদা থাকলে pending অবস্থায় অনুরোধকারী/প্রতিষ্ঠাতা বাতিল করতে পারবেন।
drop policy if exists "Admin or own approval delete" on public.approval_requests;
create policy "Admin or own approval delete"
  on public.approval_requests
  for delete using (
    (public.is_admin() or requested_by = auth.uid())
    and not (request_type in ('finance_entry', 'finance_void') and status <> 'pending')
  );

-- ---------------------------------------------------------------------
-- নেগেটিভ/পজিটিভ টেস্ট (রোল-ভিত্তিক, সব এক ট্রানজ্যাকশনে — পরে ROLLBACK)
--   ১. ক্যাশিয়ার ১৫,০০০ সরাসরি এন্ট্রি → 42501 (রোধ)
--   ২. ক্যাশিয়ার ৫,০০০ সরাসরি এন্ট্রি → সফল (সীমার নিচে অক্ষত)
--   ৩. ক্যাশিয়ার finance_entry অনুরোধ (১৫,০০০) → তৈরি হয়
--   ৪. প্রতিষ্ঠাতা সরাসরি status='approved' বসানো → ০ সারি (RLS)
--   ৫. প্রতিষ্ঠাতা review_finance_approval(approve) → এন্ট্রি তৈরি,
--      created_by = ক্যাশিয়ার, approval approved
--   ৬. প্রতিষ্ঠাতা নিজের অনুরোধ নিজে অনুমোদন → 42501
--   ৭. সা. সম্পাদক অনুমোদন চেষ্টা → 42501
--   ৮. ক্যাশিয়ার ১৫,০০০ ট্রানজ্যাকশন সরাসরি বাতিল → 42501
--   ৯. ক্যাশিয়ার finance_void অনুরোধ → প্রতিষ্ঠাতা অনুমোদন → বাতিল হয়
--   ১০. মডারেটর finance_entry অনুরোধ তৈরি → RLS দিয়ে ০ সারি
--   ১১. প্রতিষ্ঠাতা finance_entry অনুরোধ তৈরি → সফল (policy-তে
--        has_permission — role_permissions RLS প্রভাবহীন)
-- =====================================================================
