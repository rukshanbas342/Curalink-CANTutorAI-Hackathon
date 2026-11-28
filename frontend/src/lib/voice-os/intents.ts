// On-device intent parser: keyword rules in English, French, Spanish, Punjabi, Hindi and Tamil.
// It's the offline stand-in for the real Voice OS. Replace it by implementing VoiceOSAdapter.
// Self-contained (type-only imports) so it can be smoke-tested with `node src/lib/voice-os/intents.test.ts`.
import type { InterfaceLanguage } from "../../i18n/languages";
import type { VoiceIntent, VoiceOSAdapter } from "./types";

/** Lowercase and strip Latin accents only; Indic vowel signs are kept. */
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’'"“”«»¿?¡!.,]/g, " ");

/** Language names a patient might say, in every supported interface language. */
const LANGUAGE_WORDS: Record<string, string[]> = {
  en: ["english", "anglais", "ingles", "ਅੰਗਰੇਜ਼ੀ", "ਅੰਗਰੇਜੀ", "अंग्रेज़ी", "अंग्रेजी", "ஆங்கில"],
  fr: [
    "french",
    "francais",
    "frances",
    "ਫ੍ਰੈਂਚ",
    "ਫਰੈਂਚ",
    "ਫ਼ਰਾਂਸੀਸੀ",
    "फ़्रेंच",
    "फ्रेंच",
    "फ्रांसीसी",
    "பிரெஞ்ச",
    "ஃப்ரெஞ்ச",
    "பிரஞ்ச",
    "ஃபிரெஞ்ச",
  ],
  es: ["spanish", "espagnol", "espanol", "castellano", "ਸਪੈਨਿਸ਼", "स्पेनिश", "स्पैनिश", "ஸ்பானிஷ", "ஸ்பானிய"],
  pa: ["punjabi", "panjabi", "pendjabi", "panyabi", "punyabi", "ਪੰਜਾਬੀ", "पंजाबी", "பஞ்சாபி"],
  hi: ["hindi", "ਹਿੰਦੀ", "हिंदी", "हिन्दी", "ஹிந்தி", "இந்தி"],
  zh: [
    "mandarin",
    "chinese",
    "chinois",
    "chino",
    "ਮੈਂਡਰਿਨ",
    "ਚੀਨੀ",
    "मंदारिन",
    "चीनी",
    "மாண்டரின்",
    "சீன மொழி",
  ],
  ar: ["arabic", "arabe", "ਅਰਬੀ", "अरबी", "அரபு"],
  ta: ["tamil", "tamoul", "ਤਮਿਲ", "तमिल", "தமிழ", "ਤਾਮਿਲ"],
  ur: ["urdu", "ourdou", "ਉਰਦੂ", "उर्दू", "உருது"],
};

const INTERFACE_CODES: InterfaceLanguage[] = ["en", "fr", "es", "pa", "hi"];
/** Languages the assistant can listen and reply in (see i18n/voiceLanguages.ts). */
const VOICE_CODES = [...INTERFACE_CODES, "ta"];

const has = (text: string, words: string[]) =>
  words.some((w) => text.includes(normalize(w).trim()));

/** Whole-word match, so "medical" doesn't count as "medica" (doctor) and ਡਾਕਟਰੀ isn't ਡਾਕਟਰ. */
const hasWord = (text: string, words: string[]) =>
  words.some((w) =>
    new RegExp(`(?<![\\p{L}\\p{M}])${normalize(w).trim()}(?![\\p{L}\\p{M}])`, "u").test(text),
  );

/** Every language named in the utterance, in the order spoken. */
export function languagesMentioned(text: string): string[] {
  const t = normalize(text);
  return Object.entries(LANGUAGE_WORDS)
    .map(([code, words]) => ({
      code,
      at: Math.min(...words.map((w) => t.indexOf(normalize(w).trim())).filter((i) => i >= 0)),
    }))
    .filter((m) => Number.isFinite(m.at))
    .sort((a, b) => a.at - b.at)
    .map((m) => m.code);
}

