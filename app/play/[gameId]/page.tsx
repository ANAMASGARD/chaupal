import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { GameRoom } from "@/components/chess/game-room";
import { VoiceBar } from "@/components/voice/voice-bar";
import { appUrl } from "@/lib/actions/chess";
import { requireUserId } from "@/lib/auth/user";
import { colorOf } from "@/lib/chess/engine";
import { findGame, gameView } from "@/lib/chess/repo";

export const metadata: Metadata = { title: "Chess" };

async function Room({ params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await params;
  const userId = await requireUserId();
  const game = await findGame(gameId);
  if (!game || !colorOf(game, userId)) notFound();
  const view = await gameView(game, userId);
  return (
    <>
      <GameRoom initial={view} inviteUrl={view.inviteCode ? appUrl(`/join/${view.inviteCode}`) : undefined} />
      <VoiceBar context={{ gameId: game.id, page: "chess" }} />
    </>
  );
}

export default function PlayPage({ params }: PageProps<"/play/[gameId]">) {
  return (
    <>
      <AppHeader />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-5 pb-48 pt-8">
        <Suspense fallback={<p className="text-xl">Setting up the board…</p>}>
          <Room params={params} />
        </Suspense>
      </main>
    </>
  );
}
