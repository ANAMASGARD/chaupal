import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/actions/http";
import { requireUserId } from "@/lib/auth/user";
import { gameView, requireMemberGame } from "@/lib/chess/repo";

export async function GET(request: Request, { params }: RouteContext<"/api/games/[id]">) {
  try {
    const { id } = await params;
    const userId = await requireUserId();
    const game = await requireMemberGame(id, userId);
    const since = Number(new URL(request.url).searchParams.get("since") ?? -1);
    if (since === game.revision) return new NextResponse(null, { status: 204 });
    return NextResponse.json(await gameView(game, userId));
  } catch (error) {
    return errorResponse(error);
  }
}
