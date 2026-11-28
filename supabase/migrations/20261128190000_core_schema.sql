-- CuraLink core schema: people, care relationships, discharge documents, appointments,
-- medications, check-ins and clinician review items. Fictional demo data only.
-- Access rules are in the next migration; booking operations in the one after.

-- Internal helpers live here. This schema is not exposed through the Data API.
create schema if not exists private;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('patient', 'clinician');
create type public.slot_status as enum ('available', 'held', 'booked');
create type public.appointment_status as enum ('pending', 'confirmed', 'declined', 'cancelled');
create type public.translation_status as enum ('draft', 'in_review', 'approved');
create type public.dose_status as enum ('scheduled', 'taken', 'missed', 'skipped');
create type public.review_status as enum ('open', 'resolved');

create domain public.language_code as text check (value in ('en', 'fr', 'ta'));
create domain public.time_zone_name as text check (value ~ '^[A-Za-z_]+(/[A-Za-z0-9_+-]+)*$');

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'patient',
  full_name text not null default '' check (char_length(full_name) <= 200),
  preferred_language public.language_code not null default 'en',
  time_zone public.time_zone_name not null default 'America/Toronto',
  created_at timestamptz not null default now()
);
comment on column public.profiles.role is 'Only the server (service role) may change this.';

create table public.provider_details (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 200),
  clinic_name text not null check (char_length(clinic_name) between 1 and 200),
  specialty text check (char_length(specialty) <= 200),
  time_zone public.time_zone_name not null default 'America/Toronto',
  created_at timestamptz not null default now()
);

create table public.care_assignments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  clinician_id uuid not null references public.profiles (id) on delete cascade,
  assignment_role text not null default 'follow-up' check (char_length(assignment_role) between 1 and 50),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  check (patient_id <> clinician_id),
  check (active or ended_at is not null),
  unique (id, patient_id)
);
create unique index care_assignments_one_active_pair
  on public.care_assignments (patient_id, clinician_id) where active;
create index care_assignments_clinician_idx on public.care_assignments (clinician_id) where active;

-- ---------------------------------------------------------------------------
-- Discharge episodes and documents
-- ---------------------------------------------------------------------------
create table public.discharge_episodes (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  facility_name text not null check (char_length(facility_name) between 1 and 200),
  discharged_at timestamptz not null,
  summary text check (char_length(summary) <= 4000),
  created_at timestamptz not null default now(),
  unique (id, patient_id)
);
create index discharge_episodes_patient_idx on public.discharge_episodes (patient_id);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid not null,
  patient_id uuid not null,
  title text not null check (char_length(title) between 1 and 200),
  source_language public.language_code not null default 'en',
  authored_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (id, patient_id),
  foreign key (episode_id, patient_id) references public.discharge_episodes (id, patient_id) on delete cascade
);
create index documents_patient_idx on public.documents (patient_id);

create table public.document_sections (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null,
  patient_id uuid not null,
  position integer not null check (position >= 0),
  kind text not null check (kind in ('follow-up', 'medication', 'warning-signs', 'other')),
  title text not null check (char_length(title) between 1 and 200),
  body text not null check (char_length(body) between 1 and 8000),
  -- A follow-up section names its clinician through the patient's care assignment.
  care_assignment_id uuid,
  created_at timestamptz not null default now(),
  unique (document_id, position),
  foreign key (document_id, patient_id) references public.documents (id, patient_id) on delete cascade,
  foreign key (care_assignment_id, patient_id) references public.care_assignments (id, patient_id)
);
create index document_sections_patient_idx on public.document_sections (patient_id);

create table public.section_translations (
  section_id uuid not null references public.document_sections (id) on delete cascade,
  language public.language_code not null,
  title text not null check (char_length(title) between 1 and 200),
  body text not null check (char_length(body) between 1 and 8000),
  review_status public.translation_status not null default 'draft',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (section_id, language),
  check (review_status <> 'approved' or reviewed_at is not null)
);

