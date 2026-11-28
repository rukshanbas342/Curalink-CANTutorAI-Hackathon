// Vercel Function: POST /api/intent { text, language? } -> { intent } for "Ask CuraLink".
//
// OpenAI only works out WHICH existing app action the patient asked for. It never writes the
// answer, gives medical advice or sees any record: the app carries out the action and uses its
// own reviewed wording. Only the patient's request text is sent, so use fictional demo data.
//
// Set OPENAI_API_KEY (optionally OPENAI_MODEL) in Vercel > Settings > Environment Variables, with
// no VITE_ prefix. Without it this returns 503 and the app uses its on-device keyword matcher.

const MAX_CHARS = 500;
const DEFAULT_MODEL = "gpt-4o-mini";

const LANGUAGES = ["en", "fr", "es", "pa", "hi", "zh", "yue", "ar", "ta", "ur"] as const;
const INTENTS = [
  "emergency",
  "switch_language",
  "set_speaking_language",
  "open_documents",
  "read_document",
  "next_appointment",
  "book_follow_up",
  "find_doctor",
  "not_covered",
  "start_checkin",
  "unknown",
] as const;
const DOCUMENTS = ["discharge", "medication", "current"] as const;
const SECTIONS = [
  "reason",
  "medicines",
  "recommendations",
  "warning-signs",
  "follow-up",
  "furosemide",
  "ramipril",
  "bisoprolol",
  "missed-dose",
] as const;
const MEDICATION_SECTIONS = ["furosemide", "ramipril", "bisoprolol", "missed-dose"];

const INSTRUCTIONS = `You route requests from a patient using CuraLink, a post-discharge app. The request can be in any language. Pick the single best action. Never answer the request yourself.

Actions:
- emergency: chest pain, trouble breathing, fainting, stroke signs, thoughts of self-harm, or any urgent symptom. Always prefer this when in doubt about urgency.
- switch_language: change the app's menus to another language (language = en, fr, es, pa or hi only).
- set_speaking_language: talk or reply in another language ("speak in Tamil", "answer in French"). Menus stay the same.
- open_documents: show the list of medical documents.
- read_document: read a document, or ANSWER A QUESTION by reading the one section that answers it. Sections:
  discharge: reason (why they were in hospital), medicines (overview of their medicines), recommendations (next steps, daily weighing, salt, walking, rest), warning-signs (when to get help, weight gain, swelling, chest pain), follow-up (follow-up visit)
  medication: furosemide (Furosemide 20 mg: what it is, when to take it), ramipril (Ramipril 5 mg, dizziness), bisoprolol (Bisoprolol 2.5 mg), missed-dose (what to do if a dose is missed)
  Set document to the document the section belongs to. Leave section null to read the whole document. language = the language they want it in, if they named one.
- start_checkin: start, do or complete the daily recovery check-in ("how I'm feeling").
- not_covered: a health or medicine question these sections do not answer (side effects not listed, other drugs, alcohol, diet details, dose changes, symptoms advice). Never guess.
- next_appointment: when is the next appointment, or appointment status.
- book_follow_up: book, schedule or request an appointment, or see a doctor's availability or free times. doctor = the doctor's name if they named one, else null. The directory has: Sarah Chen, James Wilson, Priya Sharma, Michael Lee. Speech recognition often mishears names: map a misheard name to the closest of these (e.g. "seroton", "sara chan", "doctor chin" -> "Sarah Chen").
- find_doctor: find or list doctors. languages = languages the doctor should speak.
- unknown: anything else (weather, chit-chat).

Rules:
- Prefer read_document over open_documents whenever the patient wants to know, hear or understand something (next steps, what to do, which pills, what the doctor said). open_documents is only for "show me my documents / files".
- document "current" only when they say "this document" or "this one". Otherwise use discharge or medication.
- The language the request is written in is NOT a request to change language. Use set_speaking_language or switch_language only when they explicitly ask to speak, reply or switch to a language. Set language on read_document only when they name a language.

Examples:
"what do I do now" -> read_document, discharge, recommendations
"what are my next steps" -> read_document, discharge, recommendations
"இப்போ நான் என்ன பண்ணணும்?" -> read_document, discharge, recommendations
"which pills do I take in the morning" -> read_document, medication
"what are my medications" / "are my medications" / "my medicines" -> read_document, medication
"what is furosemide 20 milligrams" -> read_document, medication, furosemide
"if I miss a dose" / "I forgot my pill" -> read_document, medication, missed-dose
"I feel dizzy when I stand up" -> read_document, medication, ramipril
"can I drink alcohol with my pills" -> not_covered
"explain my doctor's notes in Tamil" -> read_document, discharge, language ta
"when should I go to the emergency room" -> read_document, discharge, warning-signs
"show me my files" -> open_documents
"I want to book an appointment with Sarah Chen" -> book_follow_up, doctor "Sarah Chen"
"what is seroton's availability" / "when is Dr. Chen free" -> book_follow_up, doctor "Sarah Chen"
"tamilil pesu" / "speak Tamil" -> set_speaking_language ta
"mets l'application en français" -> switch_language fr

Language codes: en English, fr French, es Spanish, pa Punjabi, hi Hindi, zh Mandarin, yue Cantonese, ar Arabic, ta Tamil, ur Urdu. For set_speaking_language, any other ISO 639 code is fine too.`;

