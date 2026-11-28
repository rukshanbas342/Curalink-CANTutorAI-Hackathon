// Public healthcare websites a clinician approved for the demo patient (fictional approval).
//
// Rules:
// - Public pages only. Never list patient records, private documents or signed-in URLs here,
//   and never send them to an outside analysis service.
// - Descriptions say what the page is; they are not medical advice. English is the original;
//   other languages are DRAFT machine translations until a fluent speaker reviews them.
// - `analysis` holds a real Advance Labs website-discoverability result once that server-side
//   integration exists. It is null until then, and the UI says so instead of inventing a score.
// URLs were checked to load (HTTP 200) on 2026-11-28.

export type ResourceAnalysis = {
  source: "advance-labs";
  checkedAt: string;
  /** Short readable result from the analysis tool, shown as-is. */
  summary: string;
};

export type TrustedResource = {
  id: string;
  url: string;
  publisher: string;
  /** Page title as published (original language). */
  title: string;
  /** Description per interface language; "en" is the original. */
  description: Partial<Record<string, string>>;
  approvedBy: string;
  approvedOn: string;
  analysis: ResourceAnalysis | null;
};

export const trustedResources: TrustedResource[] = [
  {
    id: "medlineplus-heart-failure",
    url: "https://medlineplus.gov/heartfailure.html",
    publisher: "MedlinePlus · U.S. National Library of Medicine",
    title: "Heart Failure",
    description: {
      en: "A plain-language overview of heart failure from the U.S. National Library of Medicine: causes, symptoms and treatment.",
      fr: "Présentation en langage simple de l’insuffisance cardiaque par la National Library of Medicine des États-Unis : causes, symptômes et traitement.",
      es: "Explicación sencilla de la insuficiencia cardíaca de la Biblioteca Nacional de Medicina de EE. UU.: causas, síntomas y tratamiento.",
      pa: "ਅਮਰੀਕਾ ਦੀ ਨੈਸ਼ਨਲ ਲਾਇਬ੍ਰੇਰੀ ਆਫ਼ ਮੈਡੀਸਨ ਵੱਲੋਂ ਦਿਲ ਦੀ ਅਸਫਲਤਾ ਬਾਰੇ ਸੌਖੀ ਭਾਸ਼ਾ ਵਿੱਚ ਜਾਣਕਾਰੀ: ਕਾਰਨ, ਲੱਛਣ ਅਤੇ ਇਲਾਜ।",
      hi: "अमेरिका की नेशनल लाइब्रेरी ऑफ़ मेडिसिन की ओर से हार्ट फ़ेल्योर के बारे में सरल भाषा में जानकारी: कारण, लक्षण और इलाज।",
      ta: "அமெரிக்க தேசிய மருத்துவ நூலகத்தின் இதய செயலிழப்பு பற்றிய எளிய மொழி விளக்கம்: காரணங்கள், அறிகுறிகள் மற்றும் சிகிச்சை.",
    },
    approvedBy: "Dr. Sarah Chen",
    approvedOn: "2026-11-27",
    analysis: null,
  },
  {
    id: "medlineplus-heart-failure-languages",
    url: "https://medlineplus.gov/languages/heartfailure.html",
    publisher: "MedlinePlus · U.S. National Library of Medicine",
    title: "Heart Failure: MedlinePlus Multiple Languages",
    description: {
      en: "Heart failure handouts from MedlinePlus in many languages, to read or print.",
      fr: "Fiches sur l’insuffisance cardiaque de MedlinePlus dans de nombreuses langues, à lire ou à imprimer.",
      es: "Folletos sobre la insuficiencia cardíaca de MedlinePlus en muchos idiomas, para leer o imprimir.",
      pa: "MedlinePlus ਵੱਲੋਂ ਕਈ ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ ਦਿਲ ਦੀ ਅਸਫਲਤਾ ਬਾਰੇ ਪਰਚੇ, ਪੜ੍ਹਨ ਜਾਂ ਛਾਪਣ ਲਈ।",
      hi: "MedlinePlus की ओर से कई भाषाओं में हार्ट फ़ेल्योर से जुड़ी पुस्तिकाएँ, पढ़ने या प्रिंट करने के लिए।",
      ta: "பல மொழிகளில் MedlinePlus வழங்கும் இதய செயலிழப்பு கையேடுகள், படிக்க அல்லது அச்சிட.",
    },
    approvedBy: "Dr. Sarah Chen",
    approvedOn: "2026-11-27",
    analysis: null,
  },
  {
    id: "heart-and-stroke-heart-failure",
    url: "https://www.heartandstroke.ca/heart-disease/conditions/heart-failure",
    publisher: "Heart and Stroke Foundation of Canada",
    title: "Heart failure",
    description: {
      en: "The Heart and Stroke Foundation of Canada’s information page about heart failure.",
      fr: "La page d’information sur l’insuffisance cardiaque de la Fondation des maladies du cœur et de l’AVC du Canada.",
      es: "La página informativa sobre la insuficiencia cardíaca de la Heart and Stroke Foundation de Canadá.",
      pa: "ਕੈਨੇਡਾ ਦੀ Heart and Stroke Foundation ਦਾ ਦਿਲ ਦੀ ਅਸਫਲਤਾ ਬਾਰੇ ਜਾਣਕਾਰੀ ਪੰਨਾ।",
      hi: "कनाडा की Heart and Stroke Foundation का हार्ट फ़ेल्योर से जुड़ा जानकारी पेज।",
      ta: "கனடாவின் Heart and Stroke Foundation வழங்கும் இதய செயலிழப்பு பற்றிய தகவல் பக்கம்.",
    },
    approvedBy: "Dr. Sarah Chen",
    approvedOn: "2026-11-27",
    analysis: null,
  },
];
