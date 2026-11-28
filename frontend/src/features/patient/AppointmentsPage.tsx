// Appointments: my requests, doctor search (name / specialty / language), and saved doctors.
// Replaces the old FindCare screen and the standalone "Doctors" navigation item.
import { useState } from "react";
import { AppointmentConfirmation } from "../../components/appointments/AppointmentConfirmation";
import { DemoSignIn } from "../../components/auth/DemoSignIn";
import { DoctorCard } from "../../components/doctors/DoctorCard";
import { DoctorFilters, type FilterChip } from "../../components/doctors/DoctorFilters";
import { DoctorSearch } from "../../components/doctors/DoctorSearch";
import { SavedDoctors } from "../../components/doctors/SavedDoctors";
import { Icon } from "../../components/Icon";
import { button, panel } from "../../components/ui";
import { useI18n } from "../../i18n/I18nProvider";
import { findSpokenLanguage, formatList } from "../../i18n/languages";
import {
  formatAppointment,
  type Appointment,
  type AppointmentService,
} from "../../lib/appointmentService";
import {
  directory,
  directorySpecialties,
  filterableLanguages,
  searchDoctors,
  type DirectoryDoctor,
} from "../../lib/doctorDirectory";
import { BookingDialog } from "./BookingDialog";
import {
  confirmationLabels,
  doctorCardLabels,
  doctorFilterLabels,
  statusLabel,
  statusMessage,
} from "./labels";
import type { AppointmentTab } from "./navigation";

export type DoctorFiltersState = { text: string; specialties: string[] };

/** Demo account controls; omitted when Supabase is not configured. */
export type AppointmentsAccount = {
  name: string | null;
  isClinician: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
};

