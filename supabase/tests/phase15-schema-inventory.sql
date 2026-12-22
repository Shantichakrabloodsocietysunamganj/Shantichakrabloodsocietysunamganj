-- Metadata ONLY. No business rows, function source, policy expressions,
-- column default values or credentials are returned. Expressions are hashed.
-- Export the single inventory JSON value separately for each target.
begin;
set transaction read only;

with objects as (
  select 'relation' as kind,format('%I.%I',n.nspname,c.relname) as key,
    jsonb_build_object('kind',c.relkind,'owner',pg_get_userbyid(c.relowner),
      'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,'options',c.reloptions,
      'acl',coalesce((select jsonb_agg(jsonb_build_array(case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,a.privilege_type,a.is_grantable) order by case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,a.privilege_type) from aclexplode(coalesce(c.relacl,acldefault(case when c.relkind='S' then 'S'::"char" else 'r'::"char" end,c.relowner))) a),'[]'::jsonb)) as signature
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind in ('r','p','v','m','S')
  union all
  select 'column',format('%I.%I.%I',n.nspname,c.relname,a.attname),
    jsonb_build_object('type',format_type(a.atttypid,a.atttypmod),'position',a.attnum,
      'not_null',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,
      'default_md5',md5(pg_get_expr(d.adbin,d.adrelid)))
  from pg_attribute a join pg_class c on c.oid=a.attrelid join pg_namespace n on n.oid=c.relnamespace
  left join pg_attrdef d on d.adrelid=c.oid and d.adnum=a.attnum
  where n.nspname='public' and c.relkind in ('r','p','v','m') and a.attnum>0 and not a.attisdropped
  union all
  select 'constraint',format('%I.%I.%I',n.nspname,c.relname,k.conname),
    jsonb_build_object('definition_md5',md5(pg_get_constraintdef(k.oid)),'validated',k.convalidated)
  from pg_constraint k join pg_class c on c.oid=k.conrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname='public'
  union all
  select 'index',format('%I.%I',schemaname,indexname),jsonb_build_object('definition_md5',md5(indexdef))
  from pg_indexes where schemaname='public'
  union all
  select 'policy',format('%I.%I.%I',schemaname,tablename,policyname),
    jsonb_build_object('command',cmd,'permissive',permissive,'roles',(select jsonb_agg(r order by r) from unnest(roles) r),
      'using_md5',md5(qual),'check_md5',md5(with_check))
  from pg_policies where schemaname='public'
  union all
  select 'trigger',format('%I.%I.%I',n.nspname,c.relname,t.tgname),
    jsonb_build_object('definition_md5',md5(pg_get_triggerdef(t.oid)),'enabled',t.tgenabled)
  from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and not t.tgisinternal
  union all
  select 'function',format('%I.%I(%s)',n.nspname,p.proname,pg_get_function_identity_arguments(p.oid)),
    jsonb_build_object('definition_md5',md5(pg_get_functiondef(p.oid)),
      'owner',pg_get_userbyid(p.proowner),'security_definer',p.prosecdef,'configuration_md5',md5(p.proconfig::text),
      'acl',coalesce((select jsonb_agg(jsonb_build_array(case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,a.privilege_type,a.is_grantable) order by case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,a.privilege_type) from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),'[]'::jsonb))
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prokind in ('f','p')
  union all
  select 'view',format('%I.%I',n.nspname,c.relname),jsonb_build_object('definition_md5',md5(pg_get_viewdef(c.oid)),'options',c.reloptions)
  from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('v','m')
  union all
  select 'sequence',format('%I.%I',schemaname,sequencename),
    to_jsonb(s)-'last_value'-'schemaname'-'sequencename'
  from pg_sequences s where schemaname='public'
  union all
  select 'default_acl',format('%I.%I.%s',n.nspname,pg_get_userbyid(d.defaclrole),d.defaclobjtype),
    jsonb_build_object('acl',(select jsonb_agg(jsonb_build_array(case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,a.privilege_type,a.is_grantable) order by case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,a.privilege_type) from aclexplode(d.defaclacl) a))
  from pg_default_acl d join pg_namespace n on n.oid=d.defaclnamespace where n.nspname='public'
  union all
  select 'schema',n.nspname,jsonb_build_object('owner',pg_get_userbyid(n.nspowner),
    'acl',(select jsonb_agg(jsonb_build_array(case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,a.privilege_type,a.is_grantable) order by case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,a.privilege_type) from aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) a))
  from pg_namespace n where n.nspname='public'
  union all
  select 'enum',format('%I.%I',n.nspname,t.typname),jsonb_build_object('labels_md5',md5((select string_agg(e.enumlabel,',' order by e.enumsortorder) from pg_enum e where e.enumtypid=t.oid)))
  from pg_type t join pg_namespace n on n.oid=t.typnamespace where n.nspname='public' and t.typtype='e'
  union all
  select 'extension',extname,jsonb_build_object('version',extversion)
  from pg_extension
)
select jsonb_build_object('format_version',1,'scope','public-metadata',
  'objects',coalesce(jsonb_agg(jsonb_build_object('kind',kind,'key',key,'signature',signature) order by kind,key),'[]'::jsonb)) as inventory
from objects;

rollback;
