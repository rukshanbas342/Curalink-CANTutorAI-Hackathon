// Voice check-in: understanding the patient's answers to the check-in questions.
// Local keywords first (fast, offline), then /api/intent (OpenAI) for anything else, in any language.

export type CheckinStep = "consent" | "medicine" | "breathing" | "confirm";
export type CheckinState = {
  step: CheckinStep;
  medicine?: "took" | "missed";
  breathing?: "same" | "worse";
};
export type CheckinAnswer = "yes" | "no" | "same" | "worse" | "unsure" | "cancel";
export type CheckinQuestion = "yes_no" | "breathing";

const norm = (s: string) => ` ${s.toLowerCase().replace(/[.,!?¿¡。，！？]/g, " ")} `;
const any = (t: string, words: string[]) => words.some((w) => t.includes(w));

const CANCEL = [
  " stop ",
  " cancel",
  "never mind",
  " annuler",
  " arrête",
  " cancelar",
  " para ",
  "நிறுத்து",
  "ரத்து",
  "ਰੱਦ",
  "रद्द",
  "取消",
  "唔要",
];
const UNSURE = [
  "not sure",
  "don't know",
  "dont know",
  "unsure",
  "je ne sais pas",
  "no sé",
  "no se ",
  "தெரியல",
  "தெரியவில்லை",
  "ਪਤਾ ਨਹੀਂ",
  "पता नहीं",
  "唔知",
  "不知道",
];
const NO = [
  " no ",
  " nope",
  " not ",
  " didn't",
  " didnt",
  " haven't",
  " havent",
  " missed",
  " forgot",
  " non ",
  " pas ",
  " nada",
  "இல்லை",
  "இல்ல",
  "ਨਹੀਂ",
  "नहीं",
  "没有",
  "冇",
  "唔係",
  "不是",
  "没",
];
const YES = [
  " yes",
  " yeah",
  " yep",
  " sure",
  " ok ",
  " okay",
  " i did",
  " i have",
  " took",
  " oui",
  " sí",
  " si ",
  " claro",
  "ஆம்",
  "ஆமா",
  "சரி",
  "எடுத்தேன்",
  "ਹਾਂ",
  "हाँ",
  "हां",
  "是",
  "係",
  "好",
  "有",
];
const WORSE = [
  "worse",
  "breathless",
  "short of breath",
  "harder",
  "pire",
  "essouffl",
  "peor",
  "falta de aire",
  "மோசம்",
  "திணறல்",
  "கஷ்டம்",
  "ਬਦਤਰ",
  "ਸਾਹ ਚੜ੍ਹ",
  "बदतर",
  "सांस फूल",
  "差",
  "喘",
];
const SAME = [
  "same",
  "better",
  "fine",
  "good",
  "normal",
  "okay",
  "pareil",
  "mieux",
  "igual",
  "mejor",
  "அதே",
  "நல்லா",
  "நன்றாக",
  "பரவாயில்லை",
  "ਉਹੀ",
  "ਬਿਹਤਰ",
  "वैसी",
  "बेहतर",
  "一样",
  "好啲",
  "好些",
  "冇事",
];

export function classifyLocally(
  text: string,
  question: CheckinQuestion,
): CheckinAnswer | undefined {
  const t = norm(text);
  if (any(t, CANCEL)) return "cancel";
  if (question === "breathing") {
    if (any(t, WORSE)) return "worse";
    if (any(t, SAME)) return "same";
    return undefined;
  }
  if (any(t, UNSURE)) return "unsure";
  const no = any(t, NO);
  const yes = any(t, YES);
  if (no && !yes) return "no";
  if (yes && !no) return "yes";
  return undefined;
}

export async function classifyAnswer(
  text: string,
  question: CheckinQuestion,
): Promise<CheckinAnswer | undefined> {
  const local = classifyLocally(text, question);
  if (local) return local;
  try {
    const res = await fetch("/api/intent", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, expect: question }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return undefined;
    const { answer } = (await res.json()) as { answer?: CheckinAnswer | "unclear" };
    return answer && answer !== "unclear" ? answer : undefined;
  } catch {
    return undefined;
  }
}
