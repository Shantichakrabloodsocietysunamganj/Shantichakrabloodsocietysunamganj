-- Phase 4 database-boundary regression suite.
-- Run only against a throwaway database with all migrations (including
-- phase4-public-ledger-permissions.sql) applied, as a database owner:
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/phase4-role-boundaries.sql
-- The whole suite is transactional and rolls back its fixtures at the end.

begin;

insert into auth.users (id, email, phone, phone_confirmed_at, raw_user_meta_data) values
  ('10000000-0000-4000-8000-000000000001', 'scbs-test-member-a@example.invalid', '+8801700000099', now(), '{"full_name":"Boundary Member A"}'::jsonb),
  ('10000000-0000-4000-8000-000000000002', 'scbs-test-member-b@example.invalid', '+8801700000002', now(), '{"full_name":"Boundary Member B"}'::jsonb),
  ('10000000-0000-4000-8000-000000000003', 'scbs-test-founder@example.invalid', null, null, '{"full_name":"Boundary Founder"}'::jsonb),
  ('10000000-0000-4000-8000-000000000004', 'scbs-test-president@example.invalid', null, null, '{"full_name":"Boundary President"}'::jsonb),
  ('10000000-0000-4000-8000-000000000005', 'scbs-test-gs@example.invalid', null, null, '{"full_name":"Boundary General Secretary"}'::jsonb),
  ('10000000-0000-4000-8000-000000000006', 'scbs-test-cashier@example.invalid', null, null, '{"full_name":"Boundary Cashier"}'::jsonb),
  ('10000000-0000-4000-8000-000000000007', 'scbs-test-moderator@example.invalid', null, null, '{"full_name":"Boundary Moderator"}'::jsonb),
  ('10000000-0000-4000-8000-000000000008', 'scbs-test-partner-a@example.invalid', null, null, '{"full_name":"Boundary Partner A"}'::jsonb),
  ('10000000-0000-4000-8000-000000000009', 'scbs-test-partner-b@example.invalid', null, null, '{"full_name":"Boundary Partner B"}'::jsonb),
  ('10000000-0000-4000-8000-000000000010', 'scbs-test-legacy-admin@example.invalid', null, null, '{"full_name":"Boundary Legacy Admin"}'::jsonb),
  ('10000000-0000-4000-8000-000000000011', 'scbs-test-member-c@example.invalid', null, null, '{"full_name":"Boundary Member C"}'::jsonb),
  ('10000000-0000-4000-8000-000000000012', 'scbs-test-partner-a-second@example.invalid', null, null, '{"full_name":"Boundary Partner A Second"}'::jsonb)
on conflict (id) do update set
  email = excluded.email,
  phone = excluded.phone,
  phone_confirmed_at = excluded.phone_confirmed_at,
  raw_user_meta_data = excluded.raw_user_meta_data;

insert into public.organizations (id, name, slug, type, status) values
  ('20000000-0000-4000-8000-000000000001', 'Boundary Partner A', 'scbs-boundary-partner-a', 'partner', 'active'),
  ('20000000-0000-4000-8000-000000000002', 'Boundary Partner B', 'scbs-boundary-partner-b', 'partner', 'active')
on conflict (id) do update set
  name = excluded.name,
  slug = excluded.slug,
  type = excluded.type,
  status = excluded.status;

insert into public.profiles (id, full_name, phone, role, org_id, is_active, is_verified) values
  ('10000000-0000-4000-8000-000000000001', 'Boundary Member A', '01700000001', 'member', null, true, false),
  ('10000000-0000-4000-8000-000000000002', 'Boundary Member B', '01700000002', 'member', null, true, false),
  ('10000000-0000-4000-8000-000000000003', 'Boundary Founder', null, 'founder', null, true, true),
  ('10000000-0000-4000-8000-000000000004', 'Boundary President', null, 'president', null, true, true),
  ('10000000-0000-4000-8000-000000000005', 'Boundary General Secretary', null, 'general_secretary', null, true, true),
  ('10000000-0000-4000-8000-000000000006', 'Boundary Cashier', null, 'cashier', null, true, true),
  ('10000000-0000-4000-8000-000000000007', 'Boundary Moderator', null, 'moderator', null, true, true),
  ('10000000-0000-4000-8000-000000000008', 'Boundary Partner A', null, 'partner_org', '20000000-0000-4000-8000-000000000001', true, true),
  ('10000000-0000-4000-8000-000000000009', 'Boundary Partner B', null, 'partner_org', '20000000-0000-4000-8000-000000000002', true, true),
  ('10000000-0000-4000-8000-000000000010', 'Boundary Legacy Admin', null, 'admin', null, true, true),
  ('10000000-0000-4000-8000-000000000011', 'Boundary Member C', null, 'member', null, true, false),
  ('10000000-0000-4000-8000-000000000012', 'Boundary Partner A Second', null, 'partner_org', '20000000-0000-4000-8000-000000000001', true, true)
