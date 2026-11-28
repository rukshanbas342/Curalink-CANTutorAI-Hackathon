// Languages the patient can speak with "Ask CuraLink". Separate from the interface language: a
// patient can keep the menus in English and talk to the assistant in Tamil.
//
// A language needs reply strings (here or in messages/) and keywords in lib/voice-os/intents.ts.
// DRAFT: the Tamil strings below are unreviewed and need a Tamil speaker's approval.
import { translate, format, type TranslateFn } from "./I18nProvider";
import {
  INTERFACE_LANGUAGE_CODES,
  findSpokenLanguage,
  isInterfaceLanguage,
  type InterfaceLanguage,
} from "./languages";
import type { MessageKey } from "./messages";

/** Any ISO 639 code. en, fr, es, pa, hi and ta have prepared reply strings; others are translated. */
export type VoiceLanguage = string;

/** Shown in the "Speak in" menu. Patients can also just speak any other language. */
export const VOICE_LANGUAGES: VoiceLanguage[] = [...INTERFACE_LANGUAGE_CODES, "ta", "zh", "yue"];

/** Languages with prepared (reviewed or draft) reply strings. */
export const hasPreparedReplies = (code: string) => isInterfaceLanguage(code) || code === "ta";

export const isVoiceLanguage = (code: string): code is VoiceLanguage => /^[a-z]{2,3}$/.test(code);

const LOCALES: Record<string, string> = {
  yue: "zh-HK",
  zh: "zh-CN",
  ko: "ko-KR",
  ja: "ja-JP",
  vi: "vi-VN",
};
export const voiceLocale = (code: VoiceLanguage) =>
  findSpokenLanguage(code)?.speechLocale ?? LOCALES[code] ?? code;

