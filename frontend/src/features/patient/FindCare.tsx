import { useState } from "react";
import { Icon } from "../../components/Icon";
import { Modal, button, panel } from "../../components/ui";
import { doctors, type Doctor } from "../../data/doctors";

function DoctorPortrait({ doctor, className = "" }: { doctor: Doctor; className?: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <span className={`flex items-center justify-center bg-[#d5eeea] text-teal-900 ${className}`}>
      <svg
        viewBox="0 0 80 80"
        className="w-full h-full"
        role="img"
        aria-label={`${doctor.name} portrait placeholder`}
      >
        <circle cx="40" cy="28" r="14" fill="#76b5aa" />
        <path d="M12 80V64a28 28 0 0 1 56 0v16" fill="#76b5aa" />
      </svg>
    </span>
  ) : (
    <img
      src={doctor.image}
      alt={`${doctor.name}, illustrative portrait`}
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}

export function FindCare({
  mode,
  onNavigate,
}: {
  mode: string;
  onNavigate: (tab: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState("All");
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [day, setDay] = useState(0);
  const [time, setTime] = useState("");
  const [appointment, setAppointment] = useState<{
    doctor: string;
    day: string;
    time: string;
  } | null>(() => {
    try {
      return JSON.parse(localStorage.getItem("curelink-appointment") || "null");
    } catch {
      return null;
    }
  });
  const dates = Array.from({ length: 5 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() + i + 1);
    return date.toLocaleDateString("en-CA", { weekday: "short", month: "short", day: "numeric" });
  });
  const filteredDoctors = doctors.filter(
    (d) =>
      (specialty === "All" || d.specialty === specialty) &&
      `${d.name} ${d.specialty}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <section className="mb-5">
      {mode === "Appointments" ? (
        <div className={`${panel} !rounded-2xl p-6`}>
          <div className="flex justify-between gap-3 items-center">
            <h2 className="text-xl font-semibold">Your appointments</h2>
            <button
              onClick={() => onNavigate("Doctors")}
              className={`${button} bg-teal-700 text-white`}
            >
              <Icon name="plus" />
              Find a doctor
            </button>
          </div>
          {appointment ? (
            <div className="mt-5 rounded-xl bg-[#e5f3ef] p-5">
              <span className="text-xs font-semibold text-teal-800">DEMO REQUEST · NOT BOOKED</span>
              <h3 className="text-lg font-semibold mt-2">{appointment.doctor}</h3>
              <p className="text-sm text-slate-600 mt-2">
                {appointment.day} · {appointment.time} · Maple Health
              </p>
              <p className="text-sm text-slate-600 mt-2">
                No clinic has received this request. Saved only in this browser.
              </p>
              <button
                onClick={() => {
                  setAppointment(null);
                  try {
                    localStorage.removeItem("curelink-appointment");
                  } catch {}
                }}
                className={`${button} bg-white border border-slate-200 mt-4`}
              >
                Cancel demo request
              </button>
            </div>
          ) : (
            <div className="text-center py-10">
              <Icon name="clock" className="!w-9 !h-9 mx-auto text-teal-700" />
              <h3 className="font-semibold mt-4">Make room for your health.</h3>
              <p className="text-sm text-slate-600 mt-2">
                No appointment requests yet. Find the right care to get started.
              </p>
            </div>
          )}
        </div>
      ) : (
        <>
          <div
            className={`flex items-center mb-3 ${mode === "Doctors" ? "justify-between" : "justify-end"}`}
          >
            {mode === "Doctors" && <h2 className="text-lg font-semibold">Find your doctor</h2>}
            {mode !== "Doctors" && (
              <button onClick={() => onNavigate("Doctors")} className={`${button} text-teal-800`}>
                See all doctors
                <Icon name="arrow" />
              </button>
            )}
          </div>
          {mode === "Doctors" && (
            <div className="flex flex-wrap gap-3 mb-4">
              <label className="flex gap-2 items-center bg-white border border-slate-200 px-3 rounded-xl flex-1 min-w-48">
                <Icon name="search" />
                <input
                  aria-label="Search doctors"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search doctor or specialty"
                  className="min-h-12 w-full outline-none text-sm"
                />
              </label>
              <select
                aria-label="Doctor specialty"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="min-h-12 rounded-xl bg-white border border-slate-200 px-3 text-sm"
              >
                {["All", "Family medicine", "Cardiology", "Internal medicine"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
          )}
          <div
            className={`grid gap-4 ${mode === "Doctors" ? "sm:grid-cols-2" : "lg:grid-cols-[1.3fr_1fr]"}`}
          >
            {(mode === "Doctors" ? filteredDoctors : doctors.slice(0, 1)).map((doctor, i) => (
              <article
                key={doctor.name}
                className={`rounded-2xl overflow-hidden border ${i === 0 ? "bg-[#d9f2ed] border-[#bce3d9]" : "bg-white border-slate-200"}`}
              >
                <div className="flex min-h-48">
                  <div className="p-5 flex-1 min-w-0">
                    <span className="text-xs font-semibold text-teal-900 bg-white rounded-full px-2.5 py-1">
                      DEMO PROVIDER
                    </span>
                    <p className="text-sm text-teal-900 mt-5">{doctor.specialty}</p>
                    <h3 className="text-xl font-semibold mt-1">{doctor.name}</h3>
                    <p className="text-sm text-slate-600 mt-2">{doctor.language}</p>
                    <button
                      onClick={() => {
                        setSelectedDoctor(doctor);
                        setTime("");
                      }}
                      className={`${button} bg-teal-700 text-white mt-4`}
                    >
                      View availability
                      <Icon name="arrow" className="!w-4 !h-4" />
                    </button>
                  </div>
                  <DoctorPortrait doctor={doctor} className="w-[35%] min-h-48" />
                </div>
              </article>
            ))}
            {mode !== "Doctors" && (
              <div className={`${panel} !rounded-2xl p-5`}>
                <div className="flex items-center gap-2 text-teal-800">
                  <Icon name="clock" />
                  <h3 className="font-semibold">Your next appointment</h3>
                </div>
                <h4 className="text-xl font-semibold mt-4">
                  {appointment?.doctor || "Let’s find the right care."}
                </h4>
                <p className="text-sm text-slate-600 leading-6 mt-2">
                  {appointment
                    ? `${appointment.day} · ${appointment.time} · Demo request only`
                    : "Choose a doctor and explore available times. Your health, on your schedule."}
                </p>
                <button
                  onClick={() => onNavigate(appointment ? "Appointments" : "Doctors")}
                  className={`${button} border border-teal-200 text-teal-900 mt-4 w-full justify-between`}
                >
                  {appointment ? "View request" : "Find a doctor"}
                  <Icon name="arrow" />
                </button>
              </div>
            )}
          </div>
          {mode === "Doctors" && !filteredDoctors.length && (
            <p className="p-6 text-sm text-slate-600">
              No doctors match. Try another name or specialty.
            </p>
          )}
        </>
      )}
      {selectedDoctor && (
        <Modal title="Choose a demo appointment" close={() => setSelectedDoctor(null)}>
          <div className="flex gap-4 items-center">
            <DoctorPortrait doctor={selectedDoctor} className="w-20 h-20 rounded-2xl" />
            <div>
              <h3 className="text-xl font-semibold">{selectedDoctor.name}</h3>
              <p className="text-sm text-slate-600 mt-1">
                {selectedDoctor.specialty} · Maple Health
              </p>
            </div>
          </div>
          <p className="text-sm text-slate-600 mt-5">
            Illustrative availability only. This does not book or contact a real provider.
          </p>
          <h3 className="text-sm font-semibold mt-5 mb-3">Select a day</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {dates.map((date, i) => (
              <button
                key={date}
                aria-pressed={day === i}
                onClick={() => {
                  setDay(i);
                  setTime("");
                }}
                className={`${button} border ${day === i ? "bg-teal-700 text-white border-teal-700" : "border-slate-200"}`}
              >
                {date}
              </button>
            ))}
          </div>
          <h3 className="text-sm font-semibold mt-5 mb-3">Available times</h3>
          <div className="grid grid-cols-3 gap-2">
            {["9:00 AM", "10:30 AM", "1:00 PM", "2:30 PM", "3:00 PM", "4:30 PM"].map((t) => (
              <button
                key={t}
                aria-pressed={time === t}
                onClick={() => setTime(t)}
                className={`${button} border ${time === t ? "bg-teal-50 border-teal-700 text-teal-900" : "border-slate-200"}`}
              >
                {t}
              </button>
            ))}
          </div>
          <button
            disabled={!time}
            onClick={() => {
              const request = { doctor: selectedDoctor.name, day: dates[day], time };
              setAppointment(request);
              try {
                localStorage.setItem("curelink-appointment", JSON.stringify(request));
              } catch {}
              setSelectedDoctor(null);
              onNavigate("Appointments");
            }}
            className={`${button} bg-teal-700 text-white w-full mt-6 disabled:bg-slate-200 disabled:text-slate-600`}
          >
            Save demo request
            <Icon name="arrow" />
          </button>
        </Modal>
      )}
    </section>
  );
}
