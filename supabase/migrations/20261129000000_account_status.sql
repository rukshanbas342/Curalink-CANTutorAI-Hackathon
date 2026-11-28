-- Account status for the dual-portal (patient / doctor) login, and doctor access requests.
--
-- - profiles.account_status: active | pending | suspended. Existing profiles become active.
--   Only the server (service role) can change it: authenticated users have no update grant
--   on this column (see the column-level grants in 20261128190100_access_policies.sql).
-- - Sign-up still creates an active patient by default, and profiles.role is still never
--   taken from metadata. The one addition: requested_portal = 'doctor' creates a PENDING
--   clinician. A pending clinician has no clinician access at all (see the helpers below)
--   until a CuraLink administrator activates the account.
-- - Clinician powers only count for ACTIVE accounts: private.my_role(),
--   private.is_assigned_clinician() and private.assert_role() now require
--   account_status = 'active'. So a pending or suspended clinician cannot add slots, cannot
--   be given care assignments, and cannot read assigned patients' records.
--
-- Approving a doctor (administrator only, in the SQL editor or server code, never the app):
--   update public.profiles set account_status = 'active'
--   where id = '<user id>' and role = 'clinician' and account_status = 'pending';
-- Then add their provider_details and care_assignments as usual.

create type public.account_status as enum ('active', 'pending', 'suspended');

alter table public.profiles
  add column account_status public.account_status not null default 'active';
comment on column public.profiles.account_status is
  'Only the server (service role) may change this. Doctor sign-ups start pending.';

create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_doctor boolean := coalesce(new.raw_user_meta_data ->> 'requested_portal', '') = 'doctor';
begin
  insert into public.profiles (id, full_name, preferred_language, role, account_status)
  values (
    new.id,
    coalesce(left(new.raw_user_meta_data ->> 'full_name', 200), ''),
    case when new.raw_user_meta_data ->> 'preferred_language' in ('en', 'fr', 'ta')
         then new.raw_user_meta_data ->> 'preferred_language' else 'en' end,
    case when v_doctor then 'clinician'::public.user_role else 'patient'::public.user_role end,
    case when v_doctor then 'pending'::public.account_status else 'active'::public.account_status end
  )
  on conflict (id) do nothing;
  return new;
end $$;

create or replace function private.my_role() returns public.user_role
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid() and account_status = 'active'
$$;

create or replace function private.is_assigned_clinician(p_patient uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.care_assignments ca
    join public.profiles c on c.id = ca.clinician_id
    where ca.patient_id = p_patient and ca.clinician_id = auth.uid() and ca.active
      and c.account_status = 'active'
  )
$$;

create or replace function private.assert_role(p_profile uuid, p_role public.user_role, p_label text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = p_profile and role = p_role and account_status = 'active'
  ) then
    raise exception '% must be a % profile with an active account', p_label, p_role
      using errcode = '23514';
  end if;
end $$;