-- ---------------------------------------------------------------------------
-- Appointments
-- ---------------------------------------------------------------------------
create table public.appointment_slots (
  id uuid primary key default gen_random_uuid(),
  clinician_id uuid not null references public.profiles (id) on delete cascade,
  starts_at timestamptz not null,
  duration_minutes integer not null default 30 check (duration_minutes between 5 and 480),
  time_zone public.time_zone_name not null default 'America/Toronto',
  status public.slot_status not null default 'available',
  created_at timestamptz not null default now(),
  unique (clinician_id, starts_at)
);
create index appointment_slots_open_idx
  on public.appointment_slots (clinician_id, starts_at) where status = 'available';

create table public.appointment_requests (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  clinician_id uuid not null references public.profiles (id) on delete cascade,
  slot_id uuid not null references public.appointment_slots (id),
  section_id uuid not null references public.document_sections (id) on delete cascade,
  care_assignment_id uuid not null references public.care_assignments (id),
  status public.appointment_status not null default 'pending',
  language public.language_code not null,
  idempotency_key text not null check (char_length(idempotency_key) between 1 and 200),
  decline_reason text check (char_length(decline_reason) <= 1000),
  requested_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references public.profiles (id) on delete set null,
  cancelled_at timestamptz,
  cancelled_by uuid references public.profiles (id) on delete set null,
  unique (patient_id, idempotency_key),
  check (status not in ('confirmed', 'declined') or decided_at is not null),
  check (status <> 'cancelled' or cancelled_at is not null)
);
-- One active request per slot (no double booking) and per follow-up section (no duplicates).
create unique index appointment_requests_one_active_per_slot
  on public.appointment_requests (slot_id) where status in ('pending', 'confirmed');
create unique index appointment_requests_one_active_per_section
  on public.appointment_requests (patient_id, section_id) where status in ('pending', 'confirmed');
create index appointment_requests_clinician_idx on public.appointment_requests (clinician_id, status);

-- ---------------------------------------------------------------------------
-- Medications
-- ---------------------------------------------------------------------------
create table public.medication_plans (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid not null,
  patient_id uuid not null,
  medication_name text not null check (char_length(medication_name) between 1 and 200),
  dose text not null check (char_length(dose) between 1 and 100),
  instructions text check (char_length(instructions) <= 2000),
  prescribed_by uuid references public.profiles (id) on delete set null,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at),
  unique (id, patient_id),
  foreign key (episode_id, patient_id) references public.discharge_episodes (id, patient_id) on delete cascade
);
create index medication_plans_patient_idx on public.medication_plans (patient_id);

create table public.scheduled_doses (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null,
  patient_id uuid not null,
  scheduled_at timestamptz not null,
  status public.dose_status not null default 'scheduled',
  recorded_at timestamptz,
  unique (plan_id, scheduled_at),
  foreign key (plan_id, patient_id) references public.medication_plans (id, patient_id) on delete cascade
);
create index scheduled_doses_patient_idx on public.scheduled_doses (patient_id, scheduled_at);

-- ---------------------------------------------------------------------------
-- Check-ins and clinician review
-- ---------------------------------------------------------------------------
create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  episode_id uuid,
  language public.language_code not null default 'en',
  adherence text not null check (adherence in ('taken', 'missed', 'unsure')),
  dizziness text not null check (dizziness in ('yes', 'no', 'unsure')),
  chest_pain_or_breathing text not null check (chest_pain_or_breathing in ('yes', 'no', 'unsure')),
  patient_words text check (char_length(patient_words) <= 2000),
  needs_review boolean generated always as (
    adherence = 'missed' or dizziness = 'yes' or chest_pain_or_breathing = 'yes'
  ) stored,
  submitted_at timestamptz not null default now(),
  foreign key (episode_id, patient_id) references public.discharge_episodes (id, patient_id) on delete set null (episode_id)
);
create index check_ins_patient_idx on public.check_ins (patient_id, submitted_at desc);