/** The language's name in its own language, e.g. 粵語, தமிழ். */
export function voiceLanguageName(code: VoiceLanguage): string {
  if (code === "yue") return "粵語";
  const known = findSpokenLanguage(code)?.nativeName;
  if (known) return known;
  try {
    return new Intl.DisplayNames([code], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Only what the assistant says or offers. Menus are not translated into Tamil. */
const ta: Partial<Record<MessageKey, string>> = {
  "nav.documents": "ஆவணங்கள்",
  "status.draft": "இன்னும் அனுப்பப்படவில்லை",
  "status.requested": "கோரப்பட்டது",
  "status.confirmed": "உறுதிசெய்யப்பட்டது",
  "status.declined": "நிராகரிக்கப்பட்டது",
  "status.cancelled": "ரத்துசெய்யப்பட்டது",
  "status.unavailable": "அந்த நேரம் இப்போது கிடைக்கவில்லை",
  "voice.replySpeaking": "சரி, இனி {language} மொழியில் கேட்டுப் பதில் சொல்கிறேன். மெனுக்கள் மாறாது.",
  "voice.replyAnswer": "உங்கள் {document} ஆவணத்திலிருந்து: “{section}”.",
  "voice.replyNotCovered":
    "உங்கள் ஆவணங்களில் இதற்குப் பதில் இல்லை, அதனால் நான் ஊகிக்க மாட்டேன். உங்கள் மருந்தாளுநர் அல்லது சிகிச்சைக் குழுவிடம் கேளுங்கள். அவசரம் என்றால் 911 ஐ அழையுங்கள்.",
  "voice.replyBookDoctor":
    "இதோ {doctor} அவர்களின் கிடைக்கும் நேரங்கள். ஒன்றைத் தேர்ந்தெடுத்து, விவரங்களைச் சரிபார்த்து, உறுதிசெய்யுங்கள். நீங்கள் உறுதிசெய்யும் வரை எதுவும் பதிவு செய்யப்படாது.",
  "voice.checkinStart":
    "உங்கள் தினசரி சரிபார்ப்பைச் செய்வோம். இந்த டெமோவில், உங்கள் பதில்கள் உங்கள் சிகிச்சைக் குழுவுடன் பகிரப்படும். தொடங்கலாமா? ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.",
  "voice.checkinMedicine": "இன்று காலை மருந்தை எடுத்துக்கொண்டீர்களா? ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.",
  "voice.checkinMissedNote":
    "ஒரு வேளை மருந்தைத் தவறவிட்டால், உங்கள் மருந்தாளுநரிடம் கேளுங்கள். ஒரே நேரத்தில் இரண்டு வேளை எடுக்க வேண்டாம்.",
  "voice.checkinBreathing":
    "மருத்துவமனையிலிருந்து வெளியேறியதுடன் ஒப்பிடும்போது உங்கள் மூச்சு எப்படி இருக்கிறது: அதே அல்லது நன்றாக, அல்லது அதிக மூச்சுத் திணறல்?",
  "voice.checkinConfirm":
    "இதோ உங்கள் சரிபார்ப்பு. காலை மருந்து: {medicine}. மூச்சு: {breathing}. இதைச் சேமிக்கட்டுமா? ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.",
  "voice.checkinNotSaved": "சரி. எதுவும் சேமிக்கப்படவில்லை.",
  "voice.checkinRepeat": "மன்னிக்கவும், எனக்குப் புரியவில்லை.",
  "checkin.took": "ஆம், எடுத்துக்கொண்டேன்",
  "checkin.missed": "தவறவிட்டேன் / உறுதியாகத் தெரியவில்லை",
  "checkin.same": "அதே அல்லது நன்றாக",
  "checkin.worse": "வழக்கத்தை விட அதிக மூச்சுத் திணறல்",
  "checkin.complete":
    "உங்கள் சரிபார்ப்பு முடிந்தது, டெமோ மருத்துவர் பார்வையில் தெரியும். கையொப்பமிட்ட வெளியேற்றத் திட்டத்தைத் தொடர்ந்து பின்பற்றுங்கள்.",
  "checkin.flagged":
    "உங்கள் அதிகரித்த மூச்சுத் திணறல் டெமோ மருத்துவர் பார்வையில் குறிக்கப்பட்டுள்ளது. எந்த மருத்துவரும் உண்மையில் தொடர்புகொள்ளப்படவில்லை. புதிய அல்லது மோசமாகும் அறிகுறிகளுக்கு உடனே உங்கள் மருத்துவரைத் தொடர்புகொள்ளுங்கள்.",
  "checkin.emergency":
    "அறிகுறிகள் கடுமையாக அல்லது திடீரென இருந்தால், உடனே 911 ஐ அழையுங்கள். இந்த ஆப்பிற்காகக் காத்திருக்க வேண்டாம்.",
  "voice.replyReading": "உங்கள் {document} ஆவணத்தை {language} மொழியில் படிக்கிறேன்.",
  "voice.replyAllDoctors": "பட்டியலில் {count} டாக்டர்கள் உள்ளனர். மொழி வாரியாக வடிகட்டலாம்.",
  "voice.example1": "எனது டிஸ்சார்ஜ் வழிமுறைகளைப் படி",
  "voice.example2": "எனது அடுத்த சந்திப்பு எப்போது?",
  "voice.example3": "பிரெஞ்சு பேசும் டாக்டரைக் கண்டுபிடி",
  "voice.example4": "எனது மருத்துவ ஆவணங்களைக் காட்டு",
  "voice.replyDocuments": "உங்கள் மருத்துவ ஆவணங்களைத் திறந்துள்ளேன். எது வேண்டும்?",
  "voice.replyReadDocument": "இதோ {language} மொழியில் உங்கள் ஆவணம்: {document}. சத்தமாகப் படிக்கட்டுமா?",
  "voice.replyRecommendations": "உங்கள் மருத்துவரின் பரிந்துரைகளை {language} மொழியில் படிக்கிறேன்.",
  "voice.replyNextAppointment":
    "உங்கள் அடுத்த சந்திப்புக் கோரிக்கை: {doctor}, {date}, {time}. நிலை: {status}.",
  "voice.replyNoAppointment": "உங்களிடம் இன்னும் சந்திப்புக் கோரிக்கைகள் எதுவும் இல்லை. ஒரு டாக்டரைத் தேடலாமா?",
  "voice.replyBook":
    "சந்திப்புகள் பக்கத்தைத் திறந்துள்ளேன். டாக்டரையும் நேரத்தையும் தேர்ந்தெடுத்து, விவரங்களைச் சரிபாருங்கள். நீங்கள் உறுதிசெய்யும் வரை எதுவும் பதிவு செய்யப்படாது.",
  "voice.replyFoundDoctors": "{languages} பேசும் டாக்டர்கள் {count} பேர் உள்ளனர்.",
  "voice.replyNoDoctors": "{languages} பேசும் டாக்டர்கள் பட்டியலில் இன்னும் இல்லை. வடிகட்டியை மாற்றிப் பார்க்கலாம்.",
  "voice.replyMedications": "உங்கள் மருந்து வழிமுறைகளை {language} மொழியில் படிக்கிறேன்.",
  "voice.replyEmergency":
    "இது அவசரமாகத் தெரிகிறது. நெஞ்சு வலி, கடுமையான மூச்சுத் திணறல் அல்லது மயக்கம் இருந்தால் உடனே 911 ஐ அழையுங்கள். CuraLink அவசர சேவைகளைத் தொடர்புகொள்ள முடியாது.",
  "voice.replyUnknown":
    "ஆவணங்கள், மருந்துகள், சந்திப்புகள் மற்றும் டாக்டரைத் தேடுவதில் உதவ முடியும். இவற்றில் ஒன்றை முயற்சிக்கவும்:",
  "voice.actionRead": "படிக்கத் தொடங்கு",
  "voice.actionOpen": "{document} திற",
  "voice.actionFindDoctor": "டாக்டரைத் தேடு",
  "voice.actionAppointments": "சந்திப்புகளைப் பார்",
  "voice.actionDoctors": "டாக்டர்களைக் காட்டு",
};

/** translate() for anything the assistant says, including languages the menus don't have. */
export function translateVoice(language: VoiceLanguage): TranslateFn {
  if (isInterfaceLanguage(language)) return translate(language);
  const fallback = translate("en"); // other languages are translated afterwards (translateReply)
  if (language !== "ta") return fallback;
  return (key, values) => {
    const own = ta[key];
    return own ? format(own, values) : fallback(key, values);
  };
}
