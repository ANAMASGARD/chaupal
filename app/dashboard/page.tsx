import { desc, eq, or } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { VoiceBar } from "@/components/voice/voice-bar";
import { db } from "@/db";
import { games } from "@/db/schema";
import { ensureProfile } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Home" };

const tiles = [
  { href: "#talk", en: "Talk to Chaupal", hi: "बात करो", note: "Tap the red button and speak.", tone: "bg-sindoor" },
  { href: "/play/new", en: "Play chess", hi: "शतरंज खेलो", note: "With family or the computer.", tone: "bg-mor text-white" },
  { href: "/rangoli", en: "Draw a rangoli", hi: "रंगोली बनाओ", note: "Choose colours by voice.", tone: "bg-genda" },
  { href: "/family", en: "Family", hi: "परिवार", note: "Connect the family Telegram.", tone: "bg-white" },
];

async function Dashboard() {
  const profile = await ensureProfile();
  const userId = profile.clerkUserId;
  const recent = await db
    .select()
    .from(games)
    .where(or(eq(games.whiteId, userId), eq(games.blackId, userId)))
    .orderBy(desc(games.updatedAt))
    .limit(5);

  return (
    <>
      <h1 className="text-4xl sm:text-5xl">Namaste, {profile.displayName}</h1>
      <p lang="hi" className="mt-2 text-2xl font-semibold text-mor">आज क्या करें?</p>

      <ul className="mt-10 grid gap-6 sm:grid-cols-2">
        {tiles.map((t) => (
          <li key={t.href}>
            <Link
              href={t.href}
              className={`block min-h-40 border-[3px] border-black p-7 shadow-lg transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-xl active:translate-x-1 active:translate-y-1 active:shadow-none ${t.tone}`}
            >
              <span className="block font-head text-3xl">{t.en}</span>
              <span lang="hi" className="block text-2xl font-extrabold">{t.hi}</span>
              <span className="mt-3 block text-lg">{t.note}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section className="mt-14">
        <h2 className="text-3xl">Recent games</h2>
        {recent.length === 0 ? (
          <p className="mt-4 text-lg">No games yet. Start one with “Play chess”, or just say “शतरंज खेलते हैं”.</p>
        ) : (
          <ul className="mt-4 divide-y-[3px] divide-black border-[3px] border-black bg-white">
            {recent.map((g) => {
              const opponent = g.whiteId === userId ? g.blackName ?? (g.mode === "computer" ? "Computer" : "Waiting for family") : g.whiteName;
              return (
                <li key={g.id}>
                  <Link href={`/play/${g.id}`} className="flex min-h-14 items-center justify-between gap-4 px-5 py-3 text-lg hover:bg-haldi">
                    <span>vs {opponent}</span>
                    <span className="font-semibold">{g.status === "finished" ? g.result ?? "Finished" : g.status === "waiting" ? "Invite sent" : "In progress"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

export default function DashboardPage() {
  return (
    <>
      <AppHeader />
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-5 pb-48 pt-10">
        <Suspense fallback={<p className="text-xl">Opening your chaupal…</p>}>
          <Dashboard />
        </Suspense>
        <VoiceBar context={{ page: "dashboard" }} />
      </main>
    </>
  );
}
