// Decides when the patient has finished speaking, from microphone loudness samples (~every 100 ms).
// Speech and silence are judged against the room's own background noise, measured first, so a fan
// or a loud microphone doesn't keep it listening forever.

export type EndpointResult = "listening" | "done" | "no-speech";

export const ENDPOINT = {
  calibrateMs: 400, // measure background noise first
  silenceMs: 1000, // pause that ends the request
  noSpeechMs: 7000, // nothing said
  maxMs: 15000, // a request is a sentence or two
};

export function createEndpointer(start: number, options = ENDPOINT) {
  const calibration: number[] = [];
  let floor = 0.005;
  let peak = 0;
  let heardAt = 0;
  let quietSince = 0;
  return {
    get heard() {
      return heardAt > 0;
    },
    feed(level: number, now: number): EndpointResult {
      if (now - start < options.calibrateMs) {
        calibration.push(level);
        floor = Math.max(0.003, Math.min(...calibration));
        return "listening";
      }
      if (now - start > options.maxMs) return heardAt ? "done" : "no-speech";
      if (level > Math.max(0.015, floor * 3)) {
        heardAt ||= now;
        peak = Math.max(peak, level);
        quietSince = 0;
      } else if (heardAt) {
        // Quiet = back near the background, or far below how loud the patient spoke.
        if (level < Math.max(floor * 1.8, peak * 0.2, 0.006)) {
          quietSince ||= now;
          if (now - quietSince > options.silenceMs) return "done";
        } else quietSince = 0;
      }
      if (!heardAt && now - start > options.noSpeechMs) return "no-speech";
      return "listening";
    },
  };
}
