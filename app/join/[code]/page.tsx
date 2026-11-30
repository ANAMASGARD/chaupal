import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { Button } from "@/components/ui/button";
import { db } from "@/db";
import { games } from "@/db/schema";
import { ensureProfile } from "@/lib/auth/user";
import { joinGame } from "@/lib/chess/repo";

export const metadata: Metadata = { title: "Join a game" };

async function join(formData: FormData) {
  "use server";
  const profile = await ensureProfile();
  const game = await joinGame(String(formData.get("code")), profile.clerkUserId, profile.displayName ?? "Friend");
  redirect(`/play/${game.id}`);
}

async function Invite({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const profile = await ensureProfile();
  const game = await db.query.games.findFirst({ where: eq(games.inviteCode, code) });
  if (!game) return <p className="text-xl">This invitation link is not valid. Ask for a new one.</p>;
  if (game.whiteId === profile.clerkUserId || game.blackId === profile.clerkUserId) redirect(`/play/${game.id}`);
  if (game.blackId) return <p className="text-xl">Someone else already joined this game.</p>;

  return (
    <>
      <h1 className="text-4xl sm:text-5xl">{game.whiteName} invited you to chess</h1>
      <p lang="hi" className="mt-2 text-2xl font-semibold text-mor">{game.whiteName} आपके साथ शतरंज खेलना चाहते हैं</p>
      <form action={join} className="mt-8">
        <input type="hidden" name="code" value={code} />
        <Button type="submit" size="xl">Join the game</Button>
      </form>
    </>
  );
}

export default function JoinPage({ params }: PageProps<"/join/[code]">) {
  return (
    <>
      <AppHeader />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-5 py-12">
        <Suspense fallback={<p className="text-xl">Opening the invitation…</p>}>
          <Invite params={params} />
        </Suspense>
      </main>
    </>
  );
}
