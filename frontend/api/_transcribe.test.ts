// Tests for /api/transcribe with a fake OpenAI. No network or real key is used.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { GET, POST } from "./transcribe.ts";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.OPENAI_API_KEY;
});

const request = (body: BodyInit, type = "audio/webm", headers: Record<string, string> = {}) =>
  new Request("https://curalink.runs-on.dev/api/transcribe", {
    method: "POST",
    headers: { "content-type": type, host: "curalink.runs-on.dev", ...headers },
    body,
  });

test("reports whether it is configured, and 503 without a key", async () => {
  assert.deepEqual(await GET().json(), { configured: false });
  assert.equal((await POST(request(new Uint8Array([1])))).status, 503);
});

test("forwards the recording and returns the text", async () => {
  process.env.OPENAI_API_KEY = "test-key";
  let sent: FormData | undefined;
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    sent = init.body as FormData;
    return Response.json({ text: " அடுத்து என்ன செய்யணும், next steps " });
  }) as typeof fetch;
  const res = await POST(request(new Uint8Array([1, 2, 3])));
  assert.deepEqual(await res.json(), { text: "அடுத்து என்ன செய்யணும், next steps" });
  assert.equal((sent!.get("file") as File).name, "request.webm");
});

test("rejects other sites, non-audio and empty bodies", async () => {
  process.env.OPENAI_API_KEY = "test-key";
  assert.equal(
    (await POST(request(new Uint8Array([1]), "audio/webm", { origin: "https://evil.example" })))
      .status,
    403,
  );
  assert.equal((await POST(request("hello", "text/plain"))).status, 415);
  assert.equal((await POST(request(new Uint8Array([])))).status, 400);
});
