import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/lib/actions/http";
import { requireUserId } from "@/lib/auth/user";
import { MAX_SPEECH_CHARS, SpeechError, synthesize } from "@/lib/integrations/gnani";
import { allow } from "@/lib/rate-limit";

const body = z.object({ text: z.string().min(1).max(MAX_SPEECH_CHARS * 2) });

export async function POST(request: Request) {
  try {
    const userId = await requireUserId();
    if (!allow(`tts:${userId}`, 30, 60_000)) {
      return NextResponse.json({ error: "Too many requests. Wait a moment." }, { status: 429 });
    }
    const parsed = body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Invalid text." }, { status: 400 });
    const wav = await synthesize(parsed.data.text);
    return new NextResponse(wav, { headers: { "Content-Type": "audio/wav", "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof SpeechError) return NextResponse.json({ error: error.message }, { status: 502 });
    return errorResponse(error);
  }
}
