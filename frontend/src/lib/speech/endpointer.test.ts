// node --experimental-strip-types --test src/lib/speech/endpointer.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { createEndpointer } from "./endpointer.ts";

/** Feed a list of [level, milliseconds] segments, sampled every 100 ms; return when it ended. */
function run(segments: [number, number][]) {
  const e = createEndpointer(0);
  let t = 0;
  for (const [level, ms] of segments)
    for (let i = 0; i < ms; i += 100) {
      t += 100;
      const r = e.feed(level * (0.9 + 0.2 * Math.random()), t);
      if (r !== "listening") return { result: r, at: t };
    }
  return { result: "listening", at: t };
}

test("quiet room: stops about a second after the patient stops", () => {
  const { result, at } = run([
    [0.004, 500],
    [0.12, 3000],
    [0.004, 5000],
  ]);
  assert.equal(result, "done");
  assert.ok(at >= 4400 && at <= 5000, `stopped at ${at}`);
});

test("noisy room (fan, loud mic): still stops", () => {
  // Background 0.04 is above the old fixed 0.025 threshold, which listened forever.
  const { result, at } = run([
    [0.04, 500],
    [0.2, 3000],
    [0.04, 5000],
  ]);
  assert.equal(result, "done");
  assert.ok(at <= 5200, `stopped at ${at}`);
});

test("short pauses between words don't end it", () => {
  const { result, at } = run([
    [0.005, 500],
    [0.12, 1500],
    [0.005, 600],
    [0.12, 1500],
    [0.005, 3000],
  ]);
  assert.equal(result, "done");
  assert.ok(at > 4100, `ended too early at ${at}`);
});

test("nothing said: gives up", () => {
  assert.equal(run([[0.004, 9000]]).result, "no-speech");
});

test("never longer than the maximum", () => {
  const { result, at } = run([
    [0.004, 500],
    [0.15, 30000],
  ]);
  assert.equal(result, "done");
  assert.ok(at <= 15100);
});