const WORDS = {
  emergency: [
    "chest pain",
    "can't breathe",
    "cant breathe",
    "cannot breathe",
    "can not breathe",
    "fainted",
    "fainting",
    "passing out",
    "douleur thoracique",
    "douleur a la poitrine",
    "je ne peux pas respirer",
    "dolor de pecho",
    "dolor en el pecho",
    "no puedo respirar",
    "ਛਾਤੀ ਵਿੱਚ ਦਰਦ",
    "ਛਾਤੀ ਦਰਦ",
    "ਸਾਹ ਨਹੀਂ ਆ ਰਿਹਾ",
    "सीने में दर्द",
    "छाती में दर्द",
    "साँस नहीं आ रही",
    "सांस नहीं आ रही",
    "நெஞ்சு வலி",
    "நெஞ்சுவலி",
    "மார்பு வலி",
    "மூச்சு விட முடியவில்லை",
    "மூச்சு விட முடியல",
    "மூச்சுத் திணறல்",
    "மயங்கி விழு",
  ],
  switchLanguage: [
    "switch to",
    "switch language",
    "change language",
    "change the language",
    "set language",
    "passe en",
    "passer en",
    "mets en",
    "changer de langue",
    "change la langue",
    "cambia a",
    "cambiar a",
    "cambia el idioma",
    "cambiar el idioma",
    "ਵਿੱਚ ਬਦਲੋ",
    "ਭਾਸ਼ਾ ਬਦਲੋ",
    "में बदलो",
    "में बदलें",
    "भाषा बदलो",
    "भाषा बदलें",
    "மொழிக்கு மாற்று",
    "க்கு மாற்று",
    "மொழியை மாற்று",
  ],
  // "Speak in Tamil": changes the language spoken with the assistant, not the menus.
  speakIn: [
    "speak in",
    "speak to me in",
    "talk in",
    "talk to me in",
    "reply in",
    "answer in",
    "let's speak",
    "lets speak",
    "parle en",
    "parle-moi en",
    "parle moi en",
    "parlons en",
    "reponds en",
    "habla en",
    "hablame en",
    "hablemos en",
    "responde en",
    "ਵਿੱਚ ਗੱਲ ਕਰੋ",
    "ਵਿੱਚ ਬੋਲੋ",
    "में बात करो",
    "में बोलो",
    "ல் பேசு",
    "ல் பேசலாம்",
    "ல் பதில் சொல்",
  ],
  // Matched as whole words (see hasWord).
  doctor: [
    "doctor",
    "doctors",
    "physician",
    "medecin",
    "medecins",
    "docteur",
    "medico",
    "medicos",
    "medica",
    "doctora",
    "ਡਾਕਟਰ",
    "ਡਾਕਟਰਾਂ",
    "डॉक्टर",
    "डॉक्टरों",
    "डाक्टर",
    "டாக்டர்",
    "டாக்டரை",
    "டாக்டர்கள்",
    "டாக்டர்களை",
    "மருத்துவர்",
    "மருத்துவரை",
    "மருத்துவர்கள்",
    "மருத்துவர்களை",
  ],
  current: [
    "this document",
    "this one",
    "ce document",
    "este documento",
    "ਇਹ ਦਸਤਾਵੇਜ਼",
    "यह दस्तावेज़",
    "यह दस्तावेज",
    "இந்த ஆவண",
  ],
  speaks: [
    "speak",
    "speaks",
    "who knows",
    "parle",
    "parlant",
    "habla",
    "hablan",
    "ਬੋਲ",
    "बोल",
    "பேசும்",
    "பேசுகிற",
    "பேசக்கூடிய",
  ],
  appointment: [
    "appointment",
    "rendez-vous",
    "rendez vous",
    "rdv",
    "cita",
    "consulta",
    "ਮੁਲਾਕਾਤ",
    "ਅਪੌਇੰਟਮੈਂਟ",
    "अपॉइंटमेंट",
    "मुलाकात",
    "சந்திப்ப",
    "அப்பாயின்ட்",
    "அப்பாயிண்ட்",
  ],
  next: [
    "next",
    "when",
    "upcoming",
    "prochain",
    "quand",
    "proxima",
    "proximo",
    "cuando",
    "ਅਗਲੀ",
    "ਕਦੋਂ",
    "अगला",
    "अगली",
    "कब",
    "அடுத்த",
    "எப்போது",
    "எப்ப",
  ],
  book: [
    "book",
    "follow-up",
    "follow up",
    "followup",
    "schedule",
    "make an",
    "need an",
    "request",
    "reserver",
    "suivi",
    "reservar",
    "agendar",
    "seguimiento",
    "ਬੁੱਕ",
    "ਫਾਲੋ",
    "बुक",
    "फ़ॉलो",
    "फॉलो",
    "முன்பதிவு",
    "பதிவு செய்",
    "புக்",
  ],
  medication: [
    "prescription",
    "medication",
    "medicine",
    "medicines",
    "pills",
    "tablets",
    "drug",
    "ordonnance",
    "medicament",
    "receta",
    "medicamento",
    "pastilla",
    "ਦਵਾਈ",
    "ਪਰਚੀ",
    "दवा",
    "दवाई",
    "पर्चा",
    "पर्ची",
    "மருந்து",
    "மாத்திரை",
  ],
  discharge: [
    "discharge",
    "summary",
    "instructions",
    "after leaving",
    "leaving the hospital",
    "left the hospital",
    "after the hospital",
    "got discharged",
    "sortie",
    "resume",
    "consignes",
    "alta",
    "resumen",
    "instrucciones",
    "ਛੁੱਟੀ",
    "ਹਦਾਇਤਾਂ",
    "डिस्चार्ज",
    "निर्देश",
    "सारांश",
    "छुट्टी",
    "டிஸ்சார்ஜ்",
    "வெளியேற்ற",
    "சுருக்கம்",
    "வழிமுறை",
    "அறிவுறுத்தல்",
    "மருத்துவமனையிலிருந்து",
  ],
  recommendations: [
    "next steps",
    "next step",
    "what should i do",
    "what do i need to do",
    "what do i do now",
    "what now",
    "prochaines etapes",
    "que dois-je faire",
    "que dois je faire",
    "proximos pasos",
    "que debo hacer",
    "que tengo que hacer",
    "ਅਗਲੇ ਕਦਮ",
    "ਮੈਨੂੰ ਕੀ ਕਰਨਾ",
    "अगले कदम",
    "मुझे क्या करना",
    "அடுத்து என்ன",
    "அடுத்த படி",
    "என்ன செய்ய வேண்டும்",
    "recommend",
    "advice",
    "advise",
    "recommand",
    "conseil",
    "recomend",
    "consejo",
    "ਸਿਫ਼ਾਰਸ਼",
    "ਸਿਫਾਰਸ਼",
    "ਸਲਾਹ",
    "सलाह",
    "सिफ़ारिश",
    "सिफारिश",
    "பரிந்துரை",
    "ஆலோசனை",
  ],
  documents: [
    "document",
    "records",
    "files",
    "paperwork",
    "documento",
    "ਦਸਤਾਵੇਜ਼",
    "ਦਸਤਾਵੇਜ",
    "दस्तावेज़",
    "दस्तावेज",
    "कागज़",
    "ஆவண",
  ],
};

