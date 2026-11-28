// Tests for /api/intent with a fake OpenAI. No network or real key is used.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { POST, toIntent } from "./intent.ts";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.OPENAI_API_KEY;
});

const request = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://curalink.runs-on.dev/api/intent", {
    method: "POST",
    headers: { "content-type": "application/json", host: "curalink.runs-on.dev", ...headers },
    body: JSON.stringify(body),
  });

const fakeOpenAI = (answer: object) => {
  let sent: { headers: Headers; body: any } | undefined;
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    sent = { headers: new Headers(init.headers), body: JSON.parse(String(init.body)) };
    return Response.json({ choices: [{ message: { content: JSON.stringify(answer) } }] });
  }) as typeof fetch;
  return () => sent!;
};
const answer = {
  type: "unknown",
  language: null,
  document: null,
  section: null,
  languages: [],
  spoken_language: "en",
};

test("returns 503 without a key, so the app uses its keyword matcher", async () => {
  assert.equal((await POST(request({ text: "Hello" }))).status, 503);
});

test("sends only the request text, with the key in a header", async () => {
  process.env.OPENAI_API_KEY = "test-key";
  const sent = fakeOpenAI({
    ...answer,
    type: "read_document",
    document: "discharge",
    section: "recommendations",
  });
  const res = await POST(request({ text: "what do I do now" }));
  assert.deepEqual(await res.json(), {
    intent: { type: "read_document", document: "discharge", section: "recommendations" },
    spoken: "en",
  });
  assert.equal(sent().headers.get("authorization"), "Bearer test-key");
  assert.equal(sent().body.messages.at(-1).content, "what do I do now");
});

test("rejects other sites and oversized text", async () => {
  process.env.OPENAI_API_KEY = "test-key";
  assert.equal(
    (await POST(request({ text: "hi" }, { origin: "https://evil.example" }))).status,
    403,
  );
  assert.equal((await POST(request({ text: "x".repeat(501) }))).status, 413);
});

test("keeps only allowed values", () => {
  assert.deepEqual(toIntent({ ...answer, type: "switch_language", language: "ta" }), {
    type: "set_speaking_language",
    language: "ta",
  });
  assert.deepEqual(toIntent({ ...answer, type: "find_doctor", languages: ["ta", "klingon"] }), {
    type: "find_doctor",
    languages: ["ta"],
  });
  assert.deepEqual(toIntent({ ...answer, type: "delete_everything" as any }), { type: "unknown" });
});