on conflict (id) do update set
  full_name = excluded.full_name,
  phone = excluded.phone,
  role = excluded.role,
  org_id = excluded.org_id,
  is_active = excluded.is_active,
  is_verified = excluded.is_verified;

insert into public.donors (
  id, user_id, org_id, full_name, phone, blood_group, district, upazila,
  approved, is_verified, public_visible, is_available
) values
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', null,
   'Boundary Private Donor', '01700000001', 'O+', 'Sunamganj', 'Chhatak', true, false, false, true),
  ('30000000-0000-4000-8000-000000000002', null, '20000000-0000-4000-8000-000000000001',
   'Boundary Org A Donor', '01700000002', 'A+', 'Sunamganj', 'Derai', true, false, false, true),
  ('30000000-0000-4000-8000-000000000003', null, '20000000-0000-4000-8000-000000000002',
   'Boundary Org B Donor', '01700000003', 'B+', 'Sunamganj', 'Tahirpur', true, false, false, false)
on conflict (id) do update set
  user_id = excluded.user_id,
  org_id = excluded.org_id,
  full_name = excluded.full_name,
  phone = excluded.phone,
  approved = excluded.approved,
  is_verified = excluded.is_verified,
  public_visible = excluded.public_visible,
  is_available = excluded.is_available;

-- Non-empty starting ledger row: this verifies own-vs-other dues reads and
-- creates a real finance link for unlink/reversal assertions below.
insert into public.dues_payments (
  id, member_id, year, month, amount, paid_on, method, recorded_by
) values (
  '40000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  2024, 9, 50, date '2024-09-01', 'cash',
  '10000000-0000-4000-8000-000000000006'
);

-- Exercise the migration's non-empty backfill operation explicitly: simulate
-- one legacy active row that has no finance link, then run the same no-op
-- UPDATE that Phase 4 uses to invoke the BEFORE trigger.
--
-- The legacy row lives in a TEMP table carrying the real trigger, not in
-- public.dues_payments. Reason: getting an unlinked row into the real table
-- requires `alter table ... disable trigger`, which takes ACCESS EXCLUSIVE on
-- a live production table — and it would then have to be re-enabled before the
-- transaction ends. Session-level `session_replication_role` is no way out
-- either: `postgres` on Supabase is not a superuser. A temp table holding the
-- same BEFORE trigger exercises the identical code path (backfill on a no-op
-- UPDATE while txn_id is null) and touches nothing production-owned.
create temp table zz_legacy_dues_backfill (
  id uuid default gen_random_uuid(),
  member_id uuid not null,
  year integer not null,
  month integer not null,
  amount numeric not null,
  paid_on date default current_date,
  method text default 'cash',
  recorded_by uuid,
  txn_id uuid,
  deleted_at timestamptz
) on commit drop;
create trigger trg_zz_dues_sync
  before insert or update on zz_legacy_dues_backfill
  for each row execute function public.dues_sync_finance();
insert into zz_legacy_dues_backfill (
  id, member_id, year, month, amount, paid_on, method, recorded_by, txn_id
) values (
  '40000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000001',
  2023, 5, 35, date '2023-05-01', 'cash',
  '10000000-0000-4000-8000-000000000006', null
);
update zz_legacy_dues_backfill set amount = amount
where id = '40000000-0000-4000-8000-000000000002' and txn_id is null;
do $test$
declare v_txn_id uuid; v_count bigint;
begin
  select txn_id into v_txn_id from zz_legacy_dues_backfill
  where id = '40000000-0000-4000-8000-000000000002';
  if v_txn_id is null then raise exception 'legacy dues backfill left txn_id null'; end if;
  select count(*) into v_count from public.finance_transactions where id = v_txn_id;
  if v_count <> 1 then raise exception 'legacy dues backfill did not create exactly one linked finance row'; end if;
end;
$test$;

-- Anonymous: only safe projections and aggregate counts; registration remains
-- private/unapproved and cannot set a tenant or profile identity.
-- The expected aggregate values are measured here, as the owner, BEFORE the
-- role switch: `anon` only holds column-level SELECT on donors, so the same
-- count(*) inside the anonymous block fails with "permission denied for table
-- donors" and the test would blame the RPC instead of itself. The numbers live
-- in a temp table (SELECT granted to anon) so the anonymous block can compare
-- against them without ever reading the base table.
create temp table zz_public_aggregate_baseline (
  metric text primary key,
  n bigint not null
) on commit drop;
insert into zz_public_aggregate_baseline (metric, n) values
  ('approved', (select count(*) from public.donors
                where approved and deleted_at is null)),
  ('available', (select count(*) from public.donors
                 where approved and is_available and deleted_at is null
                   and org_id is null));
