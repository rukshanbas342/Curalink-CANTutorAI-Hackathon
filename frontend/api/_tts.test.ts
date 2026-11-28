// Tests for the /api/tts function with a fake ElevenLabs. No network or real key is used.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { POST } from "./tts.ts";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.ELEVENLABS_API_KEY;
  delete process.env.OPENAI_API_KEY;
});

const request = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://curalink.runs-on.dev/api/tts", {
    method: "POST",
    headers: { "content-type": "application/json", host: "curalink.runs-on.dev", ...headers },
    body: JSON.stringify(body),
  });

test("returns 503 without a key, so the site falls back to the browser voice", async () => {
  assert.equal((await POST(request({ text: "Hello" }))).status, 503);
});

test("forwards text to ElevenLabs with the key in a header and clamps speed", async () => {
  process.env.ELEVENLABS_API_KEY = "test-key";
  let sent: { url: string; init: RequestInit } | undefined;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    sent = { url, init };
    return new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "audio/mpeg" } });
  }) as typeof fetch;
  const res = await POST(request({ text: "வணக்கம்", rate: 0.2 }));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "audio/mpeg");
  assert.ok(sent);
  assert.equal((sent.init.headers as Record<string, string>)["xi-api-key"], "test-key");
  assert.ok(!sent.url.includes("test-key"), "key must not appear in the URL");
  const body = JSON.parse(String(sent.init.body));
  assert.equal(body.text, "வணக்கம்");
  assert.equal(body.voice_settings.speed, 0.7);
});

test("rejects empty or oversized text and other sites", async () => {
  process.env.ELEVENLABS_API_KEY = "test-key";
  assert.equal((await POST(request({ text: "  " }))).status, 400);
  assert.equal((await POST(request({ text: "a".repeat(1201) }))).status, 413);
  assert.equal(
    (await POST(request({ text: "Hi" }, { origin: "https://evil.example" }))).status,
    403,
  );
});

test("reports ElevenLabs errors without leaking details", async () => {
  process.env.ELEVENLABS_API_KEY = "test-key";
  globalThis.fetch = (async () => new Response("bad key", { status: 401 })) as typeof fetch;
  const res = await POST(request({ text: "Hi" }));
  assert.equal(res.status, 502);
  assert.ok(!(await res.text()).includes("test-key"));
});

test("uses the OpenAI voice when ElevenLabs is out of credits", async () => {
  process.env.ELEVENLABS_API_KEY = "test-key";
  process.env.OPENAI_API_KEY = "openai-key";
  const called: string[] = [];
  globalThis.fetch = (async (url: string) => {
    called.push(new URL(url).host);
    return new URL(url).host === "api.elevenlabs.io"
      ? new Response('{"detail":{"code":"quota_exceeded"}}', { status: 401 })
      : new Response(new Uint8Array([9]), { headers: { "content-type": "audio/mpeg" } });
  }) as typeof fetch;
  const res = await POST(request({ text: "வணக்கம்" }));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("x-voice"), "openai");
  assert.deepEqual(called, ["api.elevenlabs.io", "api.openai.com"]);
});
