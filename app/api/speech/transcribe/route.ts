import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/actions/http";
import { requireUserId } from "@/lib/auth/user";
import { MAX_AUDIO_BYTES, SpeechError, transcribe } from "@/lib/integrations/gnani";
import { allow } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const userId = await requireUserId();
    if (!allow(`stt:${userId}`, 20, 60_000)) {
      return NextResponse.json({ error: "Too many recordings. Wait a moment." }, { status: 429 });
    }
    if (Number(request.headers.get("content-length") ?? 0) > MAX_AUDIO_BYTES + 10_000) {
      return NextResponse.json({ error: "Recording is too long." }, { status: 413 });
    }
    const form = await request.formData();
    const audio = form.get("audio");
    if (!(audio instanceof Blob)) return NextResponse.json({ error: "No audio received." }, { status: 400 });
    return NextResponse.json(await transcribe(audio));
  } catch (error) {
    if (error instanceof SpeechError) return NextResponse.json({ error: error.message }, { status: 502 });
    return errorResponse(error);
  }
}
