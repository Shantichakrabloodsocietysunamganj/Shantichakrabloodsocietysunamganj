-- Run with a metadata-capable DB role. SELECT ONLY: no fixtures, DDL, role
-- changes or business writes. This inventories prerequisites; it is NOT a
-- behavioural permission test and does not prove MFA enforcement or RLS safety.
-- Run separately against production and staging and compare outputs.
begin;
set transaction read only;

with functions as (
  select p.proname as name,
         pg_get_function_identity_arguments(p.oid) as arguments,
         p.prosecdef as security_definer,
         p.proconfig as configuration,
         position('aal' in lower(pg_get_functiondef(p.oid))) > 0 as mentions_aal
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname in (
      'get_public_organizations', 'has_permission', 'is_admin', 'is_finance',
      'record_dues_payment', 'void_dues_payment', 'record_finance_transaction',
      'void_finance_transaction', 'review_finance_approval',
      'set_member_role_scoped', 'set_donor_request_reviewer'
    )
), grants_summary as (
  select count(*) filter (
           where grantee = 'anon'
             and privilege_type in ('UPDATE','DELETE','TRUNCATE','TRIGGER','REFERENCES')
         ) as anon_dangerous_table_grants,
         count(*) filter (
           where grantee = 'authenticated' and privilege_type = 'TRUNCATE'
         ) as authenticated_truncate_grants
  from information_schema.role_table_grants
  where table_schema = 'public'
)
select jsonb_build_object(
  'checked_at', current_timestamp,
  'prerequisites', jsonb_build_object(
    'profiles', to_regclass('public.profiles') is not null,
    'finance_transactions', to_regclass('public.finance_transactions') is not null,
    'public_org_rpc', to_regprocedure('public.get_public_organizations()') is not null,
    'dual_approval_rpc', to_regprocedure('public.review_finance_approval(uuid,boolean,text)') is not null
  ),
  'functions', coalesce((select jsonb_agg(to_jsonb(f) order by name, arguments) from functions f), '[]'::jsonb),
  'grant_subset', (select to_jsonb(g) from grants_summary g)
) as inventory;

rollback;
