-- Shared operations for React and VoiceOS (see docs/backend-contract.md).
-- Each runs with elevated rights but checks the caller (auth.uid()) and relationships first.
-- Errors: message = BookingErrorCode, detail = readable explanation.

create function private.booking_error(p_code text, p_detail text) returns void
language plpgsql as $$
begin
  raise exception using errcode = 'P0001', message = p_code, detail = p_detail;
end $$;

create function private.iso(p_ts timestamptz) returns text
language sql immutable as $$
  select to_char(p_ts at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
$$;

create function private.appointment_json(p_request_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', r.id,
    'status', r.status,
    'patientId', r.patient_id,
    'patientName', pp.full_name,
    'clinicianId', r.clinician_id,
    'clinicianName', coalesce(pd.display_name, cp.full_name),
    'documentId', s.document_id,
    'sectionId', r.section_id,
    'slotId', r.slot_id,
    'slotStart', private.iso(sl.starts_at),
    'durationMinutes', sl.duration_minutes,
    'timeZone', sl.time_zone,
    'language', r.language,
    'requestedAt', private.iso(r.requested_at),
    'decidedAt', private.iso(r.decided_at),
    'declineReason', r.decline_reason,
    'cancelledAt', private.iso(r.cancelled_at)
  )
  from public.appointment_requests r
  join public.profiles pp on pp.id = r.patient_id
  join public.profiles cp on cp.id = r.clinician_id
  left join public.provider_details pd on pd.profile_id = r.clinician_id
  join public.document_sections s on s.id = r.section_id
  join public.appointment_slots sl on sl.id = r.slot_id
  where r.id = p_request_id
$$;

create function private.require_user() returns uuid
language plpgsql stable as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then
    perform private.booking_error('not_authenticated', 'Sign in first.');
  end if;
  return v_uid;
end $$;

-- ---------------------------------------------------------------------------
-- get_discharge_document: document in the VoiceOS DischargeDocument shape.
-- Includes the source text plus clinician-approved translations only.
-- ---------------------------------------------------------------------------
create function public.get_discharge_document(p_document_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_doc public.documents;
  v_result jsonb;
begin
  select * into v_doc from public.documents where id = p_document_id;
  if not found then
    perform private.booking_error('not_found', 'No such document.');
  end if;
  if v_doc.patient_id <> v_uid and not private.is_assigned_clinician(v_doc.patient_id) then
    perform private.booking_error('forbidden', 'This document belongs to someone else.');
  end if;

  select jsonb_build_object(
    'id', v_doc.id,
    'patientName', (select full_name from public.profiles where id = v_doc.patient_id),
    'sourceLanguage', v_doc.source_language,
    'sections', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'id', s.id,
        'kind', s.kind,
        'title', jsonb_build_object(v_doc.source_language::text, s.title) || coalesce((
          select jsonb_object_agg(t.language, t.title) from public.section_translations t
          where t.section_id = s.id and t.review_status = 'approved' and t.language <> v_doc.source_language), '{}'),
        'body', jsonb_build_object(v_doc.source_language::text, s.body) || coalesce((
          select jsonb_object_agg(t.language, t.body) from public.section_translations t
          where t.section_id = s.id and t.review_status = 'approved' and t.language <> v_doc.source_language), '{}'),
        'clinicianId', ca.clinician_id
      )) order by s.position)
      from public.document_sections s
      left join public.care_assignments ca on ca.id = s.care_assignment_id and ca.active
      where s.document_id = v_doc.id), '[]'::jsonb),
    'clinicians', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.clinician_id,
        'name', coalesce(pd.display_name, p.full_name),
        'clinic', coalesce(pd.clinic_name, ''),
        'timeZone', coalesce(pd.time_zone, p.time_zone)
      ))
      from (select distinct ca.clinician_id
            from public.document_sections s
            join public.care_assignments ca on ca.id = s.care_assignment_id and ca.active
            where s.document_id = v_doc.id) c
      join public.profiles p on p.id = c.clinician_id
      left join public.provider_details pd on pd.profile_id = c.clinician_id), '[]'::jsonb)
  ) into v_result;
  return v_result;
end $$;

-- ---------------------------------------------------------------------------
-- list_available_slots: future, available slots for a clinician you are assigned to.
-- ---------------------------------------------------------------------------
create function public.list_available_slots(
  p_clinician_id uuid, p_from timestamptz default null, p_to timestamptz default null
) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
begin
  if p_clinician_id is null then
    perform private.booking_error('invalid_input', 'p_clinician_id is required.');
  end if;
  if v_uid <> p_clinician_id and not private.is_assigned_patient_of(p_clinician_id) then
    perform private.booking_error('forbidden', 'You are not under this clinician''s care.');
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', sl.id,
      'clinicianId', sl.clinician_id,
      'start', private.iso(sl.starts_at),
      'durationMinutes', sl.duration_minutes,
      'timeZone', sl.time_zone
    ) order by sl.starts_at)
    from public.appointment_slots sl
    where sl.clinician_id = p_clinician_id
      and sl.status = 'available'
      and sl.starts_at > greatest(now(), coalesce(p_from, now()))
      and (p_to is null or sl.starts_at < p_to)
  ), '[]'::jsonb);
