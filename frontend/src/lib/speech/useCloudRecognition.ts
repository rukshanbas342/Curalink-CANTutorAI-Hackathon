// Speech to text through /api/transcribe (OpenAI), which understands Tamil, English and a mix of
// both in one sentence. Records with the microphone, stops by itself after a short pause, then
// sends the recording. Falls back to the browser recogniser (one language at a time) when the
// function isn't configured or recording isn't possible. Same shape as useSpeechRecognition.
import { useCallback, useEffect, useRef, useState } from "react";
import { createEndpointer } from "./endpointer";
import {
  useSpeechRecognition,
  type RecognitionError,
  type SpeechRecognitionController,
} from "./useSpeechRecognition";

let configured: boolean | null = null;
async function cloudConfigured(): Promise<boolean> {
  if (configured !== null) return configured;
  try {
    const res = await fetch("/api/transcribe", { signal: AbortSignal.timeout(3000) });
    configured = res.ok && Boolean(((await res.json()) as { configured?: boolean }).configured);
  } catch {
    configured = false;
  }
  return configured;
}

const canRecord = () =>
  typeof window !== "undefined" &&
  typeof MediaRecorder !== "undefined" &&
  !!navigator.mediaDevices?.getUserMedia;

export function useCloudRecognition({
  onFinal,
  onError,
}: {
  onFinal: (transcript: string) => void;
  onError: (error: RecognitionError) => void;
}): SpeechRecognitionController {
  const browser = useSpeechRecognition({ onFinal, onError });
  const [cloud, setCloud] = useState(false);
  const [listening, setListening] = useState(false);
  const callbacks = useRef({ onFinal, onError });
  callbacks.current = { onFinal, onError };
  const session = useRef<{ stop: (send: boolean) => void } | null>(null);

  useEffect(() => {
    if (canRecord()) void cloudConfigured().then(setCloud);
  }, []);

  const start = useCallback(
    async (locale: string) => {
      if (!cloud) return browser.start(locale);
      session.current?.stop(false);
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (e) {
        const name = (e as DOMException).name;
        callbacks.current.onError(name === "NotAllowedError" ? "permission-denied" : "microphone");
        return;
      }
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      const audioContext = new AudioContext();
      void audioContext.resume(); // some browsers start it suspended, which would read silence
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 1024;
      audioContext.createMediaStreamSource(stream).connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const endpoint = createEndpointer(Date.now());
      let send = true;
      let finished = false;

      const finish = (shouldSend: boolean) => {
        if (finished) return;
        finished = true;
        send = shouldSend;
        clearInterval(meter);
        if (recorder.state !== "inactive") recorder.stop();
        stream.getTracks().forEach((t) => t.stop());
        void audioContext.close();
      };
      const meter = setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        let sum = 0;
        for (const x of samples) sum += x * x;
        const result = endpoint.feed(Math.sqrt(sum / samples.length), Date.now());
        if (result !== "listening") finish(result === "done");
      }, 100);

      recorder.onstop = async () => {
        setListening(false);
        if (session.current?.stop === finish) session.current = null;
        if (!send || !endpoint.heard) {
          if (send || !endpoint.heard) callbacks.current.onError("no-speech");
          return;
        }
        try {
          const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
          const res = await fetch("/api/transcribe", {
            method: "POST",
            headers: { "content-type": blob.type.split(";")[0] },
            body: blob,
          });
          if (!res.ok) throw new Error(String(res.status));
          const { text } = (await res.json()) as { text: string };
          if (text) callbacks.current.onFinal(text);
          else callbacks.current.onError("no-speech");
        } catch {
          callbacks.current.onError("network");
        }
      };
      session.current = { stop: finish };
      recorder.start();
      setListening(true);
    },
    [cloud, browser],
  );

  const stop = useCallback(() => {
    if (session.current) session.current.stop(true);
    else browser.stop();
  }, [browser]);
  const abort = useCallback(() => {
    if (session.current) session.current.stop(false);
    else browser.abort();
    setListening(false);
  }, [browser]);
  useEffect(() => () => session.current?.stop(false), []);

  return cloud
    ? { supported: true, listening, interim: "", start: (l) => void start(l), stop, abort }
    : browser;
}
