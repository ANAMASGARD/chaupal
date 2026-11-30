import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { runAction } from "@/lib/actions";
import { errorResponse } from "@/lib/actions/http";
import { ensureProfile } from "@/lib/auth/user";

export async function POST(request: Request, { params }: RouteContext<"/api/actions/[name]">) {
  try {
    const { name } = await params;
    const profile = await ensureProfile();
    const input = await request.json().catch(() => ({}));
    const result = await runAction(
      name,
      { userId: profile.clerkUserId, userName: profile.displayName ?? "Friend", source: "touch", turnId: randomUUID() },
      input,
    );
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
