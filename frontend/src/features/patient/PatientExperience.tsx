// Patient app shell: header, navigation, interface language, Voice OS, and the state shared
// between patient pages (saved doctors, spoken languages, appointments, open document).
//
// The props are unchanged from before, so src/App.tsx needs no edits to use this version.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LanguageSelector } from "../../components/accessibility/LanguageSelector";
import { CuraLinkLogo } from "../../components/CuraLinkLogo";
import { RoleSwitch } from "../../components/RoleSwitch";
import { VoiceAssistant } from "../../components/voice-os/VoiceAssistant";
import { VoiceAssistantButton } from "../../components/voice-os/VoiceAssistantButton";
import { I18nProvider, translate, useI18n } from "../../i18n/I18nProvider";
import {
  INTERFACE_LANGUAGE_CODES,
  INTERFACE_LANGUAGES,
  isInterfaceLanguage,
} from "../../i18n/languages";
import {
  demoAppointmentService,
  nextAppointment,
  type Appointment,
  type AppointmentService,
} from "../../lib/appointmentService";
import { useDemoAccount } from "../../lib/demoAccount";
import { decidedSince, snapshot, type StatusSnapshot } from "../../lib/appointmentUpdates";
import { useLiveRefresh } from "../../lib/useLiveRefresh";
import type { DirectoryDoctor } from "../../lib/doctorDirectory";
import { demoDocumentService, type DocumentService } from "../../lib/documentService";
import { usePersistentState } from "../../lib/usePersistentState";
import { supabase } from "../../lib/supabase";
import { createSupabaseAppointmentService } from "../../lib/supabaseAppointmentService";
import { onDeviceVoiceOS } from "../../lib/voice-os/intents";
import type { VoiceOSAdapter } from "../../lib/voice-os/types";
import { useVoiceAssistant } from "../../lib/voice-os/useVoiceAssistant";
import type { Role } from "../../types";
import { AppointmentsPage, type DoctorFiltersState } from "./AppointmentsPage";
import { CarePlanPage } from "./CarePlanPage";
import { CheckInPage } from "./CheckInPage";
import { DocumentsPage } from "./DocumentsPage";
import { HomePage } from "./HomePage";
import { voiceAssistantLabels } from "./labels";
import { MedicationsPage } from "./MedicationsPage";
import {
  NAV_ITEMS,
  type AppointmentTab,
  type DocumentRequest,
  type PatientView,
} from "./navigation";
import { createVoiceExecutor } from "./voiceCommands";

export type PatientExperienceProps = {
  taken: boolean;
  onMedication: () => void;
  onCheckIn: (concern: boolean) => void;
  onRoleChange: (role: Role) => void;
  reviewed: boolean;
  /** Integrations: default to on-device/demo implementations. Engineer 3 can pass real ones. */
  voiceOS?: VoiceOSAdapter;
  appointmentService?: AppointmentService;
  documentService?: DocumentService;
};

export function PatientExperience(props: PatientExperienceProps) {
  return (
    <I18nProvider>
      <PatientApp {...props} />
    </I18nProvider>
  );
}

