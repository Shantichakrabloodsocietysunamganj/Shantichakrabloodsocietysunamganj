-- Read-only baseline check. Must pass against target before phase15 rollout.
-- Does not verify backup availability; the operator must separately record a
-- successful restore rehearsal and approved recovery procedure.
begin;
set transaction read only;
do $preflight$
declare v_name text; v_column record;
begin
  foreach v_name in array array[
    'profiles','donors','blood_requests','dues_payments','finance_transactions',
    'approval_requests','user_permission_grants','role_permissions','organizations',
    'site_settings','donation_methods','campaigns','campaign_donors','donations',
    'contacts','volunteers','blogs','events','gallery','media_coverage',
    'testimonials','faqs','committee_members','invitations'
  ] loop
    if to_regclass('public.'||v_name) is null then
      raise exception 'phase15 preflight: missing public.%',v_name;
    end if;
  end loop;
  -- Table existence alone is insufficient on fixture-only staging schemas.
  for v_column in
    select t.table_name,c.column_name from (values
      ('profiles',array['id','role','is_active','org_id']),
      ('role_permissions',array['role','permission_key']),
      ('user_permission_grants',array['user_id','permission_key','org_id','expires_at']),
      ('organizations',array['id','name','slug','logo_url','type','status','address','contact_name','contact_phone']),
      ('donors',array['id','org_id','blood_group','approved','deleted_at']),
      ('approval_requests',array['id','request_type','status','requested_by','payload','reviewed_by','review_note','reviewed_at']),
      ('activity_logs',array['actor','action','detail'])
    ) t(table_name,columns) cross join lateral unnest(t.columns) c(column_name)
  loop
    if not exists (select 1 from information_schema.columns i
      where i.table_schema='public' and i.table_name=v_column.table_name
        and i.column_name=v_column.column_name) then
      raise exception 'phase15 preflight: missing public.%.%',v_column.table_name,v_column.column_name;
    end if;
  end loop;
  if to_regprocedure('auth.jwt()') is null
     or to_regprocedure('public.review_finance_approval(uuid,boolean,text)') is null
     or to_regprocedure('public.has_permission(text,uuid)') is null then
    raise exception 'phase15 preflight: required Auth/capability/phase14 RPC missing';
  end if;
end;
$preflight$;
-- Save these metadata fingerprints with the deployment evidence; no user PII.
select p.proname,pg_get_function_identity_arguments(p.oid) as arguments,
       md5(pg_get_functiondef(p.oid)) as definition_md5,p.proacl
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.proname in
 ('has_permission','is_admin','is_staff','is_officer','is_finance','review_finance_approval','get_public_organizations')
order by p.proname;
rollback;
