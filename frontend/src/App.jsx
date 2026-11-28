import './App.css'

// Sample data only — no real patient information.
const sampleReminders = [
  { id: 1, patient: 'Sample Patient A', medication: 'Metformin 500 mg', time: '08:00', language: 'English' },
  { id: 2, patient: 'Sample Patient B', medication: 'Lisinopril 10 mg', time: '09:30', language: 'Español' },
  { id: 3, patient: 'Sample Patient C', medication: 'Atorvastatin 20 mg', time: '21:00', language: 'Français' },
]

function App() {
  return (
    <main className="page">
      <header>
        <h1>CuraLink</h1>
        <p className="tagline">
          Multilingual medication reminders and follow-up after hospital discharge.
        </p>
      </header>

      <section>
        <h2>Upcoming reminders <span className="badge">Sample data</span></h2>
        <ul className="reminders">
          {sampleReminders.map((r) => (
            <li key={r.id}>
              <span className="time">{r.time}</span>
              <span className="med">{r.medication}</span>
              <span className="meta">{r.patient} · {r.language}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}

export default App
