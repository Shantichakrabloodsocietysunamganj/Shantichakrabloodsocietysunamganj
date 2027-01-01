-- =====================================================================
--  PHASE 20 — REQUEST RESPONSE LOOP (additive, privacy-preserving)
--  Run AFTER phase19-blood-social-feed.sql. Safe to re-run.
--
--  Phase 19 lets a donor respond "I can help" to a blood request and
--  notifies the requester, but there was no phone-free way for the
--  requester (or staff) to SEE the responses, manage them
--  (contact requested / confirmed / declined), or for the responder
--  to see/withdraw their own offer later. This migration closes that
--  loop:
--   * get_blood_request_responses() — phone-free rows visible only to
--     the request owner, staff, or the responder themselves.
--   * get_my_request_responses() — the signed-in donor's own offers,
--     enriched with phone-free request fields for the profile page.
--   * update_blood_request_response_status() — validated transitions:
--     owner/staff may move a response to contact_requested /
--     confirmed / declined; the responder may withdraw it (or
--     re-activate a withdrawn response).
--   * Notifications fire on status changes in both directions.
--  Phone numbers are never returned here; contact stays on the
--  existing audited request-contact flow.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Add the responder-side 'withdrawn' status
-- ---------------------------------------------------------------------
alter table public.blood_request_responses
  drop constraint if exists blood_request_responses_status_check;
alter table public.blood_request_responses
  add constraint blood_request_responses_status_check
  check (status in ('interested', 'contact_requested', 'confirmed', 'declined', 'withdrawn'));

-- ---------------------------------------------------------------------
-- 2) Phone-free response reads, scoped to owner / staff / responder
-- ---------------------------------------------------------------------
create or replace function public.get_blood_request_responses(p_request_id uuid)
returns table (
  id uuid,
  request_id uuid,
  donor_user_id uuid,
  donor_id uuid,
  message text,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  responder_name text,
  responder_avatar_url text,
  responder_blood_group text,
  responder_is_verified_donor boolean,
  is_mine boolean
)
language plpgsql
security definer
stable
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_is_staff boolean := public.is_staff();
begin
  if v_uid is null then return; end if;
  select requested_by into v_owner
    from public.blood_requests
   where id = p_request_id and deleted_at is null;
  if not found then return; end if;

  return query
  select r.id,
         r.request_id,
         r.donor_user_id,
         r.donor_id,
         r.message,
         r.status,
         r.created_at,
         r.updated_at,
         case when coalesce(p.full_name, '') like '%@%' or coalesce(p.full_name, '') = ''
              then 'সম্প্রদায়ের সদস্য' else p.full_name end,
         p.avatar_url,
         coalesce(d.blood_group, p.blood_group),
         exists (
           select 1 from public.donors dv
            where dv.user_id = r.donor_user_id
              and dv.is_verified and dv.approved and dv.deleted_at is null
         ),
         r.donor_user_id = v_uid
    from public.blood_request_responses r
    left join public.profiles p on p.id = r.donor_user_id
    left join public.donors d on d.id = r.donor_id
   where r.request_id = p_request_id
     and (v_owner = v_uid or v_is_staff or r.donor_user_id = v_uid)
   order by r.created_at asc;
end;
$$;
revoke all on function public.get_blood_request_responses(uuid) from public, anon;
grant execute on function public.get_blood_request_responses(uuid) to authenticated;

create or replace function public.get_my_request_responses()
returns table (
  response_id uuid,
  request_id uuid,
  message text,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  blood_group text,
  hospital text,
  district text,
  upazila text,
  needed_date date,
  request_status text
)
language sql
security definer
stable
set search_path = public, extensions
as $$
  select r.id,
         r.request_id,
         r.message,
         r.status,
         r.created_at,
         r.updated_at,
         br.blood_group,
         br.hospital,
         br.district,
         br.upazila,
         br.needed_date,
         br.status
    from public.blood_request_responses r
    join public.blood_requests br
      on br.id = r.request_id and br.deleted_at is null
   where r.donor_user_id = auth.uid()
   order by r.created_at desc
   limit 50;
$$;
revoke all on function public.get_my_request_responses() from public, anon;
grant execute on function public.get_my_request_responses() to authenticated;

