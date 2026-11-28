// Translates an assistant reply (text and button labels) through /api/translate, for languages the
// app has no prepared strings for. On any failure the English reply is kept.
import type { VoiceReply } from "./types";

export async function translateReply(reply: VoiceReply): Promise<VoiceReply> {
  const labels = reply.actions?.map((a) => a.label) ?? [];
  try {
    const res = await fetch("/api/translate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ texts: [reply.text, ...labels], language: reply.language }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const { texts } = (await res.json()) as { texts: string[] };
    return {
      ...reply,
      text: texts[0],
      actions: reply.actions?.map((a, i) => ({ ...a, label: texts[i + 1] ?? a.label })),
    };
  } catch {
    return { ...reply, language: "en", locale: "en-CA" };
  }
}