grant select on zz_public_aggregate_baseline to anon;

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
do $test$
declare
  v_total bigint;
  v_available bigint;
begin
  if has_column_privilege(current_user, 'public.donors', 'phone', 'select') then
    raise exception 'anon unexpectedly has donors.phone SELECT';
  end if;
  if has_column_privilege(current_user, 'public.profiles', 'phone', 'select') then
    raise exception 'anon unexpectedly has profiles.phone SELECT';
  end if;
  if has_column_privilege(current_user, 'public.dues_payments', 'member_id', 'select') then
    raise exception 'anon unexpectedly has dues SELECT';
  end if;
  if has_column_privilege(current_user, 'public.finance_transactions', 'description', 'select') then
    raise exception 'anon unexpectedly has raw finance SELECT';
  end if;
  if has_table_privilege(current_user, 'public.activity_logs', 'insert')
     or has_function_privilege(current_user, 'public.log_activity_event(text,text)', 'execute') then
    raise exception 'anon can write activity audit events';
  end if;

  begin
    perform phone from public.donors limit 1;
    raise exception 'anon read raw donor phone';
  exception when insufficient_privilege then null;
  end;
  begin
    perform phone from public.profiles limit 1;
    raise exception 'anon read profile phone';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.get_donor_contact(
      '30000000-0000-4000-8000-000000000001', 'call', repeat('a', 64)
    );
    raise exception 'anon executed authenticated donor-contact RPC';
  exception when insufficient_privilege then null;
  end;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'public_donors'
      and column_name not in ('id', 'full_name', 'blood_group', 'district', 'upazila')
  ) or (
    select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'public_donors'
  ) <> 5 then
    raise exception 'public_donors exceeds the consented name, blood-group, and location allow-list';
  end if;

  -- The two public aggregates must agree with the database, not with a
  -- hard-coded number. An earlier version asserted `v_available = 2`, which
  -- only held on an empty database: against the live project (15 approved,
  -- 11 available donors) the anonymous section failed before reaching
  -- anything it was actually meant to prove. Comparing against the equivalent
  -- SQL keeps the real invariant — approved-and-not-deleted versus
  -- available-and-not-deleted-and-organization-neutral — and survives data.
  select coalesce(sum(donor_count), 0) into v_total
  from public.get_blood_group_counts();
  select n into v_sql_total from zz_public_aggregate_baseline where metric = 'approved';
  if v_total <> v_sql_total then
    raise exception 'public aggregate must include every approved donor even when directory consent is off (% vs %)',
      v_total, v_sql_total;
  end if;
  if v_total < 3 then
    raise exception 'public aggregate lost the three fixture donors';
  end if;

  select coalesce(sum(donor_count), 0) into v_available
  from public.get_available_blood_group_counts();
  select n into v_sql_available from zz_public_aggregate_baseline where metric = 'available';
  if v_available <> v_sql_available then
    raise exception 'available donor counts should be aggregate-only and exclude unavailable donors (% vs %)',
      v_available, v_sql_available;
  end if;
  if has_function_privilege(current_user, 'public.get_donor_donation_count(uuid)', 'execute')
     or has_function_privilege(current_user, 'public.get_donor_leaderboard(integer)', 'execute') then
    raise exception 'anonymous client can call per-donor donation statistics';
  end if;

  perform * from public.get_public_finance_summary(extract(year from current_date)::integer);
  insert into public.donors (full_name, phone, blood_group, district, upazila, public_visible)
  values ('Boundary Anonymous Registration', '+8801700000010', 'AB+', 'Sunamganj', 'Chhatak', false);
end;
$test$;
reset role;

-- Member A: can access only their own donor phone and dues, can change consent
-- and phone only through verified RPCs, and cannot write roles or finance.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
do $test$
declare
  v_count bigint;
  v_phone text;
  v_self_reg_id uuid;
  v_reg_approved boolean;
  v_reg_verified boolean;
  v_reg_visible boolean;
  v_reg_consent_by uuid;
