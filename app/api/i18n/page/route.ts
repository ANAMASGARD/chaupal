import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/lib/actions/http";
import { requireUserId } from "@/lib/auth/user";
import { MAX_TEXT, shouldTranslate } from "@/lib/i18n/eligible";
import { isLanguage } from "@/lib/i18n/languages";
import { translateTexts } from "@/lib/i18n/translate";
import { allow } from "@/lib/rate-limit";

const body = z.object({
  lang: z.string().refine(isLanguage),
  texts: z.array(z.string().max(MAX_TEXT)).min(1).max(60),
});

/** Signed-in only: this spends translation quota on arbitrary UI strings. */
export async function POST(request: Request) {
  try {
    const userId = await requireUserId();
    if (!allow(`i18n:${userId}`, 40, 60_000)) {
      return NextResponse.json({ error: "Too many translation requests." }, { status: 429 });
    }
    const parsed = body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    const texts = parsed.data.texts.filter(shouldTranslate);
    const translations = await translateTexts(parsed.data.lang as Parameters<typeof translateTexts>[0], texts);
    return NextResponse.json({ translations });
  } catch (error) {
    return errorResponse(error);
  }
}
