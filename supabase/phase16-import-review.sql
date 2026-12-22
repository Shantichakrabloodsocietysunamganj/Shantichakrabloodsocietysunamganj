-- Prepared, NOT automatically applied. Requires reviewed Phase 15 baseline.
-- Global donor-import managers only. No donor identity/contact fields returned.
begin;
create or replace function public.review_donor_import_phones(p_phones text[])
returns table (row_number integer, already_exists boolean)
language plpgsql stable security definer
set search_path = ''
as $function$
begin
  if not coalesce(public.has_permission('donors.manage', null), false) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_phones is null or cardinality(p_phones) < 1 or cardinality(p_phones) > 500
     or array_ndims(p_phones) is distinct from 1
     or exists (select 1 from unnest(p_phones) as input(phone)
       where length(phone) > 40 or phone is null
         or public.scbs_normalize_bd_phone(phone) is null) then
    raise exception 'Invalid import review batch' using errcode = '22023';
  end if;
  return query
    select input.ordinality::integer,
      exists (select 1 from public.donors d
        where d.deleted_at is null
          and public.scbs_normalize_bd_phone(d.phone) = public.scbs_normalize_bd_phone(input.phone))
    from unnest(p_phones) with ordinality as input(phone, ordinality)
    order by input.ordinality;
end;
$function$;
revoke all on function public.review_donor_import_phones(text[]) from public, anon;
grant execute on function public.review_donor_import_phones(text[]) to authenticated;
commit;
