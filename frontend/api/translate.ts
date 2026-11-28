// Vercel Function: POST /api/translate { texts, language } -> { texts }
// Translates Ask CuraLink's own short app messages (not medical documents) into languages the app
// has no prepared strings for, such as Mandarin or Cantonese. Names, numbers, dates and "911" are
// kept. Uses OPENAI_API_KEY; without it returns 503 and the app shows English.

const MAX_TEXTS = 12;
const MAX_CHARS = 3000;
const DEFAULT_MODEL = "gpt-4o-mini";

const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export async function POST(request: Request): Promise<Response> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return json(503, { error: "Translation is not configured." });
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return json(403, { error: "Forbidden." });

  let body: { texts?: unknown; language?: unknown };
  try {
    body = await request.json();
  } catch {
    return json(400, { error: "Send JSON: { texts, language }." });
  }
  const language = typeof body.language === "string" ? body.language.trim() : "";
  const texts = Array.isArray(body.texts) ? body.texts.filter((t) => typeof t === "string") : [];
  if (!/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(language))
    return json(400, { error: "Bad language." });
  if (!texts.length || texts.length > MAX_TEXTS || texts.join("").length > MAX_CHARS)
    return json(413, { error: "Too much text." });

  let upstream: Response;
  try {
    upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL?.trim() || DEFAULT_MODEL,
        temperature: 0,
        messages: [
          {
            role: "system",
            content: `Translate each message of a patient health app into the language with code "${language}" (yue = Cantonese in Traditional Chinese, zh = Mandarin in Simplified Chinese). Plain, friendly, faithful. Do not add or remove information or give advice. Keep names, numbers, dates, times and "911" exactly. Return the same number of messages in the same order.`,
          },
          { role: "user", content: JSON.stringify(texts) },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "translations",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["texts"],
              properties: { texts: { type: "array", items: { type: "string" } } },
            },
          },
        },
      }),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    return json(504, { error: "Translation timed out." });
  }
  if (!upstream.ok) return json(502, { error: `Translation failed (${upstream.status}).` });
  try {
    const data = await upstream.json();
    const out = JSON.parse(data.choices[0].message.content).texts as string[];
    if (out.length !== texts.length) throw new Error("count");
    return json(200, { texts: out });
  } catch {
    return json(502, { error: "Translation returned an unexpected answer." });
  }
}