/** "Sarah Chen" / "Dr. Lee": the doctor named in the request, for booking with them. */
const DOCTOR_NAMES = [
  "sarah chen",
  "chen",
  "james wilson",
  "wilson",
  "priya sharma",
  "sharma",
  "michael lee",
  "lee",
];
const namedDoctor = (utterance: string) =>
  DOCTOR_NAMES.find((n) => new RegExp(`\\b${n}\\b`, "i").test(utterance));

export function parseIntent(utterance: string): VoiceIntent {
  const t = ` ${normalize(utterance)} `;
  const languages = languagesMentioned(utterance);

  // Safety first: urgent symptoms always get the emergency answer.
  if (has(t, WORDS.emergency) || /\b911\b/.test(t)) return { type: "emergency" };

  // Daily check-in.
  if (
    /check[\s-]?in|how i(?:'| a)m feeling|bilan|control diario|சரிபார்ப்பு|செக் இன்|ਚੈੱਕ|चेक[\s-]?इन|签到|報到/.test(
      t,
    )
  )
    return { type: "start_checkin" };

  const mentionsDocument =
    has(t, WORDS.discharge) ||
    has(t, WORDS.medication) ||
    has(t, WORDS.documents) ||
    has(t, WORDS.recommendations);

  // "Speak in Tamil" / "Switch to Tamil" (Tamil has no menus): the assistant's language only.
  const voiceTarget = languages.find((l) => VOICE_CODES.includes(l));
  if (voiceTarget && !mentionsDocument && !hasWord(t, WORDS.doctor)) {
    if (has(t, WORDS.speakIn)) return { type: "set_speaking_language", language: voiceTarget };
    if (has(t, WORDS.switchLanguage) && !(INTERFACE_CODES as string[]).includes(voiceTarget))
      return { type: "set_speaking_language", language: voiceTarget };
  }

  // "Switch to French" (but not "read this document in Punjabi").
  const interfaceTarget = languages.find((l): l is InterfaceLanguage =>
    (INTERFACE_CODES as string[]).includes(l),
  );
  if (
    interfaceTarget &&
    has(t, WORDS.switchLanguage) &&
    !mentionsDocument &&
    !hasWord(t, WORDS.doctor)
  )
    return { type: "switch_language", language: interfaceTarget };

  // Doctors who speak a language: "Find a doctor who speaks English and French".
  const wantsDoctor = hasWord(t, WORDS.doctor) && !has(t, WORDS.book) && !has(t, WORDS.appointment);
  if (wantsDoctor && (languages.length || has(t, WORDS.speaks)) && !mentionsDocument)
    return { type: "find_doctor", languages };
  if (has(t, WORDS.speaks) && languages.length && !mentionsDocument)
    return { type: "find_doctor", languages };

  // Appointments.
  // "Dr. Chen's availability" / "when is Sarah free": open that doctor's times.
  if (/availab|free time|open time|disponib/.test(t) && namedDoctor(utterance))
    return { type: "book_follow_up", doctor: namedDoctor(utterance) };
  if (has(t, WORDS.appointment) && has(t, WORDS.next) && !has(t, WORDS.book))
    return { type: "next_appointment" };
  if (
    has(t, WORDS.book) &&
    (has(t, WORDS.appointment) ||
      hasWord(t, WORDS.doctor) ||
      /follow|suivi|seguimiento|ਫਾਲੋ|फ़ॉलो|फॉलो|பின்தொடர்/.test(t))
  )
    return { type: "book_follow_up", doctor: namedDoctor(utterance) };
  if (has(t, WORDS.appointment)) return { type: "next_appointment" };

  // Documents. Medication beats discharge ("read my medication instructions").
  const docLanguage = languages[0];
  // A question about one medicine, or a missed dose: read just that part.
  const medicine = ["furosemide", "ramipril", "bisoprolol"].find((m) => t.includes(m));
  if (
    /\b(miss|missed|forgot|forget)\b/.test(t) &&
    /\b(dose|pill|tablet|medicine|medication)/.test(t)
  )
    return {
      type: "read_document",
      document: "medication",
      section: "missed-dose",
      language: docLanguage,
    };
  if (medicine)
    return {
      type: "read_document",
      document: "medication",
      section: medicine,
      language: docLanguage,
    };
  if (has(t, WORDS.recommendations))
    return {
      type: "read_document",
      document: "discharge",
      section: "recommendations",
      language: docLanguage,
    };
  if (has(t, WORDS.medication))
    return { type: "read_document", document: "medication", language: docLanguage };
  if (has(t, WORDS.discharge))
    return { type: "read_document", document: "discharge", language: docLanguage };
  if (has(t, WORDS.current) || (has(t, WORDS.documents) && docLanguage))
    return { type: "read_document", document: "current", language: docLanguage };
  if (has(t, WORDS.documents)) return { type: "open_documents" };

  // "Find a doctor" with no language.
  if (wantsDoctor) return { type: "find_doctor", languages };

  // A bare language name ("Punjabi") is most likely a language switch.
  if (interfaceTarget && t.trim().split(/\s+/).length <= 3)
    return { type: "switch_language", language: interfaceTarget };
  if (voiceTarget && t.trim().split(/\s+/).length <= 3)
    return { type: "set_speaking_language", language: voiceTarget };

  return { type: "unknown" };
}

/** Default adapter: understands requests on the device, no network. */
export const onDeviceVoiceOS: VoiceOSAdapter = {
  mode: "on-device",
  async interpret(utterance) {
    await new Promise((r) => setTimeout(r, 350)); // Lets the processing state register visibly.
    return parseIntent(utterance);
  },
};
