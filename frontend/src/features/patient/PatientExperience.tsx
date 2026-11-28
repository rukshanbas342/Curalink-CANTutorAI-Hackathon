// Patient app shell: header, navigation, interface language, Voice OS, and the state shared
// between patient pages (saved doctors, spoken languages, appointments, open document).
//
// The props are unchanged from before, so src/App.tsx needs no edits to use this version.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LanguageSelector } from "../../components/accessibility/LanguageSelector";
import { AccountMenu } from "../../components/auth/AccountMenu";
import { Icon } from "../../components/Icon";
import { CuraLinkLogo } from "../../components/CuraLinkLogo";
import { button } from "../../components/ui";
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
import { findDoctorByName, type DirectoryDoctor } from "../../lib/doctorDirectory";
import { demoDocumentService, type DocumentService } from "../../lib/documentService";
import { useAccessibilitySettings } from "../../lib/accessibilitySettings";
import { usePersistentState } from "../../lib/usePersistentState";
import {
  VOICE_LANGUAGES,
  isVoiceLanguage,
  translateVoice,
  voiceLanguageName,
  voiceLocale,
  type VoiceLanguage,
} from "../../i18n/voiceLanguages";
import { supabase } from "../../lib/supabase";
import { createSupabaseAppointmentService } from "../../lib/supabaseAppointmentService";
import { stopVoiceOS, subscribeVoiceOS } from "../../lib/voice-os/bridge";
import { connectedVoiceOS, handledByVoiceOS, spokenLanguageOf } from "../../lib/voice-os/connected";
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
import { SettingsPage } from "./SettingsPage";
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
  /** Signed-in patient; replaces the demo role switch. */
  account?: { name: string; onSignOut: () => Promise<void> };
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
  account,
  voiceOS = connectedVoiceOS,
  appointmentService: injectedAppointmentService,
  documentService = demoDocumentService,
}: PatientExperienceProps) {
  const { t, language, setLanguage, nameOf } = useI18n();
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
  const [bookingRequest, setBookingRequest] = useState<{ doctorId: string; nonce: number } | null>(
    null,
  );
  const openBooking = (doctorId: string) => setBookingRequest({ doctorId, nonce: Date.now() });
  // Language spoken with the assistant. null = same as the interface.
  const [spokenChoice, setSpokenChoice] = useState<VoiceLanguage | null>(null);
  // Without an explicit choice, the assistant answers in the language the patient last spoke.
  const [detectedSpoken, setDetectedSpoken] = useState<VoiceLanguage | null>(null);
  const speaking: VoiceLanguage = spokenChoice ?? detectedSpoken ?? language;
  const [announcement, setAnnouncement] = useState("");

  // Ignore answers from a service that has since been replaced (sign-in or sign-out).
  const activeService = useRef(appointmentService);
  activeService.current = appointmentService;
  const refreshAppointments = useCallback(() => {
    const service = appointmentService;
    service.list().then(
      (list) => {
        if (activeService.current !== service) return;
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

  const display = useAccessibilitySettings();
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
    setSpokenChoice(null); // The assistant follows the new interface language again.
    setDetectedSpoken(null);
    setAnnouncement(translate(code)("lang.changed"));
  };

  const execute = useMemo(
    () =>
      createVoiceExecutor({
        language,
        speaking,
        setLanguage: changeLanguage,
        setSpeaking: (code) => setSpokenChoice(code),
        navigate,
        openDocument,
        closeDocument: () => setDocumentRequest(null),
        currentDocumentId: view === "documents" ? documentRequest?.id : undefined,
        setSpokenLanguages,
        openBooking,
        appointments,
        documents: documentService,
        close: () => setVoiceOpen(false),
      }),
    // The executor reads the latest app state; rebuild it when that state changes.
    [language, speaking, view, documentRequest?.id, appointments, documentService],
  );
  const voiceContext = useMemo(
    () => ({ language, speaking, speakingChosen: spokenChoice ?? undefined }),
    [language, speaking, spokenChoice],
  );
  const assistant = useVoiceAssistant({
    adapter: voiceOS,
    context: voiceContext,
    recognitionLocale: voiceLocale(speaking),
    execute: (intent) => {
      // Answer in the language just spoken, unless the patient chose one ("Speak in Tamil").
      const spoken = spokenLanguageOf(intent);
      const language =
        !spokenChoice && spoken && spoken !== speaking && intent.type !== "set_speaking_language"
          ? spoken
          : undefined;
      if (language) setDetectedSpoken(language);
      return handledByVoiceOS(intent)
        ? execute.describe(intent, { language })
        : execute(intent, { language });
    },
  });
  // Opened by the VoiceOS app (voiceos-integration/website.ts): go where it asked, label it,
  // then clean the address bar. VoiceOS reads aloud itself; browsers block sound in a new tab.
  const [voiceOSRequest, setVoiceOSRequest] = useState<string | null>(null);
  const [voiceOSDocument, setVoiceOSDocument] = useState<Omit<DocumentRequest, "nonce"> | null>(
    null,
  );
  const [voiceOSLive, setVoiceOSLive] = useState(false);
  const applyVoiceOS = (p: URLSearchParams) => {
    const ui = p.get("ui");
    if (ui && isInterfaceLanguage(ui)) changeLanguage(ui);
    const speak = p.get("speak");
    if (speak && isVoiceLanguage(speak)) setSpokenChoice(speak);
    const langs = p.get("langs");
    if (langs) setSpokenLanguages(langs.split(",").filter(Boolean));
    const view = p.get("view");
    const doc = p.get("doc");
    if (view === "documents" && doc) {
      const request = {
        id: doc,
        language: p.get("lang") || language,
        section: p.get("section") || undefined,
      };
      openDocument(request);
      setVoiceOSDocument(request);
    } else if (view === "documents") navigate("documents");
    else if (view === "appointments")
      navigate("appointments", p.get("tab") === "find" || p.get("doctor") ? "find" : "mine");
    const named = findDoctorByName(p.get("doctor") ?? undefined);
    if (named) {
      openBooking(named.id);
      setVoiceOpen(false);
    }
    setVoiceOSRequest(p.get("q") ?? "");
    if (view === "documents") setVoiceOpen(false); // let the patient follow the text
  };
  const applyVoiceOSRef = useRef(applyVoiceOS);
  applyVoiceOSRef.current = applyVoiceOS;
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("voiceos") === "1") {
      applyVoiceOS(p);
      window.history.replaceState(null, "", window.location.pathname);
    }
    // Live link to the VoiceOS app: requests spoken to VoiceOS (or sent from this panel) move
    // this tab instead of opening new ones.
    return subscribeVoiceOS((params) => {
      setVoiceOSLive(true);
      applyVoiceOSRef.current(params);
    });
  }, []);

  // Changing the spoken language re-translates the conversation so far.
  useEffect(() => assistant.retranslate(speaking), [speaking]);
  const closeVoice = () => {
    assistant.reset();
    setVoiceOpen(false);
  };

  return (
    <div
      {...display.rootAttributes}
      className="curalink-patient min-h-screen bg-white text-[#233b35] font-sans overflow-x-hidden"
    >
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
            <button
              type="button"
              onClick={() => navigate("settings")}
              aria-current={view === "settings" ? "page" : undefined}
              aria-label={t("nav.settings")}
              title={t("nav.settings")}
              className={`${button} border ${view === "settings" ? "border-teal-700 bg-teal-50 text-teal-900" : "border-slate-200 bg-white text-slate-700 hover:border-teal-600"}`}
            >
              <Icon name="settings" />
              <span aria-hidden="true" className="hidden sm:inline">
                {t("nav.settings")}
              </span>
            </button>
            {account ? (
              <AccountMenu
                name={account.name}
                roleLabel={t("role.patient")}
                signOutLabel={t("account.signOut")}
                onSignOut={account.onSignOut}
              />
            ) : (
              <>
                <RoleSwitch
                  role="Patient"
                  onChange={onRoleChange}
                  labels={{
                    group: t("role.group"),
                    Doctor: t("role.doctor"),
                    Patient: t("role.patient"),
                  }}
                />
              </>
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
        {voiceOSRequest !== null && (
          <div
            role="status"
            className="mb-4 flex items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900"
          >
            <Icon name="voice" />
            <p className="flex-1">
              <span className="font-semibold">{t("voice.viaVoiceOS")}</span>
              {voiceOSRequest && <> · “{voiceOSRequest}”</>}
            </p>
            {voiceOSLive && (
              <button
                type="button"
                onClick={stopVoiceOS}
                className="flex items-center gap-1 rounded-lg border border-teal-300 bg-white px-3 py-1.5 font-semibold text-teal-900 hover:bg-teal-100"
              >
                <Icon name="stop" />
                {t("reader.stop")}
              </button>
            )}
            {voiceOSDocument && !voiceOSLive && (
              <button
                type="button"
                onClick={() => openDocument({ ...voiceOSDocument, autoplay: true })}
                className="flex items-center gap-1 rounded-lg bg-teal-800 px-3 py-1.5 font-semibold text-white hover:bg-teal-700"
              >
                <Icon name="play" />
                {t("voice.readHere")}
              </button>
            )}
            <button
              type="button"
              onClick={() => setVoiceOSRequest(null)}
              aria-label={t("voice.close")}
              className="rounded-lg px-2 hover:bg-teal-100"
            >
              <Icon name="close" />
            </button>
          </div>
        )}
        <h1 className="text-2xl font-semibold tracking-tight mb-4">
          {t("app.greeting", { name: account?.name.split(" ")[0] || "Margaret" })}
          <span className="text-teal-700">.</span>
        </h1>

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
            bookingRequest={bookingRequest}
            account={
              demoAccount.available
                ? {
                    name: demoAccount.account?.name ?? null,
                    onSignIn: () => demoAccount.openSignIn("patient"),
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

        {view === "settings" && (
          <SettingsPage
            settings={display.settings}
            onChange={display.update}
            onReset={display.reset}
            onLanguageChange={changeLanguage}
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
        examples={(
          ["voice.example1", "voice.example2", "voice.example3", "voice.example4"] as const
        ).map((key) => translateVoice(speaking)(key))}
        errorHelp={
          assistant.state === "error" &&
          assistant.error &&
          assistant.error !== "permission-denied" &&
          assistant.error !== "unsupported"
            ? t(`voice.error.${assistant.error}`, {
                language: voiceLanguageName(speaking),
              })
            : undefined
        }
        speakLanguage={speaking}
        speakOptions={[...new Set([...VOICE_LANGUAGES, speaking])].map((code) => ({
          code,
          label: voiceLanguageName(code),
        }))}
        onSpeakLanguageChange={(code) => {
          assistant.reset();
          setSpokenChoice(code as VoiceLanguage);
        }}
        labels={voiceAssistantLabels(t)}
      />
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