function PatientApp({
  taken,
  onMedication,
  onCheckIn,
  onRoleChange,
  reviewed,
  voiceOS = onDeviceVoiceOS,
  appointmentService: injectedAppointmentService,
  documentService = demoDocumentService,
}: PatientExperienceProps) {
  const { t, language, setLanguage, locale, nameOf } = useI18n();
  // Signed in as a demo patient: appointments come from Supabase. Otherwise the local demo.
  const demoAccount = useDemoAccount();
  const patientAccount = demoAccount.account?.role === "patient" ? demoAccount.account : null;
  const requestLanguage = useRef<() => string>(() => "en");
  requestLanguage.current = () =>
    ["en", "fr", "ta"].includes(language) ? language : (patientAccount?.preferredLanguage ?? "en");
  const appointmentService = useMemo(
    () =>
      injectedAppointmentService ??
      (patientAccount && supabase
        ? createSupabaseAppointmentService(supabase, {
            language: () => requestLanguage.current(),
          })
        : demoAppointmentService),
    [injectedAppointmentService, patientAccount?.id],
  );
  const [view, setView] = useState<PatientView>("home");
  const [apptTab, setApptTab] = useState<AppointmentTab>("mine");
  const [submitted, setSubmitted] = useState(false);
  const [checkInKey, setCheckInKey] = useState(0);
  const [documentRequest, setDocumentRequest] = useState<DocumentRequest | null>(null);
  const [savedIds, setSavedIds] = usePersistentState<string[]>("curalink-saved-doctors", []);
  const [spokenLanguages, setSpokenLanguages] = usePersistentState<string[]>(
    "curalink-spoken-languages",
    [],
  );
  const [filters, setFilters] = useState<DoctorFiltersState>({ text: "", specialties: [] });
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [appointmentsError, setAppointmentsError] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  // Requests a clinician decided since the patient last looked (shown as a banner).
  const [updates, setUpdates] = useState<Appointment[]>([]);
  const knownStatus = useRef<StatusSnapshot | null>(null);

  // Ignore answers from a service that has since been replaced (sign-in or sign-out).
  const activeService = useRef(appointmentService);
  activeService.current = appointmentService;
  useEffect(() => {
    knownStatus.current = null; // New account or service: don't announce its existing history.
    setUpdates([]);
  }, [appointmentService]);
  const refreshAppointments = useCallback(() => {
    const service = appointmentService;
    service.list().then(
      (list) => {
        if (activeService.current !== service) return;
        const decided = decidedSince(knownStatus.current, list);
        if (decided.length)
          setUpdates((u) => [...decided, ...u.filter((x) => !decided.some((d) => d.id === x.id))]);
        knownStatus.current = snapshot(list);
        setAppointments(list);
        setAppointmentsError(false);
      },
      () => {
        if (activeService.current !== service) return;
        setAppointments([]);
        setAppointmentsError(true);
      },
    );
  }, [appointmentService]);
  useEffect(refreshAppointments, [refreshAppointments]);
  // Requests can also arrive by voice, so reload whenever Appointments is opened.
  useEffect(() => {
    if (view === "appointments" && appointmentService.connected) refreshAppointments();
  }, [view]);
  // Clinician decisions arrive from another device: keep the clinic's answers fresh.
  useLiveRefresh(refreshAppointments, { enabled: !!appointmentService.connected });
  useEffect(() => {
    const latest = updates[0];
    if (latest)
      setAnnouncement(
        t("update.announce", { clinician: latest.clinician, status: t(`status.${latest.status}`) }),
      );
  }, [updates]);

  // Save the interface language on the signed-in patient's profile (the backend stores
  // en, fr and ta; other interface languages stay a preference of this browser).
  const savedLanguage = useRef<string | null>(null);
  useEffect(() => {
    savedLanguage.current = patientAccount?.preferredLanguage ?? null;
  }, [patientAccount?.id]);
  useEffect(() => {
    if (!supabase || !patientAccount || !["en", "fr", "ta"].includes(language)) return;
    if (savedLanguage.current === language) return;
    void supabase
      .from("profiles")
      .update({ preferred_language: language })
      .eq("id", patientAccount.id)
      .then(({ error }) => {
        if (!error) savedLanguage.current = language;
      });
  }, [language, patientAccount?.id]);

  const navigate = (next: PatientView, tab?: AppointmentTab) => {
    if (tab) setApptTab(tab);
    setView(next);
    window.scrollTo?.({ top: 0 });
  };
  const startCheckin = () => {
    setCheckInKey((k) => k + 1);
    navigate("checkin");
  };
  const openDocument = (request: Omit<DocumentRequest, "nonce">) => {
    setDocumentRequest({ ...request, nonce: Date.now() });
    navigate("documents");
  };
  const openLatest = (id: string) => openDocument({ id, language });
  const toggleSave = (doctor: DirectoryDoctor) => {
    const saved = savedIds.includes(doctor.id);
    setSavedIds(saved ? savedIds.filter((id) => id !== doctor.id) : [...savedIds, doctor.id]);
    setAnnouncement(t(saved ? "saved.removed" : "saved.added", { name: doctor.name }));
  };
  const changeLanguage = (code: string) => {
    if (!isInterfaceLanguage(code)) return;
    setLanguage(code);
    setAnnouncement(translate(code)("lang.changed"));
  };

  const execute = useMemo(
    () =>
      createVoiceExecutor({
        language,
        setLanguage: changeLanguage,
        navigate,
        openDocument,
        closeDocument: () => setDocumentRequest(null),
        currentDocumentId: view === "documents" ? documentRequest?.id : undefined,
        setSpokenLanguages,
        appointments,
        documents: documentService,
        close: () => setVoiceOpen(false),
      }),
    // The executor reads the latest app state; rebuild it when that state changes.
    [language, view, documentRequest?.id, appointments, documentService],
  );
  const voiceContext = useMemo(() => ({ language }), [language]);
  const assistant = useVoiceAssistant({
    adapter: voiceOS,
    context: voiceContext,
    recognitionLocale: locale,
    execute,
  });
  const closeVoice = () => {
    assistant.reset();
    setVoiceOpen(false);
  };

  return (
    <div className="min-h-screen bg-white text-[#233b35] font-sans overflow-x-hidden">
      <a
        href="#patient-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-teal-900 focus:px-4 focus:py-2 focus:text-white"
      >
        {t("app.skip")}
      </a>
      <header className="bg-white border-b border-[#e2e8e4] sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 md:px-6 pt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
          <button
            aria-label={t("app.home")}
            onClick={() => navigate("home")}
            className="rounded-lg cursor-pointer"
          >
            <CuraLinkLogo />
          </button>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            <LanguageSelector
              value={language}
              label={t("lang.label")}
              onChange={changeLanguage}
              options={INTERFACE_LANGUAGE_CODES.map((code) => ({
                code,
                nativeName: INTERFACE_LANGUAGES[code].nativeName,
                localizedName: code === language ? undefined : nameOf(code),
              }))}
            />
            {/* The view switch is a fictional-demo tool only: hidden for a signed-in account. */}
            {!demoAccount.account && (
              <RoleSwitch
                role="Patient"
                onChange={onRoleChange}
                labels={{
                  group: t("role.group"),
                  Doctor: t("role.doctor"),
                  Patient: t("role.patient"),
                  demo: t("role.demoBadge"),
                }}
              />
            )}
          </div>
        </div>
        <nav
          aria-label={t("nav.label")}
          className="max-w-5xl mx-auto px-2 md:px-4 mt-2 overflow-x-auto"
        >
          <ul className="flex min-w-max">
            {NAV_ITEMS.map((item) => {
              const current = view === item.view || (view === "checkin" && item.view === "home");
              return (
                <li key={item.view}>
                  <button
                    aria-current={current ? "page" : undefined}
                    onClick={() => {
                      if (item.view === "documents") setDocumentRequest(null);
                      navigate(item.view);
                    }}
                    className={`min-h-12 px-3 md:px-4 text-sm font-medium border-b-2 whitespace-nowrap cursor-pointer ${current ? "border-teal-700 text-teal-900" : "border-transparent text-slate-600 hover:text-slate-900"}`}
                  >
                    {t(item.label)}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>

      <main
        id="patient-main"
        tabIndex={-1}
        className="max-w-5xl mx-auto px-4 py-5 md:p-6 pb-28 outline-none"
      >
        <h1 className="text-2xl font-semibold tracking-tight mb-4">
          {t("app.greeting", { name: patientAccount?.name.split(" ")[0] || "Margaret" })}
          <span className="text-teal-700">.</span>
        </h1>
        {updates.length > 0 && (
          <section
            aria-labelledby="appointment-updates"
            className="mb-4 rounded-xl border border-teal-200 bg-[#edf8f4] p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id="appointment-updates" className="font-semibold text-teal-900">
                {t("update.title")}
              </h2>
              <button
                onClick={() => setUpdates([])}
                className="min-h-11 px-3 rounded-lg text-sm text-teal-900 hover:bg-white cursor-pointer"
              >
                {t("common.close")}
              </button>
            </div>
            <ul className="mt-1 space-y-2">
              {updates.map((a) => (
                <li key={a.id} className="text-sm leading-6">
                  <span className="font-medium">
                    {a.clinician} · {t(`status.${a.status}`)}
                  </span>
                  <span className="block text-slate-700">{t(`status.${a.status}Message`)}</span>
                </li>
              ))}
            </ul>
            <button
              onClick={() => {
                setUpdates([]);
                navigate("appointments", "mine");
              }}
              className="mt-2 min-h-11 px-3 rounded-lg text-sm font-medium text-teal-900 underline cursor-pointer"
            >
              {t("update.view")}
            </button>
          </section>
        )}

        {view === "home" && (
          <HomePage
            taken={taken}
            submitted={submitted}
            reviewed={reviewed}
            next={nextAppointment(appointments)}
            onNavigate={(v) => {
              if (v === "documents") setDocumentRequest(null);
              navigate(v);
            }}
            onStartCheckin={startCheckin}
            onOpenVoice={() => setVoiceOpen(true)}
            onFindDoctor={() => navigate("appointments", "find")}
          />
        )}
        {view === "appointments" && (
          <AppointmentsPage
            tab={apptTab}
            onTabChange={setApptTab}
            service={appointmentService}
            appointments={appointments}
            onAppointmentsChange={setAppointments}
            savedIds={savedIds}
            onToggleSave={toggleSave}
            spokenLanguages={spokenLanguages}
            onSpokenLanguagesChange={setSpokenLanguages}
            filters={filters}
            onFiltersChange={setFilters}
            loadError={appointmentsError}
            onRefresh={refreshAppointments}
            account={
              demoAccount.available
                ? {
                    name: demoAccount.account?.name ?? null,
                    isClinician: demoAccount.account?.role === "clinician",
                    signIn: demoAccount.signIn,
                    signOut: demoAccount.signOut,
                  }
                : undefined
            }
          />
        )}
        {view === "medications" && (
          <MedicationsPage
            taken={taken}
            onMedication={onMedication}
            onListen={() => openLatest("medication-instructions")}
          />
        )}
        {view === "carePlan" && (
          <CarePlanPage
            onStartCheckin={startCheckin}
            onListen={() => openLatest("discharge-summary")}
            onFindDoctor={() => navigate("appointments", "find")}
          />
        )}
        {view === "documents" && (
          <DocumentsPage
            service={documentService}
            request={documentRequest}
            onRequest={setDocumentRequest}
          />
        )}
        {view === "checkin" && (
          <CheckInPage
            key={checkInKey}
            taken={taken}
            onMedication={onMedication}
            onCheckIn={onCheckIn}
            onSubmitted={() => setSubmitted(true)}
            onBack={() => navigate("home")}
          />
        )}

        <p className="text-xs text-slate-500 mt-8">{t("common.emergency")}</p>
      </main>

      <VoiceAssistantButton
        label={t("voice.open")}
        expanded={voiceOpen}
        onClick={() => setVoiceOpen(true)}
      />
      <VoiceAssistant
        open={voiceOpen}
        onClose={closeVoice}
        state={assistant.state}
        transcript={assistant.transcript}
        onTranscriptChange={assistant.setTranscript}
        turns={assistant.turns}
        speaking={assistant.speaking}
        speakReplies={assistant.speakReplies}
        onSpeakRepliesChange={assistant.setSpeakReplies}
        onStart={assistant.startListening}
        onStop={assistant.stopListening}
        onSubmit={assistant.submit}
        onRetry={assistant.retry}
        onRepeat={assistant.repeatReply}
        onStopSpeaking={assistant.stopSpeaking}
        examples={[
          t("voice.example1"),
          t("voice.example2"),
          t("voice.example3"),
          t("voice.example4"),
        ]}
        uiLanguage={language}
        labels={voiceAssistantLabels(t)}
      />
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
