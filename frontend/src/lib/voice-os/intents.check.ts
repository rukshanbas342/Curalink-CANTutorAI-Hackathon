// Smoke test for the on-device intent parser. Run from frontend/: node src/lib/voice-os/intents.check.ts
import { parseIntent } from "./intents.ts";
const cases: [string, string][] = [
  ["Show me my medical documents.", "open_documents"],
  ["Read my latest discharge summary.", "read_document"],
  ["Find my prescription.", "read_document"],
  ["What did my doctor recommend?", "read_document"],
  ["Explain my discharge instructions in simple language.", "read_document"],
  ["Read my medication instructions.", "read_document"],
  ["Explain what I need to do after leaving the hospital.", "read_document"],
  ["When is my next appointment?", "next_appointment"],
  ["Help me book a follow-up.", "book_follow_up"],
  ["I need a follow-up appointment.", "book_follow_up"],
  ["Find a doctor who speaks Punjabi.", "find_doctor"],
  ["Find a doctor who speaks English and French.", "find_doctor"],
  ["I need a doctor who speaks Hindi", "find_doctor"],
  ["Switch to French.", "switch_language"],
  ["Read this document in Punjabi.", "read_document"],
  ["Translate my discharge instructions into Spanish.", "read_document"],
  [
    "Hey CuraLink, I just got discharged. Can you explain my discharge instructions in Punjabi?",
    "read_document",
  ],
  ["I have chest pain", "emergency"],
  ["Explique mes consignes de sortie en pendjabi", "read_document"],
  ["Quand est mon prochain rendez-vous ?", "next_appointment"],
  ["Trouve un médecin qui parle français", "find_doctor"],
  ["Passe en espagnol", "switch_language"],
  ["Montre-moi mes documents médicaux", "open_documents"],
  ["Explica mis instrucciones de alta en panyabí", "read_document"],
  ["¿Cuándo es mi próxima cita?", "next_appointment"],
  ["Busca un médico que hable francés", "find_doctor"],
  ["ਮੇਰੀਆਂ ਛੁੱਟੀ ਹਦਾਇਤਾਂ ਪੰਜਾਬੀ ਵਿੱਚ ਸਮਝਾਓ", "read_document"],
  ["ਮੇਰੀ ਅਗਲੀ ਮੁਲਾਕਾਤ ਕਦੋਂ ਹੈ?", "next_appointment"],
  ["ਫ੍ਰੈਂਚ ਬੋਲਣ ਵਾਲਾ ਡਾਕਟਰ ਲੱਭੋ", "find_doctor"],
  ["ਮੇਰੇ ਡਾਕਟਰੀ ਦਸਤਾਵੇਜ਼ ਦਿਖਾਓ", "open_documents"],
  ["मेरे डिस्चार्ज निर्देश पंजाबी में समझाओ", "read_document"],
  ["मेरा अगला अपॉइंटमेंट कब है?", "next_appointment"],
  ["फ़्रेंच बोलने वाला डॉक्टर ढूँढो", "find_doctor"],
  ["मेरे चिकित्सा दस्तावेज़ दिखाओ", "open_documents"],
  ["हिंदी में बदलो", "switch_language"],
  ["எனது வெளியேற்ற வழிமுறைகளைத் தமிழில் விளக்கு", "read_document"],
  ["எனது அடுத்த சந்திப்பு எப்போது?", "next_appointment"],
  ["தமிழ் பேசும் மருத்துவரைக் கண்டறி", "find_doctor"],
  ["எனது மருத்துவ ஆவணங்களைக் காட்டு", "open_documents"],
  ["தொடர் சந்திப்பைக் கோருங்கள்", "book_follow_up"],
  ["எனது மருந்து வழிமுறைகளைப் படி", "read_document"],
  ["தமிழுக்கு மாற்று", "switch_language"],
  ["எனக்கு நெஞ்சு வலி", "emergency"],
  ["Punjabi", "switch_language"],
  ["What's the weather", "unknown"],
];
let fail = 0;
for (const [text, want] of cases) {
  const got = parseIntent(text);
  const ok = got.type === want;
  if (!ok) fail++;
  console.log(ok ? "ok  " : "FAIL", text, "→", JSON.stringify(got));
}
console.log(fail ? `${fail} failures` : "all passed");
if (fail) process.exitCode = 1;
