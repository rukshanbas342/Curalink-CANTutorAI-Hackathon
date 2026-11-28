import { useEffect, useRef, useState } from 'react';

type IconName = 'grid' | 'people' | 'voice' | 'pill' | 'chart' | 'settings' | 'help' | 'arrow' | 'bell' | 'search' | 'plus' | 'check' | 'clock' | 'alert' | 'close' | 'phone' | 'shield';
function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  const paths: Record<IconName, string> = {
    grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    people: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M17 4a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-3.87',
    voice: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3 M8 22h8',
    pill: 'm9 15 6-6 M4 20a5 5 0 0 1 0-7l9-9a5 5 0 0 1 7 7l-9 9a5 5 0 0 1-7 0Z',
    chart: 'M4 3v17h17 M8 15l4-5 4 2 5-8', settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z',
    help: 'M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3 M12 17h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
    arrow: 'M5 12h14 M14 7l5 5-5 5', bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',
    search: 'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0', plus: 'M12 5v14 M5 12h14',
    check: 'm5 12 4 4L19 6', clock: 'M12 7v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
    alert: 'm12 3 10 18H2L12 3z M12 9v5 M12 17h.01', close: 'm6 6 12 12 M6 18 18 6',
    phone: 'M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4c0 4-8 1-12-3S1 3 5 3z',
    shield: 'm12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4z m-4 10 3 3 5-6',
  };
  return <svg className={`w-5 h-5 shrink-0 ${className}`} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
type Patient = { name: string; initials: string; age: number; condition: string; day: number; language: string; risk: 'High risk' | 'Moderate' | 'On track'; adherence: number; color: string };
const initialPatients: Patient[] = [
  { name: 'Margaret Wilson', initials: 'MW', age: 72, condition: 'Congestive heart failure', day: 3, language: 'English', risk: 'High risk', adherence: 67, color: 'bg-orange-100 text-orange-800' },
  { name: 'Rajesh Patel', initials: 'RP', age: 64, condition: 'Type 2 diabetes', day: 5, language: 'Hindi', risk: 'Moderate', adherence: 83, color: 'bg-violet-100 text-violet-800' },
  { name: 'Marie Tremblay', initials: 'MT', age: 58, condition: 'Hip replacement', day: 7, language: 'French', risk: 'On track', adherence: 100, color: 'bg-blue-100 text-blue-800' },
  { name: 'Wei Chen', initials: 'WC', age: 69, condition: 'Pneumonia', day: 2, language: 'Mandarin', risk: 'On track', adherence: 100, color: 'bg-teal-100 text-teal-800' },
  { name: 'Amira Hassan', initials: 'AH', age: 45, condition: 'Post-operative recovery', day: 4, language: 'Arabic', risk: 'On track', adherence: 92, color: 'bg-rose-100 text-rose-800' },
];
const nav: { label: string; icon: IconName }[] = [{ label: 'Overview', icon: 'grid' }, { label: 'Patients', icon: 'people' }, { label: 'Medications', icon: 'pill' }, { label: 'Impact & insights', icon: 'chart' }];
const button = 'min-h-11 rounded-lg px-4 text-sm font-medium inline-flex items-center justify-center gap-2 transition hover:brightness-95 focus-visible:ring-2 focus-visible:ring-teal-600 cursor-pointer';
const panel = 'rounded-xl border border-[#e6e9e7] bg-white';
function Badge({ risk }: { risk: string }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap ${risk === 'High risk' ? 'bg-red-50 text-red-700' : risk === 'Moderate' ? 'bg-amber-50 text-amber-800' : 'bg-teal-50 text-teal-800'}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{risk}</span>;
}
function Modal({ title, close, children }: { title: string; close: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    ref.current?.focus();
    const listener = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        const nodes = ref.current?.querySelectorAll<HTMLElement>('button,input,select,[tabindex="0"]');
        if (!nodes?.length) return;
        const first = nodes[0], last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', listener);
    return () => { document.removeEventListener('keydown', listener); previous?.focus(); };
  }, []);
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-5" onClick={close}><div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="dialog-title" onClick={e => e.stopPropagation()} className={`${panel} w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 shadow-xl`}><div className="flex items-center justify-between mb-5"><h2 id="dialog-title" className="text-xl font-semibold">{title}</h2><button aria-label="Close dialog" className={button} onClick={close}><Icon name="close" /></button></div>{children}</div></div>;
}
function CureLinkLogo() {
  const [failed, setFailed] = useState(false);
  return failed ? <svg viewBox="0 0 64 56" role="img" aria-label="CureLink" className="w-16 h-14 shrink-0"><path d="M32 50 7 26C-8 8 16-7 32 12 48-7 72 8 57 26Z" fill="#0c5743" /><path d="M32 20v19m-9-9h18" stroke="white" strokeWidth="6" strokeLinecap="round" /></svg> : <img src="/curelink-heart.png" alt="CureLink" onError={() => setFailed(true)} className="w-16 h-14 object-contain shrink-0" />;
}

function RoleSwitch({ role, onChange }: { role: 'Doctor' | 'Patient'; onChange: (role: 'Doctor' | 'Patient') => void }) {
  return <div aria-label="Demo experience" className="inline-flex rounded-xl border border-[#dce5df] bg-[#f4f7f5] p-1">
    {(['Doctor', 'Patient'] as const).map(item => <button key={item} aria-pressed={role === item} onClick={() => onChange(item)} className={`${button} ${role === item ? 'bg-white text-teal-900 shadow-sm' : 'text-slate-600'}`}><Icon name={item === 'Doctor' ? 'people' : 'grid'} />{item} view</button>)}
  </div>;
}