create table public.clinician_review_items (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  clinician_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('check_in', 'appointment_request')),
  check_in_id uuid references public.check_ins (id) on delete cascade,
  appointment_request_id uuid references public.appointment_requests (id) on delete cascade,
  summary text not null check (char_length(summary) between 1 and 1000),
  status public.review_status not null default 'open',
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null,
  check ((kind = 'check_in') = (check_in_id is not null)),
  check ((kind = 'appointment_request') = (appointment_request_id is not null)),
  check (status <> 'resolved' or resolved_at is not null)
);
create unique index clinician_review_items_one_per_request
  on public.clinician_review_items (appointment_request_id, clinician_id) where appointment_request_id is not null;
create index clinician_review_items_open_idx on public.clinician_review_items (clinician_id, status, created_at desc);

-- ---------------------------------------------------------------------------
-- Integrity triggers
-- ---------------------------------------------------------------------------

-- Every new auth user gets a patient profile. The role is never taken from user metadata.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, preferred_language)
  values (
    new.id,
    coalesce(left(new.raw_user_meta_data ->> 'full_name', 200), ''),
    case when new.raw_user_meta_data ->> 'preferred_language' in ('en', 'fr', 'ta')
         then new.raw_user_meta_data ->> 'preferred_language' else 'en' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.assert_role(p_profile uuid, p_role public.user_role, p_label text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where id = p_profile and role = p_role) then
    raise exception '% must be a % profile', p_label, p_role using errcode = '23514';
  end if;
end $$;

create function private.check_care_assignment_roles() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_role(new.patient_id, 'patient', 'patient_id');
  perform private.assert_role(new.clinician_id, 'clinician', 'clinician_id');
  return new;
end $$;
create trigger care_assignments_roles before insert or update on public.care_assignments
  for each row execute function private.check_care_assignment_roles();

create function private.check_provider_role() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_role(new.profile_id, 'clinician', 'provider_details.profile_id');
  return new;
end $$;
create trigger provider_details_role before insert or update on public.provider_details
  for each row execute function private.check_provider_role();

create function private.check_slot_owner_role() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_role(new.clinician_id, 'clinician', 'appointment_slots.clinician_id');
  return new;
end $$;
create trigger appointment_slots_role before insert or update of clinician_id on public.appointment_slots
  for each row execute function private.check_slot_owner_role();

-- Record who reviewed a translation and when.
create function private.stamp_translation_review() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.review_status is distinct from old.review_status then
    new.reviewed_at := case when new.review_status = 'approved' then now() else null end;
    new.reviewed_by := case when new.review_status = 'approved' then auth.uid() else null end;
  end if;
  return new;
end $$;
create trigger section_translations_review before update on public.section_translations
  for each row execute function private.stamp_translation_review();

create function private.stamp_dose() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    new.recorded_at := case when new.status = 'scheduled' then null else now() end;
  end if;
  return new;
end $$;
create trigger scheduled_doses_stamp before update on public.scheduled_doses
  for each row execute function private.stamp_dose();

create function private.stamp_review_item() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    new.resolved_at := case when new.status = 'resolved' then now() else null end;
    new.resolved_by := case when new.status = 'resolved' then auth.uid() else null end;
  end if;
  return new;
end $$;
create trigger clinician_review_items_stamp before update on public.clinician_review_items
  for each row execute function private.stamp_review_item();

-- A worrying check-in opens a review item for each active assigned clinician.
create function private.review_check_in() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.needs_review then
    insert into public.clinician_review_items (patient_id, clinician_id, kind, check_in_id, summary)
    select new.patient_id, ca.clinician_id, 'check_in', new.id,
           concat_ws('; ',
             case when new.adherence = 'missed' then 'Missed medication' end,
             case when new.dizziness = 'yes' then 'Reports dizziness' end,
             case when new.chest_pain_or_breathing = 'yes' then 'Reports chest pain or trouble breathing' end)
    from public.care_assignments ca
    where ca.patient_id = new.patient_id and ca.active;
  end if;
  return new;
end $$;
create trigger check_ins_review after insert on public.check_ins
  for each row execute function private.review_check_in();