begin
  if public.has_permission('finance.read', null) then
    raise exception 'member unexpectedly has finance.read';
  end if;
  if has_column_privilege(current_user, 'public.donors', 'phone', 'select') then
    raise exception 'authenticated unexpectedly has raw donor phone SELECT';
  end if;
  if has_column_privilege(current_user, 'public.profiles', 'phone', 'select') then
    raise exception 'authenticated unexpectedly has raw profile phone SELECT';
  end if;
  begin
    perform phone from public.donors limit 1;
    raise exception 'member read raw donor phone';
  exception when insufficient_privilege then null;
  end;
  begin
    perform phone from public.profiles limit 1;
    raise exception 'member read raw profile phone';
  exception when insufficient_privilege then null;
  end;

  v_phone := public.get_donor_phone('30000000-0000-4000-8000-000000000001');
  if v_phone <> '01700000001' then
    raise exception 'member could not reveal their own phone through the audited RPC';
  end if;
  begin
    perform public.get_donor_phone('30000000-0000-4000-8000-000000000002');
    raise exception 'member revealed another donor phone';
  exception when sqlstate 'P0002' then null;
  end;
  begin
    perform public.update_donor_phone('30000000-0000-4000-8000-000000000001', '01700000009');
    raise exception 'member used staff donor-phone update RPC';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.update_my_profile_phone('01700000008');
    raise exception 'unverified phone was accepted';
  exception when insufficient_privilege then null;
  end;
  if not public.update_my_profile_phone('+8801700000099') then
    raise exception 'confirmed Supabase phone was not persisted';
  end if;
  v_phone := public.get_donor_phone('30000000-0000-4000-8000-000000000001');
  if v_phone <> '01700000099' then
    raise exception 'verified phone did not synchronize to donor record';
  end if;

  if not public.set_donor_public_consent('30000000-0000-4000-8000-000000000001', true) then
    raise exception 'donor could not opt in to public listing';
  end if;
  if not exists (select 1 from public.public_donors where id = '30000000-0000-4000-8000-000000000001') then
    raise exception 'approved, consented donor missing from safe public view';
  end if;

  insert into public.donors (
    user_id, full_name, phone, blood_group, district, upazila, public_visible
  ) values (
    auth.uid(), 'Boundary Authenticated Registration', '+8801700000011',
    'AB-', 'Sunamganj', 'Chhatak', true
  );
  select id, approved, is_verified, public_visible, public_consent_by
    into v_self_reg_id, v_reg_approved, v_reg_verified, v_reg_visible, v_reg_consent_by
  from public.donors
  where user_id = auth.uid() and full_name = 'Boundary Authenticated Registration';
  if not found or v_reg_approved or v_reg_verified or not v_reg_visible
     or v_reg_consent_by is distinct from auth.uid() then
    raise exception 'authenticated donor registration did not preserve self-consent and unapproved defaults';
  end if;
  if public.get_donor_phone(v_self_reg_id) <> '01700000011' then
    raise exception 'authenticated registration phone was not normalized';
  end if;
  if exists (select 1 from public.public_donors where id = v_self_reg_id) then
    raise exception 'unapproved new donor entered the public directory';
  end if;

  begin
    perform public.set_donor_public_consent('30000000-0000-4000-8000-000000000002', true);
    raise exception 'member opted another donor into public listing';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.profiles set role = 'founder'
    where id = '10000000-0000-4000-8000-000000000001';
    raise exception 'member changed their own role directly';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.donors set public_visible = false
    where id = '30000000-0000-4000-8000-000000000001';
    raise exception 'member bypassed consent RPC';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.activity_logs (actor, action, detail)
    values ('spoofed actor', 'forged log', 'member should not write directly');
    raise exception 'member forged an activity log directly';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.log_activity_event('member spoof', null);
    raise exception 'member wrote a staff activity log';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.get_monthly_dues_rate(current_date);
    raise exception 'client can execute internal rate lookup';
  exception when insufficient_privilege then null;
  end;

  select count(*) into v_count from public.dues_payments
  where member_id = '10000000-0000-4000-8000-000000000001';
  if v_count < 1 then raise exception 'member cannot read their own dues'; end if;
  select count(*) into v_count from public.dues_payments
  where member_id = '10000000-0000-4000-8000-000000000002';
  if v_count <> 0 then raise exception 'member read another member dues'; end if;
  select count(*) into v_count from public.finance_transactions;
  if v_count <> 0 then raise exception 'member read raw finance ledger'; end if;
  begin
    perform * from public.get_finance_summary(extract(year from current_date)::integer);
    raise exception 'member read private finance summary';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.finance_transactions (txn_type, amount, category, txn_date, method)
    values ('income', 1, 'unauthorized', current_date, 'cash');
    raise exception 'member inserted raw finance transaction';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.dues_payments (member_id, year, month, amount, paid_on, method)
    values ('10000000-0000-4000-8000-000000000001', 2000, 2, 25, date '2000-02-01', 'cash');
    raise exception 'member inserted dues directly';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_dues_payment(
      '10000000-0000-4000-8000-000000000001', 2000, 2, 25, date '2000-02-01', 'cash', null
    );
    raise exception 'member recorded dues through finance RPC';
  exception when insufficient_privilege then null;
  end;