const doctors = [
  { name: 'Dr. Sarah Chen', specialty: 'Family medicine', initials: 'SC', image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=400&h=480&fit=crop&crop=faces', language: 'English · Mandarin' },
  { name: 'Dr. James Wilson', specialty: 'Cardiology', initials: 'JW', image: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=400&h=480&fit=crop&crop=faces', language: 'English · French' },
  { name: 'Dr. Priya Sharma', specialty: 'Internal medicine', initials: 'PS', image: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=400&h=480&fit=crop&crop=faces', language: 'English · Hindi' },
  { name: 'Dr. Michael Lee', specialty: 'Family medicine', initials: 'ML', image: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=400&h=480&fit=crop&crop=faces', language: 'English · French' },
];
function DoctorPortrait({ doctor, className = '' }: { doctor: typeof doctors[number]; className?: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? <span className={`flex items-center justify-center bg-[#d5eeea] text-teal-900 ${className}`}><svg viewBox="0 0 80 80" className="w-full h-full" role="img" aria-label={`${doctor.name} portrait placeholder`}><circle cx="40" cy="28" r="14" fill="#76b5aa" /><path d="M12 80V64a28 28 0 0 1 56 0v16" fill="#76b5aa" /></svg></span> : <img src={doctor.image} alt={`${doctor.name}, illustrative portrait`} onError={() => setFailed(true)} className={`object-cover ${className}`} />;
}
function FindCare({ mode, onNavigate }: { mode: string; onNavigate: (tab: string) => void }) {
  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState('All');
  const [selectedDoctor, setSelectedDoctor] = useState<typeof doctors[number] | null>(null);
  const [day, setDay] = useState(0);
  const [time, setTime] = useState('');
  const [appointment, setAppointment] = useState<{ doctor: string; day: string; time: string } | null>(() => { try { return JSON.parse(localStorage.getItem('curelink-appointment') || 'null'); } catch { return null; } });
  const dates = Array.from({ length: 5 }, (_, i) => { const date = new Date(); date.setDate(date.getDate() + i + 1); return date.toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' }); });
  const filteredDoctors = doctors.filter(d => (specialty === 'All' || d.specialty === specialty) && `${d.name} ${d.specialty}`.toLowerCase().includes(search.toLowerCase()));
  return <section className="mb-5">
    {mode === 'Appointments' ? <div className={`${panel} !rounded-2xl p-6`}><div className="flex justify-between gap-3 items-center"><h2 className="text-xl font-semibold">Your appointments</h2><button onClick={() => onNavigate('Doctors')} className={`${button} bg-teal-700 text-white`}><Icon name="plus" />Find a doctor</button></div>{appointment ? <div className="mt-5 rounded-xl bg-[#e5f3ef] p-5"><span className="text-xs font-semibold text-teal-800">DEMO REQUEST · NOT BOOKED</span><h3 className="text-lg font-semibold mt-2">{appointment.doctor}</h3><p className="text-sm text-slate-600 mt-2">{appointment.day} · {appointment.time} · Maple Health</p><p className="text-sm text-slate-600 mt-2">No clinic has received this request. Saved only in this browser.</p><button onClick={() => { setAppointment(null); try { localStorage.removeItem('curelink-appointment'); } catch {} }} className={`${button} bg-white border border-slate-200 mt-4`}>Cancel demo request</button></div> : <div className="text-center py-10"><Icon name="clock" className="!w-9 !h-9 mx-auto text-teal-700" /><h3 className="font-semibold mt-4">Make room for your health.</h3><p className="text-sm text-slate-600 mt-2">No appointment requests yet. Find the right care to get started.</p></div>}</div> : <>
      <div className={`flex items-center mb-3 ${mode === 'Doctors' ? 'justify-between' : 'justify-end'}`}>{mode === 'Doctors' && <h2 className="text-lg font-semibold">Find your doctor</h2>}{mode !== 'Doctors' && <button onClick={() => onNavigate('Doctors')} className={`${button} text-teal-800`}>See all doctors<Icon name="arrow" /></button>}</div>
      {mode === 'Doctors' && <div className="flex flex-wrap gap-3 mb-4"><label className="flex gap-2 items-center bg-white border border-slate-200 px-3 rounded-xl flex-1 min-w-48"><Icon name="search" /><input aria-label="Search doctors" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search doctor or specialty" className="min-h-12 w-full outline-none text-sm" /></label><select aria-label="Doctor specialty" value={specialty} onChange={e => setSpecialty(e.target.value)} className="min-h-12 rounded-xl bg-white border border-slate-200 px-3 text-sm">{['All','Family medicine','Cardiology','Internal medicine'].map(s => <option key={s}>{s}</option>)}</select></div>}
      <div className={`grid gap-4 ${mode === 'Doctors' ? 'sm:grid-cols-2' : 'lg:grid-cols-[1.3fr_1fr]'}`}>
        {(mode === 'Doctors' ? filteredDoctors : doctors.slice(0,1)).map((doctor,i) => <article key={doctor.name} className={`rounded-2xl overflow-hidden border ${i === 0 ? 'bg-[#d9f2ed] border-[#bce3d9]' : 'bg-white border-slate-200'}`}><div className="flex min-h-48"><div className="p-5 flex-1 min-w-0"><span className="text-xs font-semibold text-teal-900 bg-white rounded-full px-2.5 py-1">DEMO PROVIDER</span><p className="text-sm text-teal-900 mt-5">{doctor.specialty}</p><h3 className="text-xl font-semibold mt-1">{doctor.name}</h3><p className="text-sm text-slate-600 mt-2">{doctor.language}</p><button onClick={() => { setSelectedDoctor(doctor); setTime(''); }} className={`${button} bg-teal-700 text-white mt-4`}>View availability<Icon name="arrow" className="!w-4 !h-4" /></button></div><DoctorPortrait doctor={doctor} className="w-[35%] min-h-48" /></div></article>)}
        {mode !== 'Doctors' && <div className={`${panel} !rounded-2xl p-5`}><div className="flex items-center gap-2 text-teal-800"><Icon name="clock" /><h3 className="font-semibold">Your next appointment</h3></div><h4 className="text-xl font-semibold mt-4">{appointment?.doctor || 'Let’s find the right care.'}</h4><p className="text-sm text-slate-600 leading-6 mt-2">{appointment ? `${appointment.day} · ${appointment.time} · Demo request only` : 'Choose a doctor and explore available times. Your health, on your schedule.'}</p><button onClick={() => onNavigate(appointment ? 'Appointments' : 'Doctors')} className={`${button} border border-teal-200 text-teal-900 mt-4 w-full justify-between`}>{appointment ? 'View request' : 'Find a doctor'}<Icon name="arrow" /></button></div>}
      </div>
      {mode === 'Doctors' && !filteredDoctors.length && <p className="p-6 text-sm text-slate-600">No doctors match. Try another name or specialty.</p>}
    </>}
    {selectedDoctor && <Modal title="Choose a demo appointment" close={() => setSelectedDoctor(null)}><div className="flex gap-4 items-center"><DoctorPortrait doctor={selectedDoctor} className="w-20 h-20 rounded-2xl" /><div><h3 className="text-xl font-semibold">{selectedDoctor.name}</h3><p className="text-sm text-slate-600 mt-1">{selectedDoctor.specialty} · Maple Health</p></div></div><p className="text-sm text-slate-600 mt-5">Illustrative availability only. This does not book or contact a real provider.</p><h3 className="text-sm font-semibold mt-5 mb-3">Select a day</h3><div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{dates.map((date,i) => <button key={date} aria-pressed={day === i} onClick={() => { setDay(i); setTime(''); }} className={`${button} border ${day === i ? 'bg-teal-700 text-white border-teal-700' : 'border-slate-200'}`}>{date}</button>)}</div><h3 className="text-sm font-semibold mt-5 mb-3">Available times</h3><div className="grid grid-cols-3 gap-2">{['9:00 AM','10:30 AM','1:00 PM','2:30 PM','3:00 PM','4:30 PM'].map(t => <button key={t} aria-pressed={time === t} onClick={() => setTime(t)} className={`${button} border ${time === t ? 'bg-teal-50 border-teal-700 text-teal-900' : 'border-slate-200'}`}>{t}</button>)}</div><button disabled={!time} onClick={() => { const request = { doctor: selectedDoctor.name, day: dates[day], time }; setAppointment(request); try { localStorage.setItem('curelink-appointment', JSON.stringify(request)); } catch {} setSelectedDoctor(null); onNavigate('Appointments'); }} className={`${button} bg-teal-700 text-white w-full mt-6 disabled:bg-slate-200 disabled:text-slate-600`}>Save demo request<Icon name="arrow" /></button></Modal>}
  </section>;
}

function PatientExperience({ taken, onMedication, onCheckIn, onRoleChange, reviewed }: {
  taken: boolean; onMedication: () => void;
  onCheckIn: (concern: boolean) => void; onRoleChange: (role: 'Doctor' | 'Patient') => void; reviewed: boolean;
}) {
  const [tab, setTab] = useState('My recovery');
  const [language, setLanguage] = useState('English');
  const [slow, setSlow] = useState(true);
  const [step, setStep] = useState(-1);
  const [consent, setConsent] = useState(false);
  const [symptom, setSymptom] = useState('');
  const [answer, setAnswer] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [readStatus, setReadStatus] = useState('');
  const copy: Record<string, string[]> = {
    English: ['Hello Margaret. I am your automated CureLink recovery assistant. With your permission, let’s check how you are feeling.', 'Have you taken your morning medication? Select an answer below. If you missed a dose, ask your pharmacist for advice. Do not double up.', 'How is your breathing compared with when you left hospital?', 'Thank you. Your check-in is saved in this demo. For severe or sudden breathing difficulty, call 911.'],
    French: ['Bonjour Margaret. Je suis votre assistant automatisé CureLink. Avec votre permission, faisons le point sur votre rétablissement.', 'Avez-vous pris vos médicaments ce matin ? En cas d’oubli, demandez conseil à votre pharmacien. Ne doublez pas la dose.', 'Comment est votre respiration depuis votre sortie de l’hôpital ?', 'Merci. Votre suivi est enregistré dans cette démonstration. En cas de difficulté respiratoire grave ou soudaine, composez le 911.'],
    Hindi: ['नमस्ते मार्गरेट। मैं आपका स्वचालित CureLink सहायक हूँ। आपकी अनुमति से, आपकी सेहत के बारे में बात करें।', 'क्या आपने सुबह की दवा ली है? खुराक छूटने पर फार्मासिस्ट से सलाह लें। दोहरी खुराक न लें।', 'अस्पताल से निकलने के बाद आपकी साँस कैसी है?', 'धन्यवाद। यह जाँच डेमो में सहेजी गई है। अचानक या गंभीर साँस की तकलीफ होने पर 911 पर कॉल करें।'],
  };
  const read = (text: string) => {
    if (!('speechSynthesis' in window)) { setReadStatus('Read-aloud is unavailable. Please use the transcript below.'); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'French' ? 'fr-CA' : language === 'Hindi' ? 'hi-IN' : 'en-CA';
    utterance.rate = slow ? 0.8 : 1;
    utterance.onerror = () => setReadStatus('This voice is unavailable on your device. The transcript is still available.');
    window.speechSynthesis.speak(utterance);
    setReadStatus('Read-aloud requested. Voice availability depends on your device.');
  };
  useEffect(() => () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }, []);
  const start = () => { setTab('Health check-in'); setStep(-1); setSubmitted(false); setSymptom(''); setAnswer(''); };
  return <div className="min-h-screen bg-[#f0f7f5] text-[#233b35] font-sans overflow-x-hidden">
    <header className="bg-white border-b border-[#e2e8e4]">
      <div className="max-w-5xl mx-auto px-5 md:px-6 py-3 flex flex-wrap gap-x-5 gap-y-3 items-center">
        <button aria-label="CureLink home" onClick={() => setTab('My recovery')} className="rounded-lg focus-visible:ring-2 focus-visible:ring-teal-600"><CureLinkLogo /></button>
        <nav aria-label="Patient navigation" className="ml-auto flex justify-end gap-1 flex-wrap order-3 w-full lg:order-none lg:w-auto">{['My recovery', 'Doctors', 'Appointments', 'My medications', 'Discharge plan'].map((item,i) => <button key={item} aria-current={tab === item ? 'page' : undefined} onClick={() => setTab(item)} className={`${button} !rounded-xl ${tab === item ? 'text-teal-900 bg-[#edf8f4] font-semibold' : 'text-slate-600 hover:bg-teal-50'}`}>{['Home','Doctors','Appointments','Medications','Care plan'][i]}</button>)}</nav>
        <div className="ml-auto lg:ml-0"><RoleSwitch role="Patient" onChange={onRoleChange} /></div>
      </div>
    </header>
    <main className="max-w-5xl mx-auto p-5 md:p-6">
      <div className="mb-4"><h1 className="text-2xl font-semibold tracking-tight">Hello, Margaret <span className="text-teal-700">.</span></h1></div>
      {['My recovery','Doctors','Appointments'].includes(tab) && <FindCare mode={tab} onNavigate={setTab} />}
      {tab === 'My recovery' && <>
        <section className="grid lg:grid-cols-[1.4fr_1fr] gap-4 mb-4">
          <section className={`${panel} p-5`}><div className="flex justify-between items-center"><h2 className="text-lg font-semibold">Your next steps</h2><span className="text-sm text-teal-800">{Number(taken) + Number(submitted)} of 2 daily tasks</span></div><div className="divide-y divide-slate-100 mt-3">{[
            { done: taken, title: 'Take your morning medicine', detail: taken ? '3 of 3 doses recorded in the demo' : '2 of 3 doses recorded in the demo' },
            { done: submitted, title: 'Complete your recovery check-in', detail: submitted ? 'Saved in this session' : 'Let us know how you are feeling' },
            { done: false, title: 'Review your discharge plan', detail: 'Your next appointment and care instructions' },
          ].map((item,i) => <button key={item.title} onClick={() => i === 0 ? setTab('My medications') : i === 1 ? setTab('Health check-in') : setTab('Discharge plan')} className="flex items-center gap-3 py-4 text-left w-full min-h-11 focus-visible:ring-2 focus-visible:ring-teal-600"><span className={`h-7 w-7 shrink-0 rounded-full border flex items-center justify-center ${item.done ? 'bg-teal-800 text-white border-teal-800' : 'border-slate-300 text-slate-600'}`}>{item.done ? <Icon name="check" className="!w-4 !h-4" /> : <Icon name={i === 0 ? 'pill' : i === 1 ? 'voice' : 'clock'} className="!w-4 !h-4" />}</span><span className="flex-1"><span className="block text-base font-medium">{item.title}</span><span className="block text-sm text-slate-600 mt-1">{item.detail}</span></span><Icon name="arrow" className="text-slate-600 !w-4 !h-4" /></button>)}</div></section>
          <div className="rounded-xl bg-[#e4f1e9] border border-[#d2e4d8] p-5 flex flex-col items-start">
            <span className="text-sm font-semibold text-teal-800 flex items-center gap-2"><Icon name="chart" />DAILY HEALTH CHECK</span>
            <h2 className="text-2xl font-semibold leading-tight mt-4">How are you feeling?</h2>
            <p className="text-sm leading-6 text-slate-600 mt-2">Keep your care team in the loop. Complete a quick recovery check-in with optional voice guidance.</p>
            <button onClick={start} className={`${button} bg-teal-700 text-white mt-5 w-full`}>{submitted ? 'Check in again' : 'Complete check-in'}<Icon name="arrow" /></button>
            <p className="text-sm text-slate-600 mt-3 flex items-center gap-2"><Icon name="voice" className="!w-4 !h-4" />Read-aloud available · 2 minutes</p>
          </div>
        </section>
        <section className="grid md:grid-cols-2 gap-4">{[
          { icon: 'pill' as IconName, title: 'My medications', text: `${taken ? 3 : 2} of 3 morning doses recorded. Keep your plan close by.`, target: 'My medications' },
          { icon: 'clock' as IconName, title: 'My follow-up', text: 'Sample appointment: Day 7 after discharge, 10:30 AM at Maple Health.', target: 'Discharge plan' },
          { icon: 'people' as IconName, title: 'My care team', text: reviewed ? 'The clinician acknowledged the demo review. This is not medical clearance.' : 'Your care team can review your check-in in the doctor view of this demo.', target: 'Discharge plan' },
        ].filter(item => item.title !== 'My medications').map(item => <button key={item.title} onClick={() => setTab(item.target)} className={`${panel} p-4 text-left hover:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600 md:col-span-1`}><div className="flex items-center gap-2"><Icon name={item.icon} className="text-teal-800" /><h2 className="font-semibold text-base">{item.title}</h2><Icon name="arrow" className="ml-auto !w-4 !h-4" /></div><p className="text-sm leading-6 text-slate-600 mt-2">{item.text}</p></button>)}</section>
      </>}
      {tab === 'My medications' && <section className={`${panel} p-6 md:p-8`}><h2 className="text-2xl font-semibold">Your morning medicines</h2><p className="text-base text-slate-600 mt-3 mb-6">Fictional plan only. Always follow your signed prescription and pharmacist’s instructions.</p>{[
        { name: 'Furosemide', dose: '20 mg · Once each morning', time: '8:00 AM', done: taken },
        { name: 'Ramipril', dose: '5 mg · Once daily', time: '9:00 AM', done: true },
        { name: 'Bisoprolol', dose: '2.5 mg · Once daily', time: '9:00 AM', done: true },
      ].map((med,i) => <div key={med.name} className="border-t border-slate-100 py-6 flex flex-wrap justify-between items-center gap-4"><div><h3 className="text-lg font-semibold">{med.name}</h3><p className="text-base text-slate-600 mt-1">{med.dose}</p><p className="text-sm text-slate-600 mt-1">{med.time} · {med.done ? 'Recorded as taken' : 'Not recorded today'}</p></div>{i === 0 ? <button aria-pressed={taken} onClick={onMedication} className={`${button} ${taken ? 'border border-teal-700 text-teal-800' : 'bg-teal-800 text-white'}`}><Icon name={taken ? 'check' : 'plus'} />{taken ? 'Taken · Undo' : 'Mark as taken'}</button> : <span className="text-sm text-teal-800 flex gap-2"><Icon name="check" />Taken · sample log</span>}</div>)}<p className="text-base p-4 bg-amber-50 text-amber-950 rounded-lg mt-4">Missed a dose or unsure? Ask your pharmacist or care team. Do not double your dose based on this demo.</p></section>}
      {tab === 'Discharge plan' && <div className="grid md:grid-cols-[1.5fr_1fr] gap-6"><section className={`${panel} p-6 md:p-8`}><span className="text-sm text-teal-800 font-semibold">YOUR TAKE-HOME PLAN</span><h2 className="text-2xl font-semibold mt-3">Recovering from heart failure</h2><p className="text-base text-slate-600 leading-7 mt-3">This fictional summary shows how CureLink could make a clinician-approved discharge plan easier to follow. It is not personal medical advice.</p>{[
        ['1', 'Follow your medication plan', 'Take medicines exactly as prescribed. Ask your pharmacist if instructions are unclear.'],
        ['2', 'Notice changes early', 'New or worsening symptoms need assessment. Contact your actual care provider; this prototype cannot arrange care.'],
        ['3', 'Keep your follow-up appointment', 'Sample: Day 7 after discharge, 10:30 AM · Maple Health. No actual appointment is booked.'],
      ].map(([n,title,text]) => <div key={n} className="flex gap-4 border-t border-slate-100 pt-5 mt-5"><span className="w-8 h-8 shrink-0 rounded-full bg-teal-50 text-teal-800 flex items-center justify-center">{n}</span><div><h3 className="font-semibold text-lg">{title}</h3><p className="text-base text-slate-600 leading-7 mt-2">{text}</p></div></div>)}</section><aside className={`${panel} p-6 h-fit`}><Icon name="people" className="text-teal-800" /><h2 className="text-xl font-semibold mt-4">You’re not doing this alone</h2><p className="text-base text-slate-600 leading-7 mt-3">Dr. Sarah Chen · Demo care team<br />Maple Health transitional care</p><p className="text-sm text-slate-600 mt-4 leading-6">Use the contact details on your real discharge paperwork for help. For sudden or severe breathing difficulty, call 911.</p><button onClick={start} className={`${button} bg-teal-800 text-white mt-5 w-full`}>Try a Health check-in</button></aside></div>}
      {tab === 'Health check-in' && <div className="grid lg:grid-cols-[.8fr_1.2fr] gap-6">
        <section className={`${panel} p-6`}><Icon name="voice" className="text-teal-800 !w-8 !h-8" /><h2 className="text-2xl font-semibold mt-4">Let’s take it one step at a time.</h2><p className="text-base text-slate-600 leading-7 mt-3">Listen or read, then choose your answer. No microphone, real call, or recording is used. The interface stays in English; the voice script and transcript can change language.</p><label className="block text-base mt-5">Script language<select value={language} onChange={e => { setLanguage(e.target.value); if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }} className="block min-h-12 w-full mt-2 px-3 border border-slate-300 rounded-lg">{Object.keys(copy).map(l => <option key={l}>{l}</option>)}</select></label><label className="flex items-center gap-3 min-h-12 mt-3 text-base"><input type="checkbox" checked={slow} onChange={e => setSlow(e.target.checked)} />Slower read-aloud</label><p role="status" className="text-sm text-slate-600 leading-6 mt-2">{readStatus || 'Read-aloud uses your device’s available voices.'}</p></section>
        <section className={`${panel} p-6 md:p-8`}><div className="flex justify-between items-center gap-3"><h2 className="text-lg font-semibold">Your daily check-in</h2><span className="text-sm text-teal-800">{step < 0 ? 'Ready when you are' : `Step ${Math.min(step + 1, 4)} of 4`}</span></div>
          {step < 0 ? <div className="mt-8"><p className="text-lg leading-8">Before we start, may CureLink use your answers for this fictional recovery check-in?</p><label className="flex gap-3 items-start mt-6 text-base leading-7"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} className="mt-2" />I understand this is a demo and agree to continue. My answers will be visible in the doctor view in this session.</label><button disabled={!consent} onClick={() => setStep(0)} className={`${button} bg-teal-800 text-white mt-6 disabled:bg-slate-200 disabled:text-slate-600`}>Begin check-in<Icon name="arrow" /></button></div> : <>
            <div aria-live="polite" className="rounded-xl bg-[#edf5f0] p-5 mt-6"><p className="text-sm font-semibold text-teal-800 mb-3">CURELINK · {language}</p><p lang={language === 'French' ? 'fr' : language === 'Hindi' ? 'hi' : 'en'} className="text-xl leading-9">{copy[language][step]}</p></div>
            <div className="flex gap-3 flex-wrap mt-4"><button onClick={() => read(copy[language][step])} className={`${button} border border-slate-300`}><Icon name="voice" />Listen / repeat</button><button onClick={() => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); setReadStatus('Read-aloud stopped.'); }} className={`${button} border border-slate-300`}>Stop audio</button></div>
            {step === 0 && <button onClick={() => setStep(1)} className={`${button} bg-teal-800 text-white mt-6`}>I’m ready<Icon name="arrow" /></button>}
            {step === 1 && <div className="mt-6 space-y-3">{['Yes, I took it', 'I missed it / I’m not sure'].map(value => <button key={value} onClick={() => { setAnswer(value); if (value === 'Yes, I took it' && !taken) onMedication(); setStep(2); }} className={`${button} w-full border border-teal-700 text-teal-900`}>{value}</button>)}</div>}
            {step === 2 && <div className="mt-6"><label className="text-base">My breathing feels<select value={symptom} onChange={e => setSymptom(e.target.value)} className="min-h-12 w-full mt-2 px-3 border border-slate-300 rounded-lg"><option value="">Choose an answer</option><option value="same">The same or better</option><option value="worse">More breathless than usual</option></select></label><p className="text-sm text-slate-600 leading-6 mt-4">If symptoms are severe or sudden, call 911 now. Do not wait for this app.</p><button disabled={!symptom} onClick={() => { onCheckIn(symptom === 'worse'); setSubmitted(true); setStep(3); }} className={`${button} bg-teal-800 text-white w-full mt-5 disabled:bg-slate-200 disabled:text-slate-600`}>Save demo check-in<Icon name="check" /></button></div>}
            {step === 3 && <div role="status" className="mt-5"><p className={`text-base leading-7 rounded-lg p-4 ${symptom === 'worse' ? 'bg-orange-50 text-orange-950' : 'bg-teal-50 text-teal-900'}`}>{symptom === 'worse' ? 'Your increased breathlessness is flagged in the demo doctor view. No actual clinician has been contacted. Please contact your real care provider promptly for new or worsening symptoms.' : 'Your check-in is complete and visible in the demo doctor view. Continue to follow your signed discharge plan.'}</p><p className="text-sm text-slate-600 mt-4">Medication response: {answer}</p><button onClick={() => setTab('My recovery')} className={`${button} bg-teal-800 text-white mt-5`}>Back to my recovery</button></div>}
          </>}
        </section>
      </div>}
    </main>
  </div>;
}

export default function App() {
  const [role, setRole] = useState<'Doctor' | 'Patient'>('Patient');
  const [view, setView] = useState('Overview');
  const [patients, setPatients] = useState<Patient[]>(() => { try { return JSON.parse(localStorage.getItem('voiceos-patients') || 'null') || initialPatients; } catch { return initialPatients; } });
  const [query, setQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState('All patients');
  const [selected, setSelected] = useState<Patient | null>(null);
  const [add, setAdd] = useState(false);
  const [notice, setNotice] = useState('');
  const [showTrends, setShowTrends] = useState(false);
  const [range, setRange] = useState('This week');
  const [language, setLanguage] = useState('English');
  const [callStep, setCallStep] = useState(-1);
  const [callPatient, setCallPatient] = useState(initialPatients[0].name);
  const [logs, setLogs] = useState<string[]>([]);
  const [resolved, setResolved] = useState(false);
  const [taken, setTaken] = useState(() => patients[0].adherence === 100);
  const [speech, setSpeech] = useState(false);
  useEffect(() => { try { localStorage.setItem('voiceos-patients', JSON.stringify(patients)); } catch { /* Storage can be unavailable in private browsing. */ } }, [patients]);
  useEffect(() => { if (notice) { const id = setTimeout(() => setNotice(''), 4500); return () => clearTimeout(id); } }, [notice]);
  const high = patients.filter(p => p.risk === 'High risk').length;
  const filtered = patients.filter(p => p.name.toLowerCase().includes(query.toLowerCase()) && (riskFilter === 'All patients' || p.risk === riskFilter));
  const lines: Record<string, string[]> = {
    English: ['Hello Margaret. I’m your automated CureLink recovery assistant. May we do your recovery check-in?', 'Let’s review your discharge plan. Your prescribed furosemide is 20 mg each morning. Have you taken today’s dose?', 'You mentioned new shortness of breath. I’m flagging this for your care team. Severe or sudden symptoms? Call 911.'],
    French: ['Bonjour. Je suis votre assistant automatisé CureLink. Pouvons-nous faire votre suivi ?', 'Votre ordonnance indique du furosémide, 20 mg chaque matin. Avez-vous pris votre dose ?', 'Vous signalez un essoufflement. Votre équipe doit vous évaluer. En cas de symptômes graves, composez le 911.'],
    Hindi: ['नमस्ते। मैं आपका स्वचालित CureLink सहायक हूँ। क्या हम आपकी सेहत के बारे में बात कर सकते हैं?', 'आपकी पर्ची में हर सुबह 20 मिलीग्राम फ्यूरोसेमाइड है। क्या आपने आज की खुराक ली है?', 'आपने साँस लेने में तकलीफ बताई है। आपकी देखभाल टीम को सूचित करना ज़रूरी है। आपात स्थिति में 911 पर कॉल करें।'],
  };
  const advanceCall = () => {
    const next = callStep + 1;
    setCallStep(next);
    if (speech && next < 3 && 'speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(lines[language][next]);
      utterance.lang = language === 'French' ? 'fr-CA' : language === 'Hindi' ? 'hi-IN' : 'en-CA';
      window.speechSynthesis.speak(utterance);
    }
    if (next === 3) { setLogs(l => [`${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${callPatient} · Check-in completed; clinical review requested`, ...l]); setNotice('Simulated check-in saved to this session.'); }
  };
  const go = (label: string) => { setView(label); setQuery(''); };
  const recordMedication = () => {
    setTaken(!taken);
    setPatients(ps => ps.map((p,i) => i === 0 ? { ...p, adherence: taken ? 67 : 100 } : p));
  };
  const switchRole = (next: 'Doctor' | 'Patient') => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setRole(next);
    setView('Overview');
  };
  if (role === 'Patient') return <PatientExperience taken={taken} onMedication={recordMedication} reviewed={resolved} onRoleChange={switchRole} onCheckIn={concern => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setLogs(l => [`${time} · Margaret Wilson · Patient check-in: ${concern ? 'increased breathlessness — clinical review needed' : 'breathing same or better'}`, ...l]);
    if (concern) {
      setResolved(false);
      setPatients(ps => ps.map((p,i) => i === 0 ? { ...p, risk: 'High risk' } : p));
    }
  }} />;
  return <div className="min-h-screen bg-[#f0f7f5] font-sans text-[#233b35] overflow-x-hidden">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[228px] flex-col border-r border-[#e2e8e4] bg-[#fcfdfc] lg:flex">
      <a href="#" onClick={() => go('Overview')} aria-label="CureLink home" className="h-24 flex items-center px-5 focus-visible:ring-2 focus-visible:ring-teal-600"><CureLinkLogo /></a>
      <div className="px-4 pt-4"><p className="px-3 mb-4 text-xs tracking-[.13em] text-slate-600">CARE WORKSPACE</p><nav className="space-y-2">{nav.map(item => <button key={item.label} onClick={() => go(item.label)} aria-current={view === item.label ? 'page' : undefined} className={`w-full min-h-12 flex items-center gap-3 rounded-lg px-3 text-sm text-left cursor-pointer focus-visible:ring-2 focus-visible:ring-teal-600 ${view === item.label ? 'bg-[#e5f2ec] text-[#08745d] font-semibold' : 'text-slate-600 hover:bg-slate-100'}`}><Icon name={item.icon} />{item.label}{item.label === 'Follow-up calls' && <span className="ml-auto w-2 h-2 bg-teal-600 rounded-full" />}</button>)}</nav></div>
      <div className="border-t border-[#e2e8e4] px-5 py-3">{[{ label: 'Implementation', icon: 'settings' as IconName }, { label: 'Help & resources', icon: 'help' as IconName }].map(item => <button key={item.label} onClick={() => go(item.label)} className="flex items-center gap-3 min-h-11 text-sm text-slate-600"><Icon name={item.icon} />{item.label}</button>)}</div>
      <div className="border-t border-[#e2e8e4] px-5 py-5 flex gap-3 items-center"><span className="h-10 w-10 rounded-full bg-[#e3ebe5] flex items-center justify-center font-semibold text-sm">SC</span><div><p className="text-sm font-semibold">Dr. Sarah Chen</p><p className="text-xs text-slate-600">Care team · Demo</p></div><span className="ml-auto text-slate-600">⌄</span></div>
    </aside>
    <div className="lg:ml-[228px]">
      <header className="min-h-16 border-b border-[#e2e8e4] bg-white px-5 md:px-6 flex flex-wrap items-center justify-between gap-3 py-2">
        <RoleSwitch role="Doctor" onChange={switchRole} />
        <div className="flex items-center gap-2 text-sm"><span className="font-semibold">CureLink</span><span className="hidden xl:inline text-slate-600">/ Maple Health</span></div>
        <div className="flex items-center gap-2">
          <select value={language} onChange={e => setLanguage(e.target.value)} aria-label="Automated call language" className="min-h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm">{Object.keys(lines).map(item => <option key={item}>{item}</option>)}</select>
          <button aria-pressed={speech} onClick={() => setSpeech(!speech)} className={`${button} border ${speech ? 'border-teal-700 bg-teal-50 text-teal-900' : 'border-slate-200 bg-white text-slate-700'}`}><Icon name="voice" /><span className="hidden md:inline">{speech ? 'Speech on' : 'Speech off'}</span></button>
          <button aria-label="View clinical alerts" onClick={() => { go('Overview'); setNotice(`${high} high-risk patient needs clinical review.`); }} className="relative min-h-11 w-11 flex justify-center items-center border-l border-slate-200"><Icon name="bell" /><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-orange-600" /></button><span className="h-9 w-9 rounded-full bg-[#eee2d3] flex items-center justify-center text-xs font-semibold">SC</span>
        </div>
        <select aria-label="Navigation" value={view} onChange={e => go(e.target.value)} className="lg:hidden w-full min-h-11 border border-slate-200 rounded-lg px-3">{[...nav.map(n => n.label), 'Implementation', 'Help & resources'].map(v => <option key={v}>{v}</option>)}</select>
      </header>
      <main className="mx-auto max-w-[1550px] p-5 md:p-6">
        <div className={`flex flex-wrap gap-3 items-center mb-5 ${view === 'Overview' ? 'justify-end' : 'justify-between'}`}>{view !== 'Overview' && <div><h1 className="text-2xl font-semibold tracking-tight">{view}</h1><p className="text-sm text-slate-600 mt-1">Maple Health</p></div>}<div className="flex flex-wrap gap-2">{view === 'Overview' && <button aria-expanded={showTrends} onClick={() => setShowTrends(!showTrends)} className={`${button} border border-slate-200 bg-white`}><Icon name="chart" />{showTrends ? 'Hide trends' : 'Show trends'}</button>}<button onClick={() => setAdd(true)} className={`${button} bg-[#087e65] text-white shadow-sm`}><Icon name="plus" />New discharge</button></div></div>

        {view === 'Overview' && <>
          {logs.length > 0 && <section className={`${panel} p-5 mb-6`}><h2 className="font-semibold flex gap-2 items-center"><Icon name="voice" className="text-teal-800" />Recent recovery check-ins</h2><p className="text-sm text-slate-600 mt-2">Shared between both demo views in this session. No live clinical monitoring.</p><ul className="mt-3 space-y-2">{logs.slice(0, 4).map((log,i) => <li key={i} className="text-sm leading-6 border-t border-slate-100 pt-2">{log}</li>)}</ul></section>}
          {showTrends && <section className="grid xl:grid-cols-[1.8fr_1fr] gap-4 mb-4">
            <div className={`${panel} p-6`}><div className="flex justify-between gap-3"><div><h2 className="font-semibold">Recovery at a glance</h2><p className="text-sm text-slate-600 mt-1">Small check-ins. Meaningful progress.</p></div><select value={range} onChange={e => setRange(e.target.value)} aria-label="Chart period" className="text-xs border border-slate-200 rounded-lg px-3 min-h-11 h-11"><option>This week</option><option>Last week</option></select></div><div className="flex flex-wrap gap-5 text-xs mt-5 mb-2"><span className="flex items-center gap-2"><i className="w-2 h-2 rounded-full bg-teal-600" />Medication adherence</span><span className="flex items-center gap-2"><i className="w-2 h-2 rounded-full bg-[#abbeb2]" />Recovery check-ins</span><span className="ml-auto text-slate-600">Illustrative trend</span></div>
              <svg viewBox="0 0 650 195" role="img" aria-label={`${range} illustrative recovery trends, not measured outcomes`} className="w-full mt-3"><defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d0e9dd" stopOpacity=".65" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient></defs>{[20,65,110,155].map((y,i) => <g key={y}><line x1="40" x2="635" y1={y} y2={y} stroke="#e9eeeb" strokeDasharray="4 4" /><text x="0" y={y+4} fill="#647168" fontSize="12">{100-i*10}%</text></g>)}<path d={range === 'This week' ? 'M45 122C90 122 100 90 143 98S220 80 240 85S310 33 340 48S410 40 440 42S510 18 537 30S600 22 635 20V160H45Z' : 'M45 150L143 130L240 140L340 100L440 115L537 70L635 55V160H45Z'} fill="url(#area)" /><path d="M45 145C100 145 110 117 143 122S210 105 240 110S310 70 340 85S410 65 440 75S510 53 537 65S600 40 635 45" stroke="#a6b9ab" strokeWidth="2.5" strokeDasharray="5 5" fill="none" /><path d={range === 'This week' ? 'M45 122C90 122 100 90 143 98S220 80 240 85S310 33 340 48S410 40 440 42S510 18 537 30S600 22 635 20' : 'M45 150L143 130L240 140L340 100L440 115L537 70L635 55'} fill="none" stroke="#18856a" strokeWidth="3" />{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d,i) => <text x={45+i*97} y="188" textAnchor="middle" fontSize="12" fill="#647168" key={d}>{d}</text>)}</svg>
            </div>
            <div className="rounded-xl bg-[#eaf3ee] border border-[#dbe9e0] p-6 relative overflow-hidden"><div className="flex items-center gap-2 text-sm font-semibold text-teal-800"><Icon name="voice" />Voice guidance <span className="text-xs font-normal border border-teal-200 rounded px-2 py-0.5">VOICE-FIRST CARE</span></div><h2 className="text-2xl font-semibold tracking-tight mt-4 max-w-64 leading-8">Care that speaks<br />their language.</h2><p className="text-sm text-slate-600 mt-3 leading-6 max-w-72">A familiar voice. Clear medication guidance. A check-in that catches what matters.</p><div className="flex items-center gap-1 h-10 my-3" aria-hidden="true">{Array.from({length: 39}, (_, i) => <span key={i} className="w-1 rounded-full bg-[#6ba58b]" style={{height: `${7 + Math.abs(Math.sin(i * 1.7)) * (i > 10 && i < 29 ? 30 : 15)}px`}} />)}</div><button onClick={() => go('Follow-up calls')} className={`${button} bg-white border border-[#cfdfd4] text-teal-900 w-full justify-between`}>Preview a reminder call<Icon name="arrow" /></button><p className="text-xs text-slate-600 mt-3 text-center">Multilingual · Accessible · Human-centred</p></div>
          </section>}
        </>}

        {(view === 'Overview' || view === 'Patients') && <section className="grid xl:grid-cols-[minmax(0,1fr)_280px] gap-4">
          <div className={`${panel} min-w-0`}><div className="p-5 flex justify-between items-center gap-3"><div><h2 className="font-semibold">Your patients <span className="ml-1 rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">{patients.length}</span></h2><p className="text-sm text-slate-600 mt-1">Every recovery, one connected view.</p></div>{view === 'Overview' && <button className="text-xs text-teal-800 font-semibold min-h-11 flex items-center gap-1" onClick={() => go('Patients')}>View all<Icon name="arrow" className="!w-4 !h-4" /></button>}</div>
            <div className="px-5 pb-4 flex flex-wrap gap-3"><div className="flex flex-1 min-w-40 items-center border border-slate-200 rounded-lg px-3 gap-2"><Icon name="search" className="text-slate-600 !w-4 !h-4" /><input aria-label="Search patients" placeholder="Search patients..." value={query} onChange={e => setQuery(e.target.value)} className="min-h-11 text-sm w-full outline-none bg-transparent" /></div><select aria-label="Filter by risk" value={riskFilter} onChange={e => setRiskFilter(e.target.value)} className="min-h-11 text-xs border border-slate-200 rounded-lg px-3">{['All patients','High risk','Moderate','On track'].map(r => <option key={r}>{r}</option>)}</select></div>
            <div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="bg-[#f8faf9] text-xs text-slate-600 border-y border-slate-100"><tr><th className="px-5 py-3 font-medium">Patient</th><th className="px-3 py-3 font-medium">Recovery</th><th className="px-3 py-3 font-medium">Status</th><th className="px-3 py-3 font-medium">Adherence</th></tr></thead><tbody>{filtered.map(p => <tr key={p.name} className="border-b border-slate-100 last:border-0 hover:bg-teal-50/40"><td className="pl-5 pr-2 py-4"><button onClick={() => setSelected(p)} className="flex items-center gap-3 text-left min-h-11 focus-visible:ring-2 focus-visible:ring-teal-600"><span className={`h-9 w-9 shrink-0 rounded-full flex items-center justify-center text-xs font-semibold ${p.color}`}>{p.initials}</span><span className="whitespace-nowrap"><span className="font-medium block">{p.name}</span><span className="text-xs text-slate-600">{p.age} yrs · {p.language}</span></span></button></td><td className="px-3"><span className="whitespace-nowrap">Day {p.day}</span><p className="text-xs text-slate-600 mt-1 max-w-32 truncate">{p.condition}</p></td><td className="px-3"><Badge risk={p.risk} /></td><td className="px-3"><span>{p.adherence}%</span><div className="h-1 w-14 mt-2 bg-slate-100 rounded-full"><div className="h-1 bg-teal-600 rounded-full" style={{width: `${p.adherence}%`}} /></div></td></tr>)}</tbody></table>{!filtered.length && <p className="p-6 text-sm text-slate-600">No patients match these filters.</p>}</div>
          </div>
          <aside className="space-y-4 min-w-0">
            <section className={`${panel} p-4`}><h2 className="font-semibold flex items-center gap-2"><Icon name="clock" className="text-teal-800" />Patient follow-ups</h2><p className="text-sm text-slate-600 leading-6 mt-2">Manage recovery check-ins and medication reminders. Optional automated voice calls help patients follow along.</p><div className="flex justify-between text-sm py-3 mt-2 border-y border-slate-100"><span className="text-slate-600">Demo queue</span><strong>{patients.length} patients</strong></div><button onClick={() => go('Follow-up calls')} className={`${button} border border-teal-200 text-teal-900 w-full mt-4`}>Preview automated call<Icon name="arrow" /></button></section>
            <section className={`${panel} p-4`}><h2 className="font-semibold">Quick actions</h2>{[{label:'Review high-risk patients',icon:'alert' as IconName, action:() => { go('Patients'); setRiskFilter('High risk'); }},{label:'Check medication logs',icon:'pill' as IconName,action:() => go('Medications')},{label:'Preview patient experience',icon:'people' as IconName,action:() => switchRole('Patient')}].map(a => <button key={a.label} onClick={a.action} className="flex items-center gap-2 text-sm min-h-12 text-teal-900 w-full text-left border-b border-slate-100 last:border-0 focus-visible:ring-2 focus-visible:ring-teal-600"><Icon name={a.icon} className="!h-4 !w-4" />{a.label}<Icon name="arrow" className="ml-auto !h-4 !w-4" /></button>)}</section>
            {resolved && <p className="text-sm text-teal-800 flex gap-2 p-3"><Icon name="check" />Demo review acknowledged.</p>}
          </aside>
        </section>}

        {view === 'Follow-up calls' && <div className="grid md:grid-cols-[1fr_1.2fr] gap-6"><section className={`${panel} p-6`}><span className="text-xs font-semibold text-teal-800">AUTOMATED FOLLOW-UP</span><h2 className="text-2xl font-semibold mt-3">A helpful call.<br />Part of your care plan.</h2><p className="text-sm text-slate-600 leading-6 mt-4">An outbound, consent-led voice workflow translates clinician-approved instructions, confirms understanding, and routes concerning symptoms to a human.</p><label className="block text-sm mt-6">Patient<select value={callPatient} onChange={e => { setCallPatient(e.target.value); setCallStep(-1); }} className="block w-full border border-slate-200 rounded-lg px-3 min-h-11 mt-2">{patients.map(p => <option key={p.name}>{p.name}</option>)}</select></label><label className="block text-sm mt-4">Conversation language<select value={language} onChange={e => { setLanguage(e.target.value); setCallStep(-1); }} className="block w-full border border-slate-200 rounded-lg px-3 min-h-11 mt-2">{Object.keys(lines).map(l => <option key={l}>{l}</option>)}</select></label><label className="flex items-center gap-3 min-h-11 text-sm mt-3"><input type="checkbox" checked={speech} onChange={e => setSpeech(e.target.checked)} />Read aloud with this device’s voice</label><p className="text-xs text-slate-600 leading-5">Simulation only. No real phone call or recording. Voice availability depends on your browser. Medication script is fictional and does not change with patient selection.</p><button onClick={() => { setCallStep(0); }} disabled={callStep >= 0 && callStep < 3} className={`${button} bg-teal-800 text-white w-full mt-5 disabled:opacity-60`}><Icon name="phone" />{callStep === 3 ? 'Start another demo' : 'Start simulated check-in'}</button></section>
          <section className={`${panel} p-6`}><div className="flex justify-between items-center"><h2 className="font-semibold">Live conversation</h2><Badge risk={callStep >= 0 && callStep < 3 ? 'In progress' : 'Ready'} /></div><div aria-live="polite" className="space-y-4 my-6">{callStep < 0 ? <div className="py-16 text-center text-slate-600"><Icon name="voice" className="!w-12 !h-12 mx-auto mb-4 text-teal-700" /><p className="text-sm">Your patient’s next step starts with a conversation.</p></div> : lines[language].slice(0, Math.min(callStep + 1, 3)).map((line, i) => <div key={line}><div className="rounded-xl bg-[#edf5f0] p-4"><p className="text-xs font-semibold text-teal-800 mb-2">CURELINK · {['CONSENT & IDENTITY','MEDICATION TEACH-BACK','SYMPTOM TRIAGE'][i]}</p><p className="text-base leading-7">{line.replace('Margaret', callPatient.split(' ')[0])}</p></div>{i < callStep && <p className="text-sm p-3 ml-8 text-slate-600 bg-slate-50 rounded-lg mt-2">Patient (scripted): {i === 0 ? 'Yes, I consent to this check-in.' : 'I missed my dose, and I feel more breathless today.'}</p>}</div>)}</div>{callStep >= 0 && callStep < 3 && <button onClick={advanceCall} className={`${button} bg-teal-800 text-white w-full`}>{['Simulate consent & continue','Simulate missed dose + breathlessness','Complete & flag for clinician'][callStep]}<Icon name="arrow" /></button>}{callStep === 3 && <div className="bg-orange-50 text-orange-900 p-4 rounded-lg text-sm">Check-in complete. Symptom escalation queued for clinical review in this demo. No real clinician has been notified.</div>}<div className="border-t border-slate-100 mt-6 pt-4 text-xs text-slate-600 space-y-3">{logs.map((l,i) => <p key={i}>{l}</p>)}</div></section></div>}

        {view === 'Medications' && <section className={`${panel} p-6`}>
          <h2 className="text-lg font-semibold">Medication support</h2>
          <p className="text-sm text-slate-600 mt-2 mb-6">Margaret Wilson · Fictional discharge plan · Reconcile against the signed EMR prescription.</p>
          {[
            {name:'Furosemide', dose:'20 mg · Once daily, in the morning', time:'8:00 AM', status:taken ? 'Taken (demo)' : 'Missed dose'},
            {name:'Ramipril',dose:'5 mg · Once daily',time:'9:00 AM',status:'Taken'},
            {name:'Bisoprolol',dose:'2.5 mg · Once daily',time:'9:00 AM',status:'Taken'},
          ].map((med,i) => <div key={med.name} className="flex flex-wrap gap-4 justify-between items-center border-t border-slate-100 py-5">
            <div className="flex gap-4 items-center"><span className="p-3 rounded-xl bg-teal-50 text-teal-800"><Icon name="pill" /></span><div><h3 className="font-semibold">{med.name}</h3><p className="text-sm text-slate-600 mt-1">{med.dose}</p></div></div>
            <span className="text-sm text-slate-600">{med.time}</span>
            <span className={`text-sm ${med.status === 'Missed dose' ? 'text-red-700' : 'text-teal-800'}`}>{med.status}</span>
            <button className={`${button} border border-slate-200`} onClick={() => i === 0 ? (recordMedication(), setNotice('Demo medication log updated in both views.')) : setNotice(`${med.name}: taken at 9:00 AM in the sample log.`)}>{i === 0 ? taken ? 'Undo demo log' : 'Log as taken' : 'View log'}</button>
          </div>)}
          <div className="mt-6 p-4 bg-amber-50 text-amber-900 text-sm rounded-lg">Missed a dose? Ask the pharmacist or care team; this demo does not advise doubling or changing a dose.</div>
          <button onClick={() => go('Follow-up calls')} className={`${button} bg-teal-800 text-white mt-5`}><Icon name="voice" />Preview voice reminder</button>
        </section>}

        {view === 'Impact & insights' && <div className="space-y-6"><div className="grid md:grid-cols-3 gap-5">{[{n:'1 in 17',title:'Hospital stays involved harm',body:'CIHI reported potentially preventable harm in about 1 in 17 hospitalizations in 2022–2023.',source:'CIHI · Hospital Harm',url:'https://www.cihi.ca/en/hospital-harm'}, {n:'$372B',title:'Estimated health spending',body:'Canada’s total health expenditure was projected to reach $372 billion in 2024—not all of this is avoidable.',source:'CIHI · Health expenditure trends',url:'https://www.cihi.ca/en/national-health-expenditure-trends'}, {n:'23.2%',title:'A different mother tongue',body:'In the 2021 Census, 23.2% reported a mother tongue other than English or French. This is not a measure of limited proficiency.',source:'Statistics Canada · 2021 Census',url:'https://www12.statcan.gc.ca/census-recensement/2021/as-sa/98-200-X/2021009/98-200-X2021009-eng.cfm'}].map(s => <article key={s.n} className={`${panel} p-6`}><p className="text-4xl font-semibold text-teal-800">{s.n}</p><h2 className="font-semibold mt-4">{s.title}</h2><p className="text-sm text-slate-600 leading-6 my-3">{s.body}</p><a href={s.url} target="_blank" rel="noreferrer" className="text-sm underline text-teal-800 min-h-11 inline-flex items-center">{s.source} ↗</a></article>)}</div><section className={`${panel} p-6`}><h2 className="font-semibold text-xl">Measure the difference. Don’t assume it.</h2><p className="text-sm text-slate-600 leading-7 mt-3">Pilot CureLink with a matched discharge cohort. Compare 30-day unplanned readmissions, ED revisits, medication discrepancies, patient comprehension, and staff time. Stratify results by language and accessibility needs; include consent and escalation completion rates.</p><div className="grid md:grid-cols-3 gap-4 mt-6">{['Fewer avoidable return visits','Safer medication transitions','More equitable follow-up'].map((x,i) => <div key={x} className="p-4 bg-teal-50 rounded-lg"><span className="text-xs text-teal-800">PILOT HYPOTHESIS 0{i+1}</span><h3 className="text-sm font-semibold mt-2">{x}</h3></div>)}</div><p className="mt-5 text-xs text-slate-600">No clinical effectiveness or cost savings have been demonstrated by this prototype. An approved study is needed before making outcome claims.</p></section></div>}

        {(view === 'Implementation' || view === 'Help & resources') && <section className="grid md:grid-cols-2 gap-5">{[
          ['Canadian deployment', 'Begin with a clinician-supervised, opt-in discharge pilot at one hospital. Walk-in clinics need explicit follow-up ownership, escalation coverage, and a receiving provider before enrolling patients.'],
          ['EMR interoperability', 'Proposed: read signed discharge summaries and medication lists through vendor-approved HL7 FHIR R4 interfaces (Patient, CarePlan, MedicationRequest). Write back reviewed call summaries via an audited integration queue. No EMR connection exists in this demo.'],
          ['Privacy by design', 'PHIPA in Ontario and applicable provincial laws govern health custodians; PIPEDA may apply to commercial activities. Complete a privacy impact assessment, legal review, data residency and vendor agreements, consent, retention, access and correction workflows. This demo is not compliance-certified.'],
          ['Security & patient protection', 'Production requirements: Canadian-region hosting, TLS in transit, managed encryption at rest, least-privilege roles, MFA, audit trails, key rotation, penetration testing, and incident response. Never use voice alone as proof of identity.'],
          ['Accessible by default', 'Offer plain-language scripts, large text transcripts, repeat and slow-down controls, and interpreter or caregiver handoff with consent. Validate medical translations with qualified reviewers. Browser voice availability varies.'],
          ['Clinical safety & boundaries', 'CureLink supports care; it cannot diagnose, prescribe, or replace emergency services. Red-flag symptoms need a monitored human escalation pathway. Emergency symptoms should prompt 911. All names and instructions here are fictional.'],
        ].map(([title, text]) => <article key={title} className={`${panel} p-6`}><span className="text-teal-800"><Icon name="shield" /></span><h2 className="font-semibold mt-4">{title}</h2><p className="text-sm text-slate-600 leading-7 mt-3">{text}</p></article>)}</section>}
        <footer className="mt-7 flex flex-wrap justify-between gap-3 text-xs text-slate-600"><span className="flex items-center gap-1.5"><Icon name="shield" className="!h-3.5 !w-3.5" />Designed for trust. Built around people.</span><span>Hackathon prototype · Fictional data · No live clinical monitoring</span></footer>
      </main>
    </div>
    {notice && <div role="status" className="fixed bottom-6 left-5 right-5 md:left-auto md:max-w-md z-[60] rounded-xl bg-[#153f34] text-white p-4 shadow-xl text-sm">{notice}</div>}
    {selected && <Modal title={selected.name} close={() => setSelected(null)}><div className="flex gap-3 items-center"><Badge risk={selected.risk} /><span className="text-sm text-slate-600">{selected.age} years · {selected.language}</span></div><h3 className="font-semibold mt-6">{selected.condition}</h3><p className="text-sm text-slate-600 mt-2">Day {selected.day} after discharge · {selected.adherence}% recorded medication adherence.</p><h3 className="font-semibold mt-6 mb-3">Recovery journey</h3>{['Discharge plan explained & consent recorded','Medication instructions confirmed with teach-back','Daily voice check-in and symptom screening','Care-team review & clinic follow-up'].map((s,i) => <div key={s} className="flex items-center gap-3 py-3 text-sm border-b border-slate-100"><span className="w-7 h-7 rounded-full bg-teal-50 flex items-center justify-center text-xs text-teal-800">{i+1}</span>{s}</div>)}<p className="text-xs text-slate-600 mt-4">Sample plan: follow signed discharge instructions; contact your care team for new symptoms. Call 911 for severe symptoms.</p><div className="flex flex-wrap gap-3 mt-6"><button className={`${button} bg-teal-800 text-white`} onClick={() => { setCallPatient(selected.name); setSelected(null); go('Follow-up calls'); }}>Preview check-in</button><button className={`${button} border border-slate-200`} onClick={() => { setResolved(true); setSelected(null); setNotice('Review acknowledged in this session. No real provider was contacted.'); }}>Acknowledge clinical review</button></div></Modal>}
    {add && <Modal title="Start a connected recovery" close={() => setAdd(false)}><p className="text-sm text-slate-600 mb-5">Create a fictional discharge record. Saved only in this browser; do not enter real patient information.</p><form onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); const name = String(data.get('name')).trim(); if (!name) return; setPatients(p => [...p, { name, initials: name.split(' ').map(n => n[0]).slice(0,2).join(''), age: Number(data.get('age')), condition: String(data.get('condition')), day: 1, language: String(data.get('language')), risk: 'On track', adherence: 100, color: 'bg-teal-100 text-teal-800' }]); setAdd(false); go('Patients'); setNotice('Fictional discharge record saved in this browser.'); }} className="space-y-4">{[{label:'Fictional patient name',name:'name',type:'text'}, {label:'Age',name:'age',type:'number'}, {label:'Discharge diagnosis',name:'condition',type:'text'}].map(f => <label key={f.name} className="block text-sm">{f.label}<input name={f.name} type={f.type} min={f.type === 'number' ? 18 : undefined} max={f.type === 'number' ? 120 : undefined} required className="mt-2 block w-full border border-slate-300 rounded-lg px-3 min-h-11" /></label>)}<label className="block text-sm">Preferred language<select name="language" className="mt-2 block w-full border border-slate-300 rounded-lg px-3 min-h-11">{['English','French','Hindi','Mandarin','Arabic'].map(l => <option key={l}>{l}</option>)}</select></label><label className="flex gap-3 items-start text-sm py-2"><input type="checkbox" required className="mt-1" />I confirm this is fictional data and simulate consent to automated recovery check-ins.</label><button className={`${button} bg-teal-800 text-white w-full`} type="submit">Create demo discharge plan<Icon name="arrow" /></button></form></Modal>}
  </div>;
}
