-- Staging fixture only. Roll back all synthetic rows.
begin;
do $$
declare a uuid; b uuid;
begin
  insert into public.donors(full_name,phone,last_donation_date) values('TEST batch A','01000000001','2025-01-01') returning id into a;
  insert into public.donors(full_name,phone,last_donation_date) values('TEST batch B','01000000002',null) returning id into b;
  insert into public.donations(donor_id,donated_at) values(a,'2025-04-01'),(a,'2026-10-01');
  delete from public.donations where donor_id=a;
  if (select last_donation_date from public.donors where id=a) is distinct from date '2025-01-01' then
    raise exception 'Earlier date not restored';
  end if;
  insert into public.donations(donor_id,donated_at) values(a,'2026-10-01'),(b,'2025-04-01'),(b,'2026-10-01'),(a,'2025-04-01');
  update public.donations set donated_at=donated_at-1 where donor_id in(a,b);
  if (select count(*) from public.donors where id in(a,b) and last_donation_date='2026-09-30')<>2 then
    raise exception 'Batch update failed';
  end if;
  delete from public.donations where donor_id in(a,b) and donated_at='2026-09-30';
  if (select count(*) from public.donors where id in(a,b) and last_donation_date='2025-03-31')<>2 then
    raise exception 'Partial delete failed';
  end if;
  delete from public.donations where donor_id in(a,b);
  if (select last_donation_date from public.donors where id=a) is distinct from date '2025-01-01'
    or (select last_donation_date from public.donors where id=b) is not null then
    raise exception 'Donor baseline mismatch';
  end if;
end $$;
rollback;
