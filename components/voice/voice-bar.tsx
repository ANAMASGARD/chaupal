"use client";

import { Keyboard, Loader2, Mic, Square, Volume2, VolumeX } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { REFRESH_EVENT } from "@/components/chess/game-room";
import { ConsentCard, requestShare } from "@/components/share/consent-card";
import { toWav16k } from "@/lib/audio/wav";

type Step = { name: string; ok: boolean; summary: string };
type Phase = "idle" | "listening" | "transcribing" | "thinking" | "speaking";
type AgentContext = { page?: "chess" | "rangoli" | "dashboard" | "family"; gameId?: string };

const MAX_RECORDING_MS = 28_000;

const PHASE_LABEL: Record<Phase, { en: string; hi: string }> = {
  idle: { en: "Tap to talk", hi: "बोलने के लिए दबाएँ" },
  listening: { en: "Listening… tap to stop", hi: "सुन रहा हूँ…" },
  transcribing: { en: "Understanding…", hi: "समझ रहा हूँ…" },
  thinking: { en: "Thinking…", hi: "सोच रहा हूँ…" },
  speaking: { en: "Speaking", hi: "बोल रहा हूँ" },
};

export function VoiceBar({ context = {} }: { context?: AgentContext }) {
  const router = useRouter();
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("idle");
  const [heard, setHeard] = useState("");
  const [reply, setReply] = useState("");
  const [steps, setSteps] = useState<Step[]>([]);
  const [error, setError] = useState("");
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const [muted, setMuted] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const abort = useRef<AbortController | null>(null);

  const stopSpeaking = useCallback(() => {
    audio.current?.pause();
    audio.current = null;
    setPhase((p) => (p === "speaking" ? "idle" : p));
  }, []);

  const cancel = useCallback(() => {
    abort.current?.abort();
    abort.current = null;
    if (recorder.current?.state === "recording") {
      recorder.current.onstop = null;
      recorder.current.stop();
    }
    recorder.current?.stream.getTracks().forEach((t) => t.stop());
    recorder.current = null;
    stopSpeaking();
    setPhase("idle");
  }, [stopSpeaking]);

  useEffect(() => cancel, [cancel]);

  const speak = useCallback(
    async (text: string, signal: AbortSignal) => {
      if (muted) return;
      setPhase("speaking");
      const res = await fetch("/api/speech/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal,
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Couldn't speak the reply.");
      const url = URL.createObjectURL(await res.blob());
      const player = new Audio(url);
      audio.current = player;
      await new Promise<void>((resolve) => {
        player.onended = player.onerror = () => resolve();
        signal.addEventListener("abort", () => resolve());
        void player.play().catch(() => resolve());
      });
      URL.revokeObjectURL(url);
    },
    [muted],
  );

  const ask = useCallback(
    async (text: string) => {
      const controller = new AbortController();
      abort.current = controller;
      setError("");
      setHeard(text);
      setReply("");
      setSteps([]);
      setPhase("thinking");
      try {
        const res = await fetch("/api/agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, context }),
          signal: controller.signal,
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "Something went wrong.");
        setReply(body.reply);
        setSteps(body.steps);
        if (body.effects?.refresh) window.dispatchEvent(new Event(REFRESH_EVENT));
        if (body.effects?.shareId) requestShare(body.effects.shareId);
        if (body.effects?.navigate && body.effects.navigate !== pathname) router.push(body.effects.navigate);
        else router.refresh();
        await speak(body.reply, controller.signal);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError((e as Error).message);
      } finally {
        if (abort.current === controller) abort.current = null;
        audio.current = null;
        setPhase("idle");
      }
    },
    [context, pathname, router, speak],
  );

  const startListening = useCallback(async () => {
    setError("");
    stopSpeaking();
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setError("Microphone access is off. Allow it in the browser, or tap the keyboard to type.");
      return;
    }
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream);
    recorder.current = rec;
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = async () => {
      if (stopTimer.current) clearTimeout(stopTimer.current);
      stream.getTracks().forEach((t) => t.stop());
      recorder.current = null;
      setPhase("transcribing");
      try {
        const wav = await toWav16k(new Blob(chunks, { type: rec.mimeType }));
        const form = new FormData();
        form.append("audio", wav, "speech.wav");
        const res = await fetch("/api/speech/transcribe", { method: "POST", body: form });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "Couldn't hear that.");
        if (!body.transcript) throw new Error("I didn't hear anything. Tap and try again.");
        await ask(body.transcript);
      } catch (e) {
        setError((e as Error).message);
        setPhase("idle");
      }
    };
    rec.start();
    setPhase("listening");
    stopTimer.current = setTimeout(() => rec.state === "recording" && rec.stop(), MAX_RECORDING_MS);
  }, [ask, stopSpeaking]);

  const onMic = () => {
    if (phase === "listening") recorder.current?.stop();
    else if (phase === "idle") void startListening();
    else cancel();
  };

  const busy = phase === "transcribing" || phase === "thinking";
  const label = PHASE_LABEL[phase];

  return (
    <section
      id="talk"
      aria-label="Talk to Chaupal"
      className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-black bg-white/95 backdrop-blur-none"
    >
      <div className="absolute inset-x-0 bottom-full px-4">
        <ConsentCard />
      </div>
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 sm:gap-5">
        <button
          type="button"
          onClick={onMic}
          aria-label={phase === "listening" ? "Stop recording" : phase === "idle" ? "Start talking" : "Stop"}
          className={`relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-[4px] border-black shadow-lg transition-transform active:translate-x-1 active:translate-y-1 active:shadow-none ${
            phase === "listening" ? "bg-black text-sindoor" : "bg-sindoor text-black"
          }`}
        >
          {phase === "listening" && <span aria-hidden className="absolute inset-0 animate-ping rounded-full border-4 border-sindoor" />}
          {busy ? <Loader2 className="size-8 animate-spin" /> : phase === "idle" ? <Mic className="size-8" /> : <Square className="size-7 fill-current" />}
        </button>

        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="font-head text-lg leading-tight">
            {label.en} <span lang="hi" className="font-hindi text-base font-extrabold text-mor">{label.hi}</span>
          </p>
          {heard && <p className="truncate text-sm text-muted-foreground">You: {heard}</p>}
          {reply && <p className="line-clamp-1 text-base sm:line-clamp-2">{reply}</p>}
          {steps.length > 0 && (
            <ul className="mt-0.5 flex flex-wrap gap-1.5" aria-label="What Chaupal did">
              {steps.filter((s) => !s.name.startsWith("get_") || !s.ok).map((s, i) => (
                <li key={i} className={`border-2 border-black px-2 text-sm font-semibold ${s.ok ? "bg-genda" : "bg-sindoor"}`}>
                  {s.summary}
                </li>
              ))}
            </ul>
          )}
          {error && <p role="alert" className="text-base font-semibold text-sindoor">{error}</p>}
          {typing && (
            <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim() || busy) return;
                void ask(draft.trim());
                setDraft("");
              }}
            >
              <label htmlFor="voice-text" className="sr-only">Type to Chaupal</label>
              <input
                id="voice-text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type here… / यहाँ लिखें…"
                className="min-h-12 w-full border-[3px] border-black px-3 text-lg"
                autoFocus
              />
              <button type="submit" className="min-h-12 border-[3px] border-black bg-genda px-4 font-head">Send</button>
            </form>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTyping((t) => !t)}
            aria-pressed={typing}
            aria-label="Type instead"
            className="flex h-12 w-12 items-center justify-center border-[3px] border-black bg-white"
          >
            <Keyboard className="size-6" />
          </button>
          <button
            type="button"
            onClick={() => {
              setMuted((m) => !m);
              stopSpeaking();
            }}
            aria-pressed={muted}
            aria-label={muted ? "Turn voice replies on" : "Turn voice replies off"}
            className="flex h-12 w-12 items-center justify-center border-[3px] border-black bg-white"
          >
            {muted ? <VolumeX className="size-6" /> : <Volume2 className="size-6" />}
          </button>
        </div>
      </div>
    </section>
  );
}