end;
$test$;
reset role;

-- Member B: another member's profile and payment remain invisible.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
do $test$
declare v_count bigint;
begin
  select count(*) into v_count from public.profiles
  where id = '10000000-0000-4000-8000-000000000001';
  if v_count <> 0 then raise exception 'member read another profile'; end if;
  select count(*) into v_count from public.dues_payments
  where member_id = '10000000-0000-4000-8000-000000000001';
  if v_count <> 0 then raise exception 'member read another member dues'; end if;
end;
$test$;
reset role;

-- Moderator: donor management is granted, but contact and finance are not
-- granted by default; a moderator cannot grant themselves extra access.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000007', true);
do $test$
declare v_count bigint;
begin
  if not public.has_permission('donors.manage', null) then
    raise exception 'moderator is missing donor-management capability';
  end if;
  if public.has_permission('donor.contact.read', null) then
    raise exception 'moderator unexpectedly has default donor-contact capability';
  end if;
  if public.has_permission('finance.read', null) then
    raise exception 'moderator unexpectedly has finance access';
  end if;
  if has_column_privilege(current_user, 'public.profiles', 'phone', 'select') then
    raise exception 'moderator unexpectedly has raw profile phone SELECT';
  end if;
  begin
    perform phone from public.profiles limit 1;
    raise exception 'moderator read raw profile phone';
  exception when insufficient_privilege then null;
  end;
  if not public.log_activity_event('Boundary moderator audit', 'safe RPC write') then
    raise exception 'staff activity logger RPC failed for moderator';
  end if;
  if not exists (
    select 1 from public.activity_logs
    where action = 'Boundary moderator audit' and actor = auth.uid()::text
  ) then
    raise exception 'activity log actor was not bound to the authenticated user';
  end if;
  select count(*) into v_count from public.donors;
  if v_count < 3 then raise exception 'moderator cannot manage organization donors'; end if;
  begin
    perform public.get_donor_phone('30000000-0000-4000-8000-000000000001');
    raise exception 'moderator revealed a donor phone without a grant';
  exception when sqlstate 'P0002' then null;
  end;
  begin
    perform public.set_donor_contact_permission(
      '10000000-0000-4000-8000-000000000007', true
    );
    raise exception 'moderator granted themselves contact permission';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_finance_transaction(
      'income', 10, 'test', current_date, null, 'cash', false, null, null
    );
    raise exception 'moderator recorded finance transaction';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.set_member_role('10000000-0000-4000-8000-000000000002', 'moderator');
    raise exception 'moderator assigned a member role';
  exception when insufficient_privilege then null;
  end;
end;
$test$;
reset role;

-- General Secretary: finance/dues access, but no members or site-identity admin.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000005', true);
do $test$
begin
  if not public.has_permission('finance.read', null)
     or not public.has_permission('finance.manage', null)
     or not public.has_permission('dues.manage', null) then
    raise exception 'general secretary is missing finance/dues capabilities';
  end if;
  if public.has_permission('members.manage', null)
     or public.has_permission('site.identity.manage', null) then
    raise exception 'general secretary received reserved administrative capability';
  end if;
  perform * from public.get_finance_summary(extract(year from current_date)::integer);
  begin
    perform public.set_monthly_dues_amount(75, date_trunc('month', current_date)::date);
    raise exception 'general secretary changed protected dues rate';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.set_member_role('10000000-0000-4000-8000-000000000002', 'moderator');
    raise exception 'general secretary assigned a member role';
  exception when insufficient_privilege then null;
  end;
end;
$test$;
reset role;

-- President: finance, donors, member administration and site identity, but
-- cannot assign founder status or alter their own account role.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
do $test$
begin
  if not public.has_permission('members.manage', null)
     or not public.has_permission('site.identity.manage', null)
     or not public.has_permission('finance.manage', null) then
    raise exception 'president is missing assigned capabilities';
  end if;
  begin
    perform public.set_member_role('10000000-0000-4000-8000-000000000011', 'founder');
    raise exception 'president assigned founder status';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.set_member_role('10000000-0000-4000-8000-000000000004', 'member');
    raise exception 'president changed their own role';
  exception when insufficient_privilege then null;
  end;
end;
$test$;
reset role;