const nullable = (schema: object) => ({ anyOf: [schema, { type: "null" }] });
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["type", "language", "document", "section", "languages", "spoken_language", "doctor"],
  properties: {
    type: { type: "string", enum: INTENTS },
    language: nullable({ type: "string" }),
    document: nullable({ type: "string", enum: DOCUMENTS }),
    section: nullable({ type: "string", enum: SECTIONS }),
    languages: { type: "array", items: { type: "string", enum: LANGUAGES } },
    doctor: nullable({ type: "string" }),
    spoken_language: {
      type: "string",
      description:
        "ISO 639 code of the language the request is spoken in: en, ta, zh (Mandarin), yue (Cantonese), fr, es, hi, pa, ar, ur, ko, vi, tl, etc. Mixed Tamil and English counts as ta. Chinese with Cantonese words or particles (嘅 咗 喺 係 唔 冇 點 呀 啲 佢 乜 嘢) is yue, not zh.",
    },
  },
};

type Routed = {
  type: (typeof INTENTS)[number];
  language: string | null;
  document: string | null;
  section: string | null;
  languages: string[];
  spoken_language?: string;
  doctor?: string | null;
};

const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

const has = <T extends readonly string[]>(list: T, value: unknown): value is T[number] =>
  typeof value === "string" && (list as readonly string[]).includes(value);

/** Turn the model's answer into an app intent, dropping anything outside the allowed values. */
export function toIntent(routed: Routed) {
  const language =
    typeof routed.language === "string" && /^[a-z]{2,3}$/.test(routed.language)
      ? routed.language
      : undefined;
  switch (routed.type) {
    case "switch_language":
      return language && ["en", "fr", "es", "pa", "hi"].includes(language)
        ? { type: "switch_language", language }
        : language
          ? { type: "set_speaking_language", language }
          : { type: "unknown" };
    case "set_speaking_language":
      return language ? { type: "set_speaking_language", language } : { type: "unknown" };
    case "read_document":
      return {
        type: "read_document",
        document: MEDICATION_SECTIONS.includes(routed.section ?? "")
          ? "medication"
          : has(DOCUMENTS, routed.document)
            ? routed.document
            : "discharge",
        ...(language ? { language } : {}),
        ...(has(SECTIONS, routed.section) ? { section: routed.section } : {}),
      };
    case "find_doctor":
      return {
        type: "find_doctor",
        languages: (routed.languages ?? []).filter((l) => has(LANGUAGES, l)),
      };
    case "book_follow_up":
      return {
        type: "book_follow_up",
        ...(typeof routed.doctor === "string" && routed.doctor.trim()
          ? { doctor: routed.doctor.trim().slice(0, 80) }
          : {}),
      };
    default:
      return { type: has(INTENTS, routed.type) ? routed.type : "unknown" };
  }
}

export async function POST(request: Request): Promise<Response> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return json(503, { error: "Request understanding is not configured." });

  // Light protection against other sites spending our credits. Not a security boundary.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return json(403, { error: "Forbidden." });

  let body: { text?: unknown };
  try {
    body = await request.json();
  } catch {
    return json(400, { error: "Send JSON: { text }." });
  }
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const expect = (body as { expect?: unknown }).expect;
  if (!text) return json(400, { error: "text is required." });
  if (text.length > MAX_CHARS) return json(413, { error: `At most ${MAX_CHARS} characters.` });

  // Answer to a check-in question: classify it, nothing else.
  if (expect === "yes_no" || expect === "breathing") {
    const options =
      expect === "breathing"
        ? ["same", "worse", "cancel", "unclear"]
        : ["yes", "no", "unsure", "cancel", "unclear"];
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL?.trim() || DEFAULT_MODEL,
          temperature: 0,
          messages: [
            {
              role: "system",
              content:
                expect === "breathing"
                  ? "A patient, in any language, answers: how is your breathing compared with when you left hospital? Classify: same (same or better), worse (more breathless), cancel (wants to stop), unclear."
                  : "A patient, in any language, answers a yes/no question in a health check-in. Classify: yes, no, unsure, cancel (wants to stop the check-in), unclear.",
            },
            { role: "user", content: text },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "answer",
              strict: true,
              schema: {
                type: "object",
                additionalProperties: false,
                required: ["answer"],
                properties: { answer: { type: "string", enum: options } },
              },
            },
          },
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return json(502, { error: `Classification failed (${res.status}).` });
      const data = await res.json();
      const { answer } = JSON.parse(data.choices[0].message.content);
      return json(200, { answer: options.includes(answer) ? answer : "unclear" });
    } catch {
      return json(504, { error: "Classification timed out." });
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL?.trim() || DEFAULT_MODEL,
        temperature: 0,
        messages: [
          { role: "system", content: INSTRUCTIONS },
          { role: "user", content: text },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "curalink_intent", strict: true, schema: SCHEMA },
        },
      }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return json(504, { error: "Request understanding timed out." });
  }
  if (!upstream.ok)
    return json(502, { error: `Request understanding failed (${upstream.status}).` });
  try {
    const data = await upstream.json();
    const routed = JSON.parse(data.choices[0].message.content) as Routed;
    // Accept "en", "en-US" or "EN"; anything else is ignored.
    const code = (routed.spoken_language ?? "").toLowerCase().split(/[-_]/)[0];
    let spoken = /^[a-z]{2,3}$/.test(code) ? code : undefined;
    // Models often label Cantonese as Mandarin; Cantonese-only words settle it.
    if (spoken === "zh" && /[嘅咗喺係唔冇點呀啲佢乜嘢哋]/.test(text)) spoken = "yue";
    const intent = toIntent(routed);
    if (spoken === "yue" && intent.type === "read_document" && intent.language === "zh")
      intent.language = "yue";
    return json(200, { intent, spoken });
  } catch {
    return json(502, { error: "Request understanding returned an unexpected answer." });
  }
}
