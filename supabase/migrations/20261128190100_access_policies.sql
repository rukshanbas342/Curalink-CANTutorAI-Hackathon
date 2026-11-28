-- Who can see and change what. Patients see their own records; a clinician sees patients
-- they are actively assigned to. Roles, assignments, documents, slots' status and requests
-- are written only by the server (service role) or the booking functions.

-- ---------------------------------------------------------------------------
-- Helpers used inside policies (security definer so they can read profiles/assignments
-- without recursing through RLS). Not exposed through the Data API.
-- ---------------------------------------------------------------------------
create function private.my_role() returns public.user_role
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid()
$$;

create function private.is_assigned_clinician(p_patient uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.care_assignments
    where patient_id = p_patient and clinician_id = auth.uid() and active
  )
$$;

create function private.is_assigned_patient_of(p_clinician uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.care_assignments
    where clinician_id = p_clinician and patient_id = auth.uid() and active
  )
$$;

create function private.can_see_patient(p_patient uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_patient = auth.uid() or private.is_assigned_clinician(p_patient)
$$;

revoke all on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on function
  private.my_role(),
  private.is_assigned_clinician(uuid),
  private.is_assigned_patient_of(uuid),
  private.can_see_patient(uuid)
to authenticated;

-- ---------------------------------------------------------------------------
-- Table privileges. Start from nothing, then grant only what each role needs.
-- ---------------------------------------------------------------------------
revoke all on
  public.profiles, public.provider_details, public.care_assignments, public.discharge_episodes,
  public.documents, public.document_sections, public.section_translations,
  public.appointment_slots, public.appointment_requests, public.medication_plans,
  public.scheduled_doses, public.check_ins, public.clinician_review_items
from anon, authenticated;

grant all on
  public.profiles, public.provider_details, public.care_assignments, public.discharge_episodes,
  public.documents, public.document_sections, public.section_translations,
  public.appointment_slots, public.appointment_requests, public.medication_plans,
  public.scheduled_doses, public.check_ins, public.clinician_review_items
to service_role;

grant select on
  public.profiles, public.provider_details, public.care_assignments, public.discharge_episodes,
  public.documents, public.document_sections, public.section_translations,
  public.appointment_slots, public.appointment_requests, public.medication_plans,
  public.scheduled_doses, public.check_ins, public.clinician_review_items
to authenticated;

-- Column-level write access. Anything not listed (e.g. profiles.role) cannot be changed.
grant update (full_name, preferred_language, time_zone) on public.profiles to authenticated;
grant update (review_status) on public.section_translations to authenticated;
grant insert (clinician_id, starts_at, duration_minutes, time_zone) on public.appointment_slots to authenticated;
grant delete on public.appointment_slots to authenticated;
grant update (status) on public.scheduled_doses to authenticated;
grant insert (patient_id, episode_id, language, adherence, dizziness, chest_pain_or_breathing, patient_words)
  on public.check_ins to authenticated;
grant update (status) on public.clinician_review_items to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.provider_details enable row level security;
alter table public.care_assignments enable row level security;
alter table public.discharge_episodes enable row level security;
alter table public.documents enable row level security;
alter table public.document_sections enable row level security;
alter table public.section_translations enable row level security;
alter table public.appointment_slots enable row level security;
alter table public.appointment_requests enable row level security;
alter table public.medication_plans enable row level security;
alter table public.scheduled_doses enable row level security;
alter table public.check_ins enable row level security;
alter table public.clinician_review_items enable row level security;

-- profiles: yourself, your assigned clinicians, or (for clinicians) your assigned patients.
create policy "profiles: read own and care team" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or private.is_assigned_clinician(id) or private.is_assigned_patient_of(id));
create policy "profiles: update own details" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "provider_details: read own or assigned clinician" on public.provider_details
  for select to authenticated
  using (profile_id = (select auth.uid()) or private.is_assigned_patient_of(profile_id));

create policy "care_assignments: read own" on public.care_assignments
  for select to authenticated
  using (patient_id = (select auth.uid()) or clinician_id = (select auth.uid()));

create policy "discharge_episodes: patient or assigned clinician" on public.discharge_episodes
  for select to authenticated using (private.can_see_patient(patient_id));
create policy "documents: patient or assigned clinician" on public.documents
  for select to authenticated using (private.can_see_patient(patient_id));
create policy "document_sections: patient or assigned clinician" on public.document_sections
  for select to authenticated using (private.can_see_patient(patient_id));

-- Patients see only approved translations; assigned clinicians see all and approve them.
create policy "section_translations: read" on public.section_translations
  for select to authenticated
  using (exists (
    select 1 from public.document_sections s
    where s.id = section_id
      and ((s.patient_id = (select auth.uid()) and review_status = 'approved')
           or private.is_assigned_clinician(s.patient_id))
  ));
create policy "section_translations: assigned clinician reviews" on public.section_translations
  for update to authenticated
  using (exists (
    select 1 from public.document_sections s
    where s.id = section_id and private.is_assigned_clinician(s.patient_id)
  ))
  with check (exists (
    select 1 from public.document_sections s
    where s.id = section_id and private.is_assigned_clinician(s.patient_id)
  ));

-- Slots: clinicians manage their own open slots; assigned patients see available ones and
-- any slot they have requested. Status changes happen only in the booking functions.
create policy "appointment_slots: read" on public.appointment_slots
  for select to authenticated
  using (
    clinician_id = (select auth.uid())
    or (status = 'available' and private.is_assigned_patient_of(clinician_id))
    or exists (select 1 from public.appointment_requests r
               where r.slot_id = appointment_slots.id and r.patient_id = (select auth.uid()))
  );
create policy "appointment_slots: clinician adds own" on public.appointment_slots
  for insert to authenticated
  with check (clinician_id = (select auth.uid()) and private.my_role() = 'clinician');
create policy "appointment_slots: clinician removes own open slot" on public.appointment_slots
  for delete to authenticated
  using (clinician_id = (select auth.uid()) and status = 'available');

-- Requests: read-only here; created and changed through the booking functions.
create policy "appointment_requests: patient or addressed clinician" on public.appointment_requests
  for select to authenticated
  using (patient_id = (select auth.uid()) or clinician_id = (select auth.uid()));

create policy "medication_plans: patient or assigned clinician" on public.medication_plans
  for select to authenticated using (private.can_see_patient(patient_id));

create policy "scheduled_doses: patient or assigned clinician" on public.scheduled_doses
  for select to authenticated using (private.can_see_patient(patient_id));
create policy "scheduled_doses: patient records own" on public.scheduled_doses
  for update to authenticated
  using (patient_id = (select auth.uid())) with check (patient_id = (select auth.uid()));

create policy "check_ins: patient or assigned clinician" on public.check_ins
  for select to authenticated using (private.can_see_patient(patient_id));
create policy "check_ins: patient submits own" on public.check_ins
  for insert to authenticated
  with check (patient_id = (select auth.uid()) and private.my_role() = 'patient');

-- Review items are for clinicians only.
create policy "clinician_review_items: own" on public.clinician_review_items
  for select to authenticated using (clinician_id = (select auth.uid()));
create policy "clinician_review_items: resolve own" on public.clinician_review_items
  for update to authenticated
  using (clinician_id = (select auth.uid())) with check (clinician_id = (select auth.uid()));