-- Founder: assign scoped partner role, grant moderator phone access, and update
-- the effective-dated dues rate through the authorized RPCs.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
do $test$
begin
  if not public.has_permission('donors.manage', null)
     or not public.has_permission('donor.contact.read', null)
     or not public.has_permission('finance.manage', null)
     or not public.has_permission('members.manage', null)
     or not public.has_permission('site.identity.manage', null) then
    raise exception 'founder is missing assigned capabilities';
  end if;
  if not public.set_donor_contact_permission('10000000-0000-4000-8000-000000000007', true) then
    raise exception 'founder could not grant moderator contact access';
  end if;
  if not public.set_member_role_scoped(
    '10000000-0000-4000-8000-000000000011', 'partner_org',
    '20000000-0000-4000-8000-000000000002'
  ) then
    raise exception 'founder could not assign scoped partner role';
  end if;
  if not public.set_monthly_dues_amount(
    50, date_trunc('month', current_date)::date
  ) then
    raise exception 'founder could not set effective-dated dues rate';
  end if;
end;
$test$;
reset role;

-- Moderator contact access now works only because the founder granted it.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000007', true);
do $test$
declare v_phone text;
begin
  if not public.has_permission('donor.contact.read', null) then
    raise exception 'moderator permission grant did not take effect';
  end if;
  v_phone := public.get_donor_phone('30000000-0000-4000-8000-000000000001');
  if v_phone <> '01700000099' then
    raise exception 'moderator contact grant did not authorize audited phone RPC';
  end if;
end;
$test$;
reset role;

-- Cashier: raw finance reads and atomic write RPCs are allowed; direct writes
-- remain denied. The same dues request is idempotent, void creates a reversal,
-- and reactivation creates one new linked finance row.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000006', true);
do $test$
declare
  v_private_txn uuid;
  v_public_txn uuid;
  v_dues_id uuid;
  v_retry_id uuid;
  v_old_txn uuid;
  v_new_txn uuid;
  v_count bigint;
  v_balance numeric;
  v_base_private numeric;
  v_base_public numeric;
begin
  if not public.has_permission('finance.read', null)
     or not public.has_permission('finance.manage', null)
     or not public.has_permission('dues.manage', null) then
    raise exception 'cashier is missing finance/dues capabilities';
  end if;

  -- Baselines, measured as the cashier before any mutation. The assertions
  -- below are about the DELTA this section causes; comparing against an
  -- absolute number (the previous `balance = 25` / `= 0`) only held on an
  -- empty database and would fail on the live project's real ledger.
  select balance into v_base_private from public.get_finance_summary(
    extract(year from current_date)::integer
  );
  select balance into v_base_public from public.get_public_finance_summary(
    extract(year from current_date)::integer
  );
  begin
    insert into public.finance_transactions (txn_type, amount, category, txn_date, method)
    values ('income', 1, 'direct-write', current_date, 'cash');
    raise exception 'cashier inserted finance directly';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.dues_payments (member_id, year, month, amount, paid_on, method)
    values ('10000000-0000-4000-8000-000000000002', 2000, 4, 25, date '2000-04-01', 'cash');
    raise exception 'cashier inserted dues directly';
  exception when insufficient_privilege then null;
  end;

  v_private_txn := public.record_finance_transaction(
    'income', 75, 'Boundary private income', current_date,
    'private voucher description', 'cash', false, null, null
  );
  v_public_txn := public.record_finance_transaction(
    'income', 25, 'Boundary public donation', current_date,
    'private raw description', 'cash', true, 'দান', 'পরীক্ষামূলক প্রকাশ্য নোট'
  );
  if exists (
    select 1 from public.get_public_finance_entries(
      extract(year from current_date)::integer, 100, 0
    ) where id = v_private_txn
  ) then
    raise exception 'private finance entry leaked through public-safe projection';
  end if;
  if not exists (
    select 1 from public.get_public_finance_entries(
      extract(year from current_date)::integer, 100, 0
    ) where id = v_public_txn and note = 'পরীক্ষামূলক প্রকাশ্য নোট'
  ) then
    raise exception 'public-safe finance entry is missing';
  end if;

  perform public.void_finance_transaction(v_private_txn, 'Boundary correction test');
  select count(*) into v_count from public.finance_transactions
  where reversal_of = v_private_txn and deleted_at is null;
  if v_count <> 1 then raise exception 'finance void did not create exactly one reversal'; end if;
  select balance into v_balance from public.get_finance_summary(
    extract(year from current_date)::integer
  );
  if v_balance <> v_base_private + 25 then
    raise exception 'finance reversal or summary calculation is inconsistent (balance % vs expected %)',
      v_balance, v_base_private + 25;
  end if;

  v_dues_id := public.record_dues_payment(
    '10000000-0000-4000-8000-000000000001', 2001, 2, 25,
    date '2001-02-01', 'cash', 'boundary dues payment'
  );
  v_retry_id := public.record_dues_payment(
    '10000000-0000-4000-8000-000000000001', 2001, 2, 25,
    date '2001-02-01', 'cash', 'boundary dues payment'
  );
  if v_retry_id <> v_dues_id then
    raise exception 'identical dues retry was not idempotent';
  end if;
  select txn_id into v_old_txn from public.dues_payments where id = v_dues_id;
  if v_old_txn is null then raise exception 'dues payment lacks linked finance row'; end if;

  perform public.void_dues_payment(v_dues_id, 'Boundary dues correction');
  select count(*) into v_count from public.finance_transactions
  where reversal_of = v_old_txn and deleted_at is null;
  if v_count <> 1 then raise exception 'dues void did not create exactly one reversal'; end if;
  select balance into v_balance from public.get_public_finance_summary(
    extract(year from current_date)::integer
  );
  if v_balance <> v_base_public then
    raise exception 'current-year public ledger should include the public dues reversal and offsetting public income (balance % vs baseline %)',
      v_balance, v_base_public;
  end if;

  v_retry_id := public.record_dues_payment(
    '10000000-0000-4000-8000-000000000001', 2001, 2, 25,
    date '2001-02-01', 'cash', 'boundary dues payment'
  );
  if v_retry_id <> v_dues_id then
    raise exception 'reactivated dues did not reuse the unique member/period row';
  end if;
  select txn_id into v_new_txn from public.dues_payments where id = v_dues_id;
  if v_new_txn is null or v_new_txn = v_old_txn then
    raise exception 'reactivated dues did not receive a fresh finance link';
  end if;
  select count(*) into v_count from public.finance_audit_events
  where entity_type in ('finance_transaction', 'dues_payment');
  if v_count < 8 then raise exception 'finance/dues changes are missing audit events'; end if;
