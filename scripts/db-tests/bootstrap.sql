-- Disposable local PostgreSQL ONLY. Minimal Supabase Auth API contracts;
-- not a substitute for the hosted GoTrue/PostgREST integration test.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create role supabase_admin nologin superuser;
create schema auth;
create schema extensions;
create extension if not exists pgcrypto with schema extensions;
create table auth.users (
 id uuid primary key, email text, phone text, phone_confirmed_at timestamptz,
 raw_user_meta_data jsonb default '{}', raw_app_meta_data jsonb default '{}',
 created_at timestamptz default now()
);
create function auth.uid() returns uuid language sql stable as $$
 select coalesce(nullif(current_setting('request.jwt.claim.sub',true), ''),
 nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid;
$$;
create function auth.jwt() returns jsonb language sql stable as $$
 select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb);
$$;
create function auth.role() returns text language sql stable as $$
 select coalesce(auth.jwt()->>'role',nullif(current_setting('request.jwt.claim.role',true),''));
$$;
grant usage on schema public, auth, extensions to anon, authenticated, service_role;
grant execute on all functions in schema auth to anon, authenticated, service_role;
-- Model Supabase's initial permissive grants so hardening is actually tested.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
