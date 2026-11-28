-- Repeatable fictional demo data. Called by supabase/scripts/seed-demo.mjs with the server key
-- after it creates (or finds) the three demo auth users. Re-running resets the demo to the
-- starting state. No passwords or keys are stored here.
--
-- Content mirrors voiceos-integration/followup.ts (feat/voiceos-assistant). The French and Tamil
-- text is an UNREVIEWED DRAFT there, so it is seeded as 'draft': patients see English until the
-- assigned clinician (or the content owner) approves each translation.

create function public.seed_demo(p_margaret uuid, p_chen uuid, p_second_patient uuid)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  c_tz constant text := 'America/Toronto';
  -- Fixed ids so the demo, tests and VoiceOS fixtures can refer to them.
  c_assign_m constant uuid := 'a0000000-0000-4000-8000-000000000001';
  c_assign_s constant uuid := 'a0000000-0000-4000-8000-000000000002';
  c_episode_m constant uuid := 'e0000000-0000-4000-8000-000000000001';
  c_episode_s constant uuid := 'e0000000-0000-4000-8000-000000000002';
  c_doc_m constant uuid := 'd0000000-0000-4000-8000-000000000001';
  c_doc_s constant uuid := 'd0000000-0000-4000-8000-000000000002';
  c_sec_followup constant uuid := '50000000-0000-4000-8000-000000000001';
  c_sec_meds constant uuid := '50000000-0000-4000-8000-000000000002';
  c_sec_warning constant uuid := '50000000-0000-4000-8000-000000000003';
  c_sec_followup_s constant uuid := '50000000-0000-4000-8000-000000000004';
  c_slot_1 constant uuid := '51000000-0000-4000-8000-000000000001';
  c_slot_2 constant uuid := '51000000-0000-4000-8000-000000000002';
  c_plan_1 constant uuid := '3e000000-0000-4000-8000-000000000001';
  c_plan_2 constant uuid := '3e000000-0000-4000-8000-000000000002';
  v_today date := (now() at time zone c_tz)::date;
  v_slot_1_at timestamptz := ((v_today + 4) + time '10:30') at time zone c_tz;
  v_slot_2_at timestamptz := ((v_today + 5) + time '14:00') at time zone c_tz;
