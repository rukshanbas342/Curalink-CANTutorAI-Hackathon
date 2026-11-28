// Local test page for the voice assistant: `pnpm dev`, then open /voice-demo.html.
// Not part of the deployed site. Uses fictional fixtures only.
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import "../../../index.css";
import { button, panel } from "../../../components/ui";
import {
  createFixtureBooking,
  sampleDocument,
  VoiceAssistant,
  type VoiceLanguage,
} from "../index.ts";

const booking = createFixtureBooking();

function VoiceDemo() {
  const [language, setLanguage] = useState<VoiceLanguage>("en");
  const [sectionId, setSectionId] = useState<string | undefined>();
  const [, refresh] = useState(0);

  return (
    <main className="min-h-screen bg-[#f0f7f5] text-[#233b35] font-sans p-5 md:p-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-semibold">Voice assistant test page</h1>
        <p className="text-sm text-slate-600 mt-2">
          Fictional data. Booking is simulated in memory. Use Chrome or Safari for the microphone.
        </p>
        <div className="flex flex-wrap gap-2 mt-4">
          {(["en", "fr", "ta"] as const).map((l) => (
            <button
              key={l}
              aria-pressed={language === l}
              onClick={() => setLanguage(l)}
              className={`${button} ${language === l ? "bg-teal-800 text-white" : "border border-slate-300"}`}
            >
              {{ en: "English", fr: "Français", ta: "தமிழ் (Tamil)" }[l]}
            </button>
          ))}
          <button
            onClick={() => {
              booking.takeSlot("slot-1");
              refresh((n) => n + 1);
            }}
            className={`${button} border border-slate-300`}
          >
            Simulate: someone else takes the first slot
          </button>
        </div>

        <div className="grid lg:grid-cols-[1fr_1fr] gap-5 mt-5">
          <section className={`${panel} p-5`}>
            <h2 className="font-semibold">Discharge reader (stand-in)</h2>
            {sampleDocument.sections.map((s) => (
              <article
                key={s.id}
                onClick={() => setSectionId(s.id)}
                className={`mt-4 rounded-lg p-3 cursor-pointer border ${sectionId === s.id ? "border-teal-700 bg-teal-50" : "border-transparent"}`}
              >
                <h3 className="font-medium">{s.title[language] ?? s.title.en}</h3>
                <p className="text-sm text-slate-600 mt-1">{s.body[language] ?? s.body.en}</p>
              </article>
            ))}
            <h3 className="font-medium mt-6">Requests received</h3>
            <pre className="text-xs bg-slate-50 rounded p-3 mt-2 overflow-x-auto">
              {JSON.stringify(booking.requests, null, 2)}
            </pre>
          </section>

          <VoiceAssistant
            document={sampleDocument}
            sectionId={sectionId}
            language={language}
            getSlots={booking.getSlots}
            onBook={async (request) => {
              const result = await booking.onBook(request);
              refresh((n) => n + 1);
              return result;
            }}
            onSectionFocus={setSectionId}
          />
        </div>
      </div>
    </main>
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <VoiceDemo />
    </StrictMode>,
  );