-- ---------------------------------------------------------------------
-- 3) Validated status transitions
--    owner/staff: -> contact_requested | confirmed | declined
--    responder:   -> withdrawn (from any live status), and
--                   withdrawn -> interested (respond again)
-- ---------------------------------------------------------------------
create or replace function public.update_blood_request_response_status(
  p_response_id uuid,
  p_status text
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.blood_request_responses%rowtype;
  v_owner uuid;
  v_is_staff boolean;
  v_is_mine boolean;
  v_is_manager boolean;
begin
  if v_uid is null then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;
  if p_status not in ('interested', 'contact_requested', 'confirmed', 'declined', 'withdrawn') then
    raise exception 'Invalid response status' using errcode = '22023';
  end if;

  select * into v_row
    from public.blood_request_responses
   where id = p_response_id
   for update;
  if not found then return false; end if;

  select requested_by into v_owner
    from public.blood_requests
   where id = v_row.request_id;
  v_is_mine := v_row.donor_user_id = v_uid;
  v_is_staff := public.is_staff();
  v_is_manager := v_is_staff or (v_owner is not null and v_owner = v_uid);

  if v_is_mine and not v_is_manager then
    -- the responder only withdraws, or re-activates a withdrawn offer
    if p_status = 'withdrawn' then
      null; -- allowed from any live status
    elsif p_status = 'interested' and v_row.status = 'withdrawn' then
      null; -- respond again
    else
      raise exception 'Only the requester or staff can set this status' using errcode = '42501';
    end if;
  elsif v_is_manager then
    if p_status = 'withdrawn' then
      raise exception 'Only the responder can withdraw their response' using errcode = '42501';
    end if;
    if v_row.status = 'withdrawn' then
      raise exception 'This response was withdrawn by the donor' using errcode = '22023';
    end if;
  else
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  if v_row.status is not distinct from p_status then return true; end if;

  update public.blood_request_responses
     set status = p_status, updated_at = now()
   where id = p_response_id;
  return true;
end;
$$;
revoke all on function public.update_blood_request_response_status(uuid, text) from public, anon;
grant execute on function public.update_blood_request_response_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- 4) Notify the other party when a response status changes
-- ---------------------------------------------------------------------
create or replace function public.scbs_notify_response_status()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_owner uuid;
  v_actor uuid := auth.uid();
  v_title text;
  v_body text;
  v_target uuid;
begin
  if old.status is not distinct from new.status then return new; end if;
  if v_actor is null then return new; end if;

  if new.status = 'withdrawn' then
    -- responder backed out: tell the requester (or staff fallback)
    select requested_by into v_owner
      from public.blood_requests where id = new.request_id;
    v_target := v_owner;
    if v_target is null or v_target = new.donor_user_id then return new; end if;
    perform public.scbs_notify_user(
      v_target, 'blood_request_response', 'দাতা সাড়া প্রত্যাহার করেছেন',
      'একজন দাতা এই অনুরোধের জন্য তাঁর সাড়া প্রত্যাহার করেছেন।',
      '/requests/' || new.request_id::text, new.donor_user_id,
      jsonb_build_object('request_id', new.request_id, 'response_id', new.id, 'status', new.status));
    return new;
  end if;

  -- manager-side change: tell the responder (never notify oneself)
  if v_actor = new.donor_user_id then return new; end if;
  v_title := case new.status
    when 'contact_requested' then 'অনুরোধকারী যোগাযোগ করতে চান'
    when 'confirmed' then 'আপনার সাহায্য নিশ্চিত করা হয়েছে'
    when 'declined' then 'এই অনুরোধে আপনার সাড়া নেওয়া হয়নি'
    else null
  end;
  if v_title is null then return new; end if;
  v_body := case new.status
    when 'contact_requested' then 'অনুরোধকারী আপনার সঙ্গে যোগাযোগের অনুরোধ করেছেন। অনুরোধের পেজে বিস্তারিত দেখুন।'
    when 'confirmed' then 'আপনার সাহায্যের সাড়া নিশ্চিত করা হয়েছে। অনুগ্রহ করে হাসপাতাল বা ব্লাড ব্যাংকে যোগাযোগ করে নিশ্চিত হোন।'
    else 'এই অনুরোধটি অন্য দাতা দিয়ে পূর্ণ হতে পারে। অন্য অনুরোধে সাহায্যের জন্য ধন্যবাদ।'
  end;
  perform public.scbs_notify_user(
    new.donor_user_id, 'blood_request_response', v_title, v_body,
    '/requests/' || new.request_id::text, v_actor,
    jsonb_build_object('request_id', new.request_id, 'response_id', new.id, 'status', new.status));
  return new;
end;
$$;
revoke all on function public.scbs_notify_response_status() from public, anon, authenticated;
drop trigger if exists scbs_notify_blood_request_response_status on public.blood_request_responses;
create trigger scbs_notify_blood_request_response_status
  after update of status on public.blood_request_responses
  for each row execute function public.scbs_notify_response_status();