begin
  if p_margaret is null or p_chen is null or p_second_patient is null
     or p_margaret = p_chen or p_margaret = p_second_patient or p_chen = p_second_patient then
    raise exception 'seed_demo needs three different user ids';
  end if;
  if (select count(*) from public.profiles where id in (p_margaret, p_chen, p_second_patient)) <> 3 then
    raise exception 'seed_demo: create the three auth users first';
  end if;

  -- Reset only the demo: the two demo patients' records and the two demo slots.
  -- Dr. Chen's other slots and other patients' data are never touched.
  delete from public.appointment_requests
   where patient_id in (p_margaret, p_second_patient) or slot_id in (c_slot_1, c_slot_2);
  delete from public.clinician_review_items where patient_id in (p_margaret, p_second_patient);
  delete from public.appointment_slots
   where id in (c_slot_1, c_slot_2)
      or (clinician_id = p_chen and status = 'available' and starts_at in (v_slot_1_at, v_slot_2_at));
  delete from public.check_ins where patient_id in (p_margaret, p_second_patient);
  delete from public.discharge_episodes where patient_id in (p_margaret, p_second_patient);
  delete from public.care_assignments where patient_id in (p_margaret, p_second_patient);

  -- People
  update public.profiles set role = 'patient', full_name = 'Margaret Wilson', preferred_language = 'ta', time_zone = c_tz
   where id = p_margaret;
  update public.profiles set role = 'patient', full_name = 'Alex Tremblay', preferred_language = 'fr', time_zone = c_tz
   where id = p_second_patient;
  update public.profiles set role = 'clinician', full_name = 'Sarah Chen', preferred_language = 'en', time_zone = c_tz
   where id = p_chen;
  insert into public.provider_details (profile_id, display_name, clinic_name, specialty, time_zone)
  values (p_chen, 'Dr. Sarah Chen', 'Maple Health Family Medicine Clinic', 'Family medicine', c_tz)
  on conflict (profile_id) do update
    set display_name = excluded.display_name, clinic_name = excluded.clinic_name,
        specialty = excluded.specialty, time_zone = excluded.time_zone;

  insert into public.care_assignments (id, patient_id, clinician_id, assignment_role)
  values (c_assign_m, p_margaret, p_chen, 'follow-up'),
         (c_assign_s, p_second_patient, p_chen, 'follow-up');

  -- Margaret's discharge
  insert into public.discharge_episodes (id, patient_id, facility_name, discharged_at, summary)
  values (c_episode_m, p_margaret, 'Maple Health General Hospital', now() - interval '2 days',
          'Fictional demo patient discharged after a heart failure admission.');
  insert into public.documents (id, episode_id, patient_id, title, source_language, authored_by)
  values (c_doc_m, c_episode_m, p_margaret, 'Discharge instructions', 'en', p_chen);

  insert into public.document_sections (id, document_id, patient_id, position, kind, title, body, care_assignment_id) values
  (c_sec_followup, c_doc_m, p_margaret, 0, 'follow-up', 'Follow-up appointment',
   'See Dr. Sarah Chen at Maple Health Family Medicine Clinic within 7 days of leaving hospital. Bring your medicine list and this discharge summary. Weigh yourself every morning and write it down.',
   c_assign_m),
  (c_sec_meds, c_doc_m, p_margaret, 1, 'medication', 'Your medicines',
   'Take furosemide 20 mg every morning. Take ramipril 5 mg once a day. Do not double a dose if you miss one. Ask your pharmacist instead.',
   null),
  (c_sec_warning, c_doc_m, p_margaret, 2, 'warning-signs', 'When to get help',
   'Call 911 for chest pain, severe shortness of breath, or fainting. Call your care team if you gain more than 1 kg in a day.',
   null);

  insert into public.section_translations (section_id, language, title, body, review_status) values
  (c_sec_followup, 'fr', 'Rendez-vous de suivi',
   'Consultez la Dre Sarah Chen à la clinique de médecine familiale Maple Health dans les 7 jours suivant votre sortie de l’hôpital. Apportez votre liste de médicaments et ce résumé de sortie. Pesez-vous chaque matin et notez votre poids.',
   'draft'),
  (c_sec_followup, 'ta', 'பின்தொடர் சந்திப்பு',
   'மருத்துவமனையிலிருந்து வெளியேறிய 7 நாட்களுக்குள் Maple Health குடும்ப மருத்துவ கிளினிக்கில் டாக்டர் சாரா சென் அவர்களைச் சந்திக்கவும். உங்கள் மருந்துப் பட்டியலையும் இந்த வெளியேற்றச் சுருக்கத்தையும் கொண்டு வாருங்கள். ஒவ்வொரு காலையிலும் உங்கள் எடையைப் பார்த்து அதை எழுதி வையுங்கள்.',
   'draft'),
  (c_sec_meds, 'fr', 'Vos médicaments',
   'Prenez 20 mg de furosémide chaque matin. Prenez 5 mg de ramipril une fois par jour. Ne doublez pas la dose si vous en oubliez une. Demandez plutôt conseil à votre pharmacien.',
   'draft'),
  (c_sec_meds, 'ta', 'உங்கள் மருந்துகள்',
   'ஒவ்வொரு காலையிலும் ஃபுரோசெமைடு 20 மி.கி. எடுத்துக்கொள்ளுங்கள். ராமிப்ரில் 5 மி.கி. தினமும் ஒரு முறை எடுத்துக்கொள்ளுங்கள். ஒரு வேளை மருந்தைத் தவறவிட்டால் இரட்டிப்பாக எடுக்க வேண்டாம். அதற்குப் பதிலாக உங்கள் மருந்தாளுநரிடம் கேளுங்கள்.',
   'draft');
  -- 'When to get help' stays English-only on purpose (shows the safe fallback).

  -- Two medications, one scheduled dose each tomorrow morning (Toronto time).
  insert into public.medication_plans (id, episode_id, patient_id, medication_name, dose, instructions, prescribed_by, starts_at) values
  (c_plan_1, c_episode_m, p_margaret, 'Furosemide', '20 mg', 'Every morning.', p_chen, now() - interval '2 days'),
  (c_plan_2, c_episode_m, p_margaret, 'Ramipril', '5 mg', 'Once a day.', p_chen, now() - interval '2 days');
  insert into public.scheduled_doses (plan_id, patient_id, scheduled_at) values
  (c_plan_1, p_margaret, ((v_today + 1) + time '08:00') at time zone c_tz),
  (c_plan_2, p_margaret, ((v_today + 1) + time '09:00') at time zone c_tz);

  -- Second patient, used to test that patients cannot see each other.
  insert into public.discharge_episodes (id, patient_id, facility_name, discharged_at, summary)
  values (c_episode_s, p_second_patient, 'Maple Health General Hospital', now() - interval '1 day',
          'Second fictional demo patient for access testing.');
  insert into public.documents (id, episode_id, patient_id, title, source_language, authored_by)
  values (c_doc_s, c_episode_s, p_second_patient, 'Discharge instructions', 'en', p_chen);
  insert into public.document_sections (id, document_id, patient_id, position, kind, title, body, care_assignment_id)
  values (c_sec_followup_s, c_doc_s, p_second_patient, 0, 'follow-up', 'Follow-up appointment',
          'See Dr. Sarah Chen within 10 days of leaving hospital.', c_assign_s);

  -- Two future slots with Dr. Chen: 10:30 four days out and 14:00 five days out, Toronto time.
  insert into public.appointment_slots (id, clinician_id, starts_at, duration_minutes, time_zone) values
  (c_slot_1, p_chen, v_slot_1_at, 30, c_tz),
  (c_slot_2, p_chen, v_slot_2_at, 30, c_tz);

  return jsonb_build_object(
    'margaret', p_margaret, 'drChen', p_chen, 'secondPatient', p_second_patient,
    'documentId', c_doc_m, 'followUpSectionId', c_sec_followup,
    'secondPatientDocumentId', c_doc_s, 'secondPatientSectionId', c_sec_followup_s,
    'slotIds', jsonb_build_array(c_slot_1, c_slot_2)
  );
end $$;

revoke all on function public.seed_demo(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.seed_demo(uuid, uuid, uuid) to service_role;