end;
$test$;
reset role;

-- Partner A/B: permission decisions and rows are org-scoped. They may manage
-- their own branding/donors but cannot reveal another organization's donor or
-- read internal finance/dues.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000008', true);
do $test$
declare
  v_count bigint;
  v_phone text;
begin
  if not public.has_permission('donors.manage', '20000000-0000-4000-8000-000000000001')
     or public.has_permission('donors.manage', '20000000-0000-4000-8000-000000000002') then
    raise exception 'partner donor permission is not correctly scoped';
  end if;
  if not public.has_permission('donor.contact.read', '20000000-0000-4000-8000-000000000001')
     or public.has_permission('donor.contact.read', '20000000-0000-4000-8000-000000000002') then
    raise exception 'partner contact permission is not correctly scoped';
  end if;
  if public.has_permission('finance.read', null) then
    raise exception 'partner unexpectedly has internal finance permission';
  end if;
  select count(*) into v_count from public.donors;
  if v_count <> 1 then raise exception 'partner A read outside its donor org (saw %)', v_count; end if;
  select count(*) into v_count from public.profiles
  where id = '10000000-0000-4000-8000-000000000008';
  if v_count <> 1 then raise exception 'partner cannot read its own profile'; end if;
  select count(*) into v_count from public.profiles
  where id = '10000000-0000-4000-8000-000000000012';
  if v_count <> 0 then raise exception 'partner A read another representative profile in the same organization'; end if;
  v_phone := public.get_donor_phone('30000000-0000-4000-8000-000000000002');
  if v_phone <> '01700000002' then
    raise exception 'partner could not read their own donor phone through RPC';
  end if;
  begin
    perform public.get_donor_phone('30000000-0000-4000-8000-000000000003');
    raise exception 'partner A revealed partner B phone';
  exception when sqlstate 'P0002' then null;
  end;
  if not public.update_donor_phone('30000000-0000-4000-8000-000000000002', '+8801700000111') then
    raise exception 'partner could not update own-org donor phone';
  end if;
  v_phone := public.get_donor_phone('30000000-0000-4000-8000-000000000002');
  if v_phone <> '01700000111' then
    raise exception 'partner phone update was not normalized';
  end if;
  begin
    perform public.update_donor_phone('30000000-0000-4000-8000-000000000003', '01700000112');
    raise exception 'partner A updated partner B donor phone';
  exception when insufficient_privilege then null;
  end;
  if not public.update_organization_profile(
    '20000000-0000-4000-8000-000000000001', 'Boundary Partner A Updated', null
  ) then
    raise exception 'partner could not update its own organization profile';
  end if;
  begin
    perform public.update_organization_profile(
      '20000000-0000-4000-8000-000000000002', 'Boundary Partner B Hacked', null
    );
    raise exception 'partner A updated partner B organization';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_finance_transaction(
      'income', 10, 'test', current_date, null, 'cash', false, null, null
    );
    raise exception 'partner recorded internal finance transaction';
  exception when insufficient_privilege then null;
  end;
  select count(*) into v_count from public.dues_payments;
  if v_count <> 0 then raise exception 'partner read member dues (saw %)', v_count; end if;