end $$;

-- ---------------------------------------------------------------------------
-- request_appointment: hold a slot for the patient's follow-up section.
-- Atomic: the slot moves available -> held in one UPDATE, so only one caller can win.
-- Idempotent: the same p_idempotency_key returns the original request.
-- ---------------------------------------------------------------------------
create function public.request_appointment(
  p_section_id uuid, p_slot_id uuid, p_language text, p_idempotency_key text
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_existing public.appointment_requests;
  v_section record;
  v_slot public.appointment_slots;
  v_id uuid;
  v_constraint text;
begin
  if p_section_id is null or p_slot_id is null then
    perform private.booking_error('invalid_input', 'p_section_id and p_slot_id are required.');
  end if;
  if p_language is null or p_language not in ('en', 'fr', 'ta') then
    perform private.booking_error('invalid_input', 'p_language must be en, fr or ta.');
  end if;
  if p_idempotency_key is null or char_length(p_idempotency_key) not between 1 and 200 then
    perform private.booking_error('invalid_input', 'p_idempotency_key must be 1 to 200 characters.');
  end if;

  -- Retry of an earlier call: return what it created.
  select * into v_existing from public.appointment_requests
   where patient_id = v_uid and idempotency_key = p_idempotency_key;
  if found then
    if v_existing.section_id <> p_section_id or v_existing.slot_id <> p_slot_id then
      perform private.booking_error('idempotency_conflict', 'This key was already used for a different request.');
    end if;
    return private.appointment_json(v_existing.id);
  end if;

  select s.id, s.kind, s.patient_id, s.care_assignment_id, ca.clinician_id, ca.active
    into v_section
    from public.document_sections s
    left join public.care_assignments ca on ca.id = s.care_assignment_id
   where s.id = p_section_id;
  if not found then
    perform private.booking_error('not_found', 'No such document section.');
  end if;
  if v_section.patient_id <> v_uid then
    perform private.booking_error('forbidden', 'This section is not in your discharge document.');
  end if;
  if v_section.kind <> 'follow-up' or v_section.care_assignment_id is null then
    perform private.booking_error('invalid_input', 'Only follow-up sections with an assigned clinician can be booked.');
  end if;
  if not v_section.active then
    perform private.booking_error('forbidden', 'This care assignment has ended.');
  end if;
  if exists (select 1 from public.appointment_requests
             where patient_id = v_uid and section_id = p_section_id and status in ('pending', 'confirmed')) then
    perform private.booking_error('already_requested', 'You already have an active request for this follow-up.');
  end if;

  update public.appointment_slots
     set status = 'held'
   where id = p_slot_id
     and clinician_id = v_section.clinician_id
     and status = 'available'
     and starts_at > now()
  returning * into v_slot;

  if not found then
    -- A concurrent retry with the same key may have just committed: return it.
    select * into v_existing from public.appointment_requests
     where patient_id = v_uid and idempotency_key = p_idempotency_key;
    if found and v_existing.section_id = p_section_id and v_existing.slot_id = p_slot_id then
      return private.appointment_json(v_existing.id);
    end if;
    if not exists (select 1 from public.appointment_slots where id = p_slot_id) then
      perform private.booking_error('not_found', 'No such appointment slot.');
    end if;
    if not exists (select 1 from public.appointment_slots
                   where id = p_slot_id and clinician_id = v_section.clinician_id) then
      perform private.booking_error('invalid_input', 'That slot belongs to a different clinician.');
    end if;
    perform private.booking_error('slot_unavailable', 'That time is no longer available.');
  end if;

  begin
    insert into public.appointment_requests
      (patient_id, clinician_id, slot_id, section_id, care_assignment_id, language, idempotency_key)
    values
      (v_uid, v_section.clinician_id, p_slot_id, p_section_id, v_section.care_assignment_id,
       p_language, p_idempotency_key)
    returning id into v_id;
  exception when unique_violation then
    -- Raising aborts the whole call, so the slot hold above is rolled back too.
    get stacked diagnostics v_constraint = constraint_name;
    if v_constraint = 'appointment_requests_one_active_per_section' then
      perform private.booking_error('already_requested', 'You already have an active request for this follow-up.');
    elsif v_constraint = 'appointment_requests_patient_id_idempotency_key_key' then
      perform private.booking_error('idempotency_conflict', 'This key was already used for a different request.');
    end if;
    perform private.booking_error('slot_unavailable', 'That time is no longer available.');
  end;

  insert into public.clinician_review_items (patient_id, clinician_id, kind, appointment_request_id, summary)
  values (v_uid, v_section.clinician_id, 'appointment_request', v_id, 'Appointment request to review');

  return private.appointment_json(v_id);
end $$;

-- Lock a request row and check the caller. Returns the locked row.
create function private.lock_request(p_request_id uuid, p_uid uuid, p_allow_patient boolean)
returns public.appointment_requests
language plpgsql volatile security definer set search_path = '' as $$
declare v public.appointment_requests;
begin
  if p_request_id is null then
    perform private.booking_error('invalid_input', 'p_request_id is required.');
  end if;
  select * into v from public.appointment_requests where id = p_request_id for update;
  if not found then
    perform private.booking_error('not_found', 'No such appointment request.');
  end if;
  if not (v.clinician_id = p_uid or (p_allow_patient and v.patient_id = p_uid)) then
    perform private.booking_error('forbidden', 'This request is not addressed to you.');
  end if;
  if v.clinician_id = p_uid and not exists (
    select 1 from public.care_assignments where id = v.care_assignment_id and active) then
    perform private.booking_error('forbidden', 'This care assignment has ended.');
  end if;
  return v;
end $$;

create function private.resolve_request_review(p_request_id uuid, p_uid uuid) returns void
language sql volatile security definer set search_path = '' as $$
  update public.clinician_review_items
     set status = 'resolved', resolved_at = now(), resolved_by = p_uid
   where appointment_request_id = p_request_id and status = 'open'
$$;

-- ---------------------------------------------------------------------------
-- confirm_appointment / decline_appointment: the addressed clinician decides.
-- ---------------------------------------------------------------------------
create function public.confirm_appointment(p_request_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v public.appointment_requests := private.lock_request(p_request_id, v_uid, false);
begin
  if v.status = 'confirmed' then
    return private.appointment_json(v.id);
  end if;
  if v.status <> 'pending' then
    perform private.booking_error('invalid_state', format('A %s request cannot be confirmed.', v.status));
  end if;
  update public.appointment_requests
     set status = 'confirmed', decided_at = now(), decided_by = v_uid
   where id = v.id;
  update public.appointment_slots set status = 'booked' where id = v.slot_id;
  perform private.resolve_request_review(v.id, v_uid);
  return private.appointment_json(v.id);
end $$;

create function public.decline_appointment(p_request_id uuid, p_reason text default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v public.appointment_requests := private.lock_request(p_request_id, v_uid, false);
begin
  if v.status = 'declined' then
    return private.appointment_json(v.id);
  end if;
  if v.status <> 'pending' then
    perform private.booking_error('invalid_state', format('A %s request cannot be declined.', v.status));
  end if;
  if char_length(p_reason) > 1000 then
    perform private.booking_error('invalid_input', 'p_reason must be at most 1000 characters.');
  end if;
  update public.appointment_requests
     set status = 'declined', decided_at = now(), decided_by = v_uid, decline_reason = p_reason
   where id = v.id;
  update public.appointment_slots set status = 'available' where id = v.slot_id;
  perform private.resolve_request_review(v.id, v_uid);
  return private.appointment_json(v.id);
end $$;

-- ---------------------------------------------------------------------------
-- cancel_appointment: the patient or the addressed clinician cancels; the slot reopens.
-- ---------------------------------------------------------------------------
create function public.cancel_appointment(p_request_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v public.appointment_requests := private.lock_request(p_request_id, v_uid, true);
begin
  if v.status = 'cancelled' then
    return private.appointment_json(v.id);
  end if;
  if v.status not in ('pending', 'confirmed') then
    perform private.booking_error('invalid_state', format('A %s request cannot be cancelled.', v.status));
  end if;
  update public.appointment_requests
     set status = 'cancelled', cancelled_at = now(), cancelled_by = v_uid
   where id = v.id;
  update public.appointment_slots set status = 'available' where id = v.slot_id;
  perform private.resolve_request_review(v.id, v_uid);
  return private.appointment_json(v.id);
end $$;

-- ---------------------------------------------------------------------------
-- list_my_appointments: requests you made (patient) or that are addressed to you (clinician).
-- ---------------------------------------------------------------------------
create function public.list_my_appointments() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
begin
  return coalesce((
    select jsonb_agg(private.appointment_json(r.id) order by r.requested_at desc)
    from public.appointment_requests r
    where r.patient_id = v_uid or r.clinician_id = v_uid
  ), '[]'::jsonb);
end $$;

-- ---------------------------------------------------------------------------
-- Only signed-in users may call the operations. Helpers stay private.
-- ---------------------------------------------------------------------------
revoke all on function
  public.get_discharge_document(uuid),
  public.list_available_slots(uuid, timestamptz, timestamptz),
  public.request_appointment(uuid, uuid, text, text),
  public.confirm_appointment(uuid),
  public.decline_appointment(uuid, text),
  public.cancel_appointment(uuid),
  public.list_my_appointments()
from public, anon;

grant execute on function
  public.get_discharge_document(uuid),
  public.list_available_slots(uuid, timestamptz, timestamptz),
  public.request_appointment(uuid, uuid, text, text),
  public.confirm_appointment(uuid),
  public.decline_appointment(uuid, text),
  public.cancel_appointment(uuid),
  public.list_my_appointments()
to authenticated, service_role;

revoke all on function
  private.booking_error(text, text),
  private.iso(timestamptz),
  private.appointment_json(uuid),
  private.require_user(),
  private.lock_request(uuid, uuid, boolean),
  private.resolve_request_review(uuid, uuid)
from public;
grant execute on function
  private.booking_error(text, text),
  private.iso(timestamptz),
  private.require_user()
to authenticated, service_role;
