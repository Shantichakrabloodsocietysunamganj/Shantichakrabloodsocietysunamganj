-- Apply after phase 7. No backfill: assign only after an officer confirms membership.
begin;
create sequence if not exists public.member_no_seq;
create or replace function public.issue_member_number(p_target uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_code text; n text;
begin
  if auth.uid() is null or public.has_permission('members.manage',null) is not true
     or not exists(select 1 from public.profiles where id=auth.uid() and is_active) then
    raise exception 'Not authorized' using errcode='42501';
  end if;
  select member_no into v_code from public.profiles where id=p_target and is_active for update;
  if not found then raise exception 'Active member required'; end if;
  if nullif(trim(v_code),'') is not null then return v_code; end if;
  loop
    n := nextval('public.member_no_seq')::text;
    v_code := 'SC-' || to_char(now() at time zone 'Asia/Dhaka','YYYY') || '-' || lpad(n,greatest(4,length(n)),'0');
    exit when not exists(select 1 from public.profiles where member_no=v_code);
  end loop;
  update public.profiles set member_no=v_code, updated_at=now() where id=p_target;
  insert into public.activity_logs(actor,action,detail) values(auth.uid()::text,'issue_member_number',p_target::text);
  return v_code;
end $$;
revoke all on function public.issue_member_number(uuid) from public, anon;
grant execute on function public.issue_member_number(uuid) to authenticated;

-- Keep the pre-ledger date separately. Do not erase legacy history on final deletion.
alter table public.donors add column if not exists prior_donation_date date;
create or replace function public.sync_donation_history() returns trigger
language plpgsql security definer set search_path = '' as $$
declare targets uuid[]; target uuid; saved date; prior date; latest date; recorded boolean;
begin
  -- AFTER ROW sees the final ledger for every row of a batch. Instead, use
  -- transition tables to reconstruct membership in the pre-statement ledger.
  if tg_op='INSERT' then
    select array_agg(distinct donor_id) into targets from added;
  else
    if tg_op='UPDATE' then
      if exists(select 1 from removed r left join added a using(id)
                where a.id is null or a.donor_id is distinct from r.donor_id) then
        raise exception 'Donation reassignment requires separate review';
      end if;
    end if;
    select array_agg(distinct donor_id) into targets from removed;
  end if;
  for target,saved,prior in
    select id,last_donation_date,prior_donation_date from public.donors
    where id=any(targets) order by id for update
  loop
    if tg_op='INSERT' then
      select exists(select 1 from public.donations d where d.donor_id=target and d.donated_at=saved
        and not exists(select 1 from added a where a.id=d.id)) into recorded;
    else
      select exists(select 1 from removed where donor_id=target and donated_at=saved) into recorded;
      if not recorded and tg_op='UPDATE' then
        select exists(select 1 from public.donations d where d.donor_id=target and d.donated_at=saved
          and not exists(select 1 from added a where a.id=d.id)) into recorded;
      elsif not recorded then
        select exists(select 1 from public.donations where donor_id=target and donated_at=saved) into recorded;
      end if;
    end if;
    if not recorded then prior:=saved; end if;
    select max(donated_at) into latest from public.donations where donor_id=target;
    update public.donors set prior_donation_date=prior,last_donation_date=greatest(prior,latest) where id=target;
  end loop;
  return null;
end $$;
revoke all on function public.sync_donation_history() from public,anon,authenticated;
drop trigger if exists donation_history_sync on public.donations;
drop trigger if exists donation_history_insert on public.donations;
drop trigger if exists donation_history_delete on public.donations;
drop trigger if exists donation_history_update on public.donations;
create trigger donation_history_insert after insert on public.donations referencing new table as added for each statement execute function public.sync_donation_history();
create trigger donation_history_delete after delete on public.donations referencing old table as removed for each statement execute function public.sync_donation_history();
create trigger donation_history_update after update on public.donations referencing old table as removed new table as added for each statement execute function public.sync_donation_history();
commit;
