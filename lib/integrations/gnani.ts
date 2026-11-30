import "server-only";
import { providerFetch } from "./gateway";

export const MAX_AUDIO_BYTES = 2_000_000;
export const MAX_SPEECH_CHARS = 700;

export class SpeechError extends Error {}

export async function transcribe(audio: Blob) {
  if (!audio.size || audio.size > MAX_AUDIO_BYTES) throw new SpeechError("The recording is empty or longer than 30 seconds.");
  const form = new FormData();
  form.append("audio_file", audio, "speech.wav");
  form.append("model", "prisma-v3.0");
  form.append("language_code", "hi-IN,en-IN");
  form.append("format", "codemix");
  const res = await providerFetch("gnani", "/stt/v3", { method: "POST", body: form, timeoutMs: 20_000 });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body || typeof body.transcript !== "string") {
    console.error("gnani stt failed", res.status, JSON.stringify(body).slice(0, 300));
    throw new SpeechError("Couldn't understand the recording. Please try again, or type instead.");
  }
  return { transcript: body.transcript.trim() as string, language: (body.detected_language_code as string | undefined) ?? null };
}

export async function synthesize(text: string) {
  const clean = text.replace(/[*_`#>]/g, "").trim().slice(0, MAX_SPEECH_CHARS);
  if (!clean) throw new SpeechError("Nothing to say.");
  const res = await providerFetch("gnani", "/api/v1/tts/inference", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: clean,
      voice: "Poorvi",
      model: "timbre-v2.5",
      language: "hi-en",
      speed: 0.95,
      audio_config: { sample_rate: 24000, num_channels: 1, sample_width: 2, encoding: "linear_pcm", container: "wav" },
    }),
    timeoutMs: 25_000,
  });
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (!res.ok || bytes.length < 44 || new TextDecoder().decode(bytes.slice(0, 4)) !== "RIFF") {
    console.error("gnani tts failed", res.status, new TextDecoder().decode(bytes.slice(0, 200)));
    throw new SpeechError("Couldn't speak the reply right now.");
  }
  return bytes;
}
