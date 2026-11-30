import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/lib/actions/http";
import { runAgent } from "@/lib/agent/run";
import { ensureProfile } from "@/lib/auth/user";
import { allow } from "@/lib/rate-limit";

const body = z.object({
  text: z.string().trim().min(1).max(1000),
  context: z
    .object({
      page: z.enum(["chess", "rangoli", "dashboard", "family"]).optional(),
      gameId: z.string().max(64).optional(),
    })
    .default({}),
});

export async function POST(request: Request) {
  try {
    const profile = await ensureProfile();
    if (!allow(`agent:${profile.clerkUserId}`, 20, 60_000)) {
      return NextResponse.json({ error: "Let's slow down a little. Try again in a moment." }, { status: 429 });
    }
    const parsed = body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Please say or type something." }, { status: 400 });
    const result = await runAgent({
      userId: profile.clerkUserId,
      userName: profile.displayName ?? "Friend",
      text: parsed.data.text,
      context: parsed.data.context,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("The companion")) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    return errorResponse(error);
  }
}
