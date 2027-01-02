-- ============================================================
-- Phase 32 — notify matching donors on new blood requests
-- ------------------------------------------------------------
-- When a new open blood request is created, compatible available
-- donors (same rules as get_matching_donors: blood-group
-- compatibility, approved + public + available, 90-day donation
-- gap in Asia/Dhaka) receive an in-app notification via
-- scbs_notify_user, which already maps the types below to the
-- `matching_requests` preference. Top 10 by the same match_rank.
-- Body carries only public info (group/units/upazila/hospital) —
-- never patient name or phone. The trigger is exception-wrapped:
-- a notification failure can never block the request insert.
-- ============================================================

create or replace function public.notify_matching_donors_on_request()
returns trigger
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_groups text[];
  v_eligible_before date := (now() at time zone 'Asia/Dhaka')::date - 90;
  v_type text;
  v_title text;
  v_body text;
  v_rec record;
begin
  begin
    if new.deleted_at is not null
       or new.status not in ('pending', 'approved') then
      return new;
    end if;
    v_groups := case new.blood_group
      when 'O-' then array['O-']
      when 'O+' then array['O-','O+']
      when 'A-' then array['O-','A-']
      when 'A+' then array['O-','O+','A-','A+']
      when 'B-' then array['O-','B-']
      when 'B+' then array['O-','O+','B-','B+']
      when 'AB-' then array['O-','A-','B-','AB-']
      when 'AB+' then array['O-','O+','A-','A+','B-','B+','AB-','AB+']
      else array[]::text[]
    end;
    if coalesce(array_length(v_groups, 1), 0) = 0 then
      return new;
    end if;

    v_type := case when new.request_type = 'emergency'
                   then 'emergency_blood_request'
                   else 'matching_blood_request' end;
    v_title := case when v_type = 'emergency_blood_request'
                    then 'জরুরি রক্তের অনুরোধ — আপনার রক্তের গ্রুপ দরকার'
                    else 'আপনার রক্তের গ্রুপের নতুন অনুরোধ' end;
    v_body := concat_ws(' · ',
      new.blood_group,
      case when coalesce(new.units_needed, 1) > 0
           then new.units_needed::text || ' ইউনিট' end,
      nullif(new.upazila, ''),
      nullif(new.hospital, '')
    );

    for v_rec in
      select d.user_id
        from public.donors d
       where d.approved
         and d.deleted_at is null
         and d.public_visible
         and d.is_available
         and d.availability_status = 'available'
         and d.user_id is not null
         and d.user_id is distinct from new.requested_by
         and d.blood_group = any(v_groups)
         and (d.last_donation_date is null
              or d.last_donation_date <= v_eligible_before)
       order by
         (case when d.upazila = new.upazila then 0
               when d.district = new.district then 1 else 2 end
          + case when d.blood_group = new.blood_group then 0 else 10 end
          + case when d.is_verified then 0 else 3 end),
         d.full_name asc
       limit 10
    loop
      perform public.scbs_notify_user(
        v_rec.user_id,
        v_type,
        v_title,
        v_body,
        '/requests/' || new.id::text,
        null,
        jsonb_build_object(
          'request_id', new.id,
          'blood_group', new.blood_group
        )
      );
    end loop;
  exception when others then
    raise notice 'matching-donor notify skipped: %', sqlerrm;
  end;
  return new;
end;
$$;
revoke all on function public.notify_matching_donors_on_request() from public, anon, authenticated;

drop trigger if exists trg_notify_matching_donors on public.blood_requests;
create trigger trg_notify_matching_donors
  after insert on public.blood_requests
  for each row execute function public.notify_matching_donors_on_request();