end;
$test$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000009', true);
do $test$
declare v_count bigint;
begin
  select count(*) into v_count from public.donors;
  if v_count <> 1 then raise exception 'partner B read outside its donor org (saw %)', v_count; end if;
  begin
    perform public.get_donor_phone('30000000-0000-4000-8000-000000000002');
    raise exception 'partner B revealed partner A phone';
  exception when sqlstate 'P0002' then null;
  end;
  begin
    perform public.get_donor_contact(
      '30000000-0000-4000-8000-000000000003', 'call', repeat('b', 64)
    );
    raise exception 'contact RPC returned an unavailable donor phone';
  exception when sqlstate 'P0002' then null;
  end;
end;
$test$;
reset role;

-- Legacy admin maps to founder-level capabilities without giving anon access.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000010', true);
do $test$
begin
  if not public.has_permission('finance.read', null)
     or not public.has_permission('finance.manage', null)
     or not public.has_permission('members.manage', null)
     or not public.has_permission('site.identity.manage', null) then
    raise exception 'legacy admin permissions are inconsistent';
  end if;
  perform * from public.get_finance_summary(extract(year from current_date)::integer);
end;
$test$;
reset role;

-- Seed and void another dues row through the authorized RPC, then verify both
-- legacy unlink cases as database owner: active payment soft-deletes its linked
-- finance row; an already-voided payment keeps its source/reversal pair.
insert into public.dues_payments (
  member_id, year, month, amount, paid_on, method, recorded_by
) values (
  '10000000-0000-4000-8000-000000000001', 2001, 3, 25,
  date '2001-03-01', 'cash', '10000000-0000-4000-8000-000000000006'
);
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000006', true);
select public.void_dues_payment(
  (select id from public.dues_payments
   where member_id = '10000000-0000-4000-8000-000000000001' and year = 2001 and month = 3),
  'Boundary hard-delete unlink test'
);
reset role;

select set_config('request.jwt.claim.sub', '', true);
do $test$
declare
  v_user_id uuid;
  v_approved boolean;
  v_visible boolean;
  v_phone text;
  v_active_txn uuid;
  v_voided_txn uuid;
  v_reversal uuid;
  v_deleted_at timestamptz;
begin
  select user_id, approved, public_visible, phone
    into v_user_id, v_approved, v_visible, v_phone
  from public.donors where full_name = 'Boundary Anonymous Registration';
  if not found or v_user_id is not null or v_approved or v_visible or v_phone <> '01700000010' then
    raise exception 'anonymous donor registration did not stay private/unapproved/normalized';
  end if;

  select txn_id into v_active_txn from public.dues_payments
  where member_id = '10000000-0000-4000-8000-000000000001' and year = 2001 and month = 2;
  delete from public.dues_payments
  where member_id = '10000000-0000-4000-8000-000000000001' and year = 2001 and month = 2;
  select deleted_at into v_deleted_at from public.finance_transactions where id = v_active_txn;
  if v_deleted_at is null then
    raise exception 'hard-delete unlink did not soft-delete active linked finance row';
  end if;

  select txn_id into v_voided_txn from public.dues_payments
  where member_id = '10000000-0000-4000-8000-000000000001' and year = 2001 and month = 3;
  select id into v_reversal from public.finance_transactions
  where reversal_of = v_voided_txn and deleted_at is null;
  if v_voided_txn is null or v_reversal is null then
    raise exception 'dues correction did not leave a source/reversal pair';
  end if;

  delete from public.dues_payments
  where member_id = '10000000-0000-4000-8000-000000000001' and year = 2001 and month = 3;
  select deleted_at into v_deleted_at from public.finance_transactions where id = v_voided_txn;
  if v_deleted_at is not null then
    raise exception 'hard delete split the voided dues source/reversal pair';
  end if;
  select deleted_at into v_deleted_at from public.finance_transactions where id = v_reversal;
  if v_deleted_at is not null then
    raise exception 'hard delete removed the dues reversal';
  end if;
end;
$test$;

rollback;