export function AppointmentsPage({
  tab,
  onTabChange,
  service,
  appointments,
  onAppointmentsChange,
  savedIds,
  onToggleSave,
  spokenLanguages,
  onSpokenLanguagesChange,
  filters,
  onFiltersChange,
  account,
  loadError = false,
  onRefresh,
}: {
  tab: AppointmentTab;
  onTabChange: (tab: AppointmentTab) => void;
  service: AppointmentService;
  appointments: Appointment[];
  onAppointmentsChange: (list: Appointment[]) => void;
  savedIds: string[];
  onToggleSave: (doctor: DirectoryDoctor) => void;
  /** The patient's spoken languages; used as the doctor language filter. */
  spokenLanguages: string[];
  onSpokenLanguagesChange: (codes: string[]) => void;
  filters: DoctorFiltersState;
  onFiltersChange: (filters: DoctorFiltersState) => void;
  account?: AppointmentsAccount;
  loadError?: boolean;
  onRefresh?: () => void;
}) {
  const { t, language, locale, nameOf } = useI18n();
  const [booking, setBooking] = useState<{ doctor: DirectoryDoctor; replacing?: string } | null>(
    null,
  );

  const list = (codes: string[]) => formatList(codes.map(nameOf), locale);
  const results = searchDoctors(
    directory,
    { text: filters.text, specialties: filters.specialties, languages: spokenLanguages },
    { t, nameOf, uiLanguage: language },
  );
  const card = (doctor: DirectoryDoctor) => (
    <DoctorCard
      key={doctor.id}
      name={doctor.name}
      specialty={t(doctor.specialtyKey)}
      languages={t("doctors.speaks", { languages: list(doctor.languageCodes) })}
      image={doctor.image}
      speaksPatientLanguage={doctor.languageCodes.some((c) => spokenLanguages.includes(c))}
      saved={savedIds.includes(doctor.id)}
      onToggleSave={() => onToggleSave(doctor)}
      onViewAvailability={() => setBooking({ doctor })}
      labels={doctorCardLabels(t, doctor.name)}
    />
  );
  const chips: FilterChip[] = [
    ...filters.specialties.map((s) => ({
      key: `s-${s}`,
      label: t(directory.find((d) => d.specialty === s)!.specialtyKey),
      onRemove: () =>
        onFiltersChange({ ...filters, specialties: filters.specialties.filter((x) => x !== s) }),
    })),
    ...spokenLanguages.map((code) => ({
      key: `l-${code}`,
      label: findSpokenLanguage(code)?.nativeName ?? code,
      lang: code,
      onRemove: () => onSpokenLanguagesChange(spokenLanguages.filter((c) => c !== code)),
    })),
  ];
  const sorted = [...appointments].sort((a, b) => {
    const active = (x: Appointment) =>
      x.status === "requested" || x.status === "confirmed" ? 0 : 1;
    return active(a) - active(b) || a.startsAt.localeCompare(b.startsAt);
  });
  const tabs: { id: AppointmentTab; label: string; count?: number }[] = [
    { id: "mine", label: t("appt.tabMine") },
    { id: "find", label: t("appt.tabFind") },
    { id: "saved", label: t("appt.tabSaved"), count: savedIds.length },
  ];

  return (
    <section>
      <nav aria-label={t("appt.sections")} className="mb-5 -mx-1 overflow-x-auto">
        <ul className="flex gap-1 px-1 min-w-max border-b border-slate-200">
          {tabs.map((item) => (
            <li key={item.id}>
              <button
                aria-current={tab === item.id ? "page" : undefined}
                onClick={() => onTabChange(item.id)}
                className={`min-h-12 px-4 text-sm font-medium border-b-2 -mb-px whitespace-nowrap cursor-pointer ${tab === item.id ? "border-teal-700 text-teal-900" : "border-transparent text-slate-600 hover:text-slate-900"}`}
              >
                {item.id === "saved" && (
                  <Icon
                    name="heart"
                    filled={!!item.count}
                    className="inline !w-4 !h-4 mr-1.5 -mt-0.5 text-rose-600"
                  />
                )}
                {item.label}
                {item.count !== undefined && (
                  <span className="ml-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                    {item.count}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {tab === "mine" && (
        <div className="space-y-4">
          {account && (
            <DemoSignIn
              accountName={account.name}
              emailPlaceholder="margaret@demo.curalink.test"
              onSignIn={account.signIn}
              onSignOut={account.signOut}
              labels={{
                title: t("account.title"),
                intro: t("account.intro"),
                email: t("account.email"),
                password: t("account.password"),
                signIn: t("account.signIn"),
                signingIn: t("account.signingIn"),
                signOut: t("account.signOut"),
                signedIn: t("account.signedIn", { name: account.name ?? "" }),
                error: t("account.error"),
              }}
            >
              {account.isClinician && (
                <p className="mt-3 text-sm text-amber-800">{t("account.notPatient")}</p>
              )}
            </DemoSignIn>
          )}
          <div className="flex flex-wrap justify-between gap-3 items-center">
            <h2 className="text-xl font-semibold">{t("appt.title")}</h2>
            <div className="flex flex-wrap gap-2">
              {service.connected && onRefresh && (
                <button onClick={onRefresh} className={`${button} border border-slate-300`}>
                  {t("appt.refresh")}
                </button>
              )}
              <button
                onClick={() => onTabChange("find")}
                className={`${button} bg-teal-700 text-white`}
              >
                <Icon name="plus" />
                {t("appt.findCta")}
              </button>
            </div>
          </div>
          <p
            className={`text-sm rounded-lg px-3 py-2 ${service.connected ? "bg-teal-50 text-teal-900" : "bg-amber-50 text-amber-900"}`}
          >
            {t(service.connected ? "appt.liveNotice" : "appt.demoNotice")}
          </p>
          {loadError && (
            <p role="alert" className="text-sm text-rose-700">
              {t("appt.loadError")}
            </p>
          )}
          {sorted.length ? (
            sorted.map((a) => {
              const when = formatAppointment(a, locale);
              const doctor = directory.find((d) => d.id === a.doctorId);
              return (
                <AppointmentConfirmation
                  key={a.id}
                  clinician={a.clinician}
                  clinic={a.clinic}
                  location={a.location}
                  date={when.date}
                  time={when.time}
                  timeZone={when.timeZone}
                  status={a.status}
                  statusLabel={statusLabel(t, a.status)}
                  statusMessage={statusMessage(t, a.status)}
                  labels={{ ...confirmationLabels(t), title: a.clinician }}
                  // Connected clinic: one active request per follow-up, so cancel, then book again.
                  onChange={
                    doctor && !service.connected
                      ? () => setBooking({ doctor, replacing: a.id })
                      : undefined
                  }
                  onCancel={async () => {
                    const cancelled = await service.cancel(a.id);
                    onAppointmentsChange(appointments.map((x) => (x.id === a.id ? cancelled : x)));
                  }}
                />
              );
            })
          ) : (
            <div className={`${panel} text-center py-12 px-6`}>
              <Icon name="calendar" className="!w-9 !h-9 mx-auto text-teal-700" />
              <h3 className="font-semibold mt-4">{t("appt.none")}</h3>
              <p className="text-sm text-slate-600 mt-2">{t("appt.noneText")}</p>
            </div>
          )}
        </div>
      )}

      {tab === "find" && (
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[17rem_1fr] lg:grid-rows-[auto_1fr] lg:items-start">
          <div className="lg:col-start-2 lg:row-start-1">
            <h2 className="text-xl font-semibold mb-3">{t("doctors.title")}</h2>
            <DoctorSearch
              value={filters.text}
              onChange={(text) => onFiltersChange({ ...filters, text })}
              label={t("doctors.searchLabel")}
              placeholder={t("doctors.searchPlaceholder")}
              clearLabel={t("doctors.clearSearch")}
            />
          </div>
          <div className="flex flex-wrap gap-2 lg:col-start-1 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-4">
            <DoctorFilters
              specialties={directorySpecialties.map((s) => ({
                value: s,
                label: t(directory.find((d) => d.specialty === s)!.specialtyKey),
              }))}
              selectedSpecialties={filters.specialties}
              onSpecialtiesChange={(specialties) => onFiltersChange({ ...filters, specialties })}
              languages={filterableLanguages.map((code) => ({
                code,
                nativeName: findSpokenLanguage(code)?.nativeName ?? code,
                localizedName: nameOf(code),
              }))}
              selectedLanguages={spokenLanguages}
              onLanguagesChange={onSpokenLanguagesChange}
              onClearAll={() => {
                onFiltersChange({ text: filters.text, specialties: [] });
                onSpokenLanguagesChange([]);
              }}
              chips={chips}
              labels={doctorFilterLabels(t, chips.length)}
            />
          </div>
          <div className="lg:col-start-2">
            <p role="status" aria-live="polite" className="text-sm text-slate-600 mb-3">
              {t("doctors.results", { count: results.length })}
            </p>
            {results.length ? (
              <div className="grid gap-4 md:grid-cols-2">{results.map(card)}</div>
            ) : (
              <div className={`${panel} p-8 text-center`}>
                <Icon name="search" className="!w-8 !h-8 mx-auto text-slate-400" />
                <h3 className="font-semibold mt-3">{t("doctors.noResults")}</h3>
                <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
                  {t("doctors.noResultsHelp")}
                </p>
                {chips.length > 0 && (
                  <button
                    onClick={() => {
                      onFiltersChange({ text: "", specialties: [] });
                      onSpokenLanguagesChange([]);
                    }}
                    className={`${button} border border-slate-300 mt-4`}
                  >
                    {t("doctors.clearAll")}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "saved" && (
        <SavedDoctors
          count={savedIds.length}
          labels={{
            title: t("saved.title"),
            emptyTitle: t("saved.empty"),
            emptyText: t("saved.emptyText"),
            browse: t("saved.browse"),
          }}
          onBrowse={() => onTabChange("find")}
        >
          {directory.filter((d) => savedIds.includes(d.id)).map(card)}
        </SavedDoctors>
      )}

      {booking && (
        <BookingDialog
          doctor={booking.doctor}
          service={service}
          onClose={() => setBooking(null)}
          onBooked={async (saved) => {
            let next = [saved, ...appointments.filter((a) => a.id !== saved.id)];
            if (booking.replacing && booking.replacing !== saved.id) {
              const cancelled = await service.cancel(booking.replacing);
              next = next.map((a) => (a.id === cancelled.id ? cancelled : a));
            }
            onAppointmentsChange(next);
          }}
          onViewAppointments={() => {
            setBooking(null);
            onTabChange("mine");
          }}
        />
      )}
    </section>
  );
}
