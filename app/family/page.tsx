import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { TelegramLink } from "@/components/share/telegram-link";
import { VoiceBar } from "@/components/voice/voice-bar";
import { db } from "@/db";
import { shares } from "@/db/schema";
import { ensureProfile } from "@/lib/auth/user";
import { telegramConfigured } from "@/lib/integrations/telegram";

export const metadata: Metadata = { title: "Family" };

const STATUS: Record<string, string> = {
  pending: "Waiting for your yes",
  sent: "Sent",
  cancelled: "Kept at home",
  failed: "Not sent",
};

async function Family() {
  const profile = await ensureProfile();
  const recent = await db
    .select()
    .from(shares)
    .where(eq(shares.userId, profile.clerkUserId))
    .orderBy(desc(shares.createdAt))
    .limit(8);

  return (
    <>
      <section className="border-[3px] border-black bg-white p-7 shadow-lg">
        <h2 className="text-3xl">Family on Telegram</h2>
        <p lang="hi" className="mb-5 text-xl font-semibold text-mor">परिवार का टेलीग्राम</p>
        <TelegramLink configured={telegramConfigured()} linkedTo={profile.telegramChatId ? profile.telegramChatTitle ?? "Telegram" : null} />
      </section>

      <section className="mt-10">
        <h2 className="text-3xl">What you shared</h2>
        {recent.length === 0 ? (
          <p className="mt-3 text-lg">Nothing yet. Say “मेरी रंगोली परिवार को दिखाओ” and Chaupal will ask before sending.</p>
        ) : (
          <ul className="mt-4 divide-y-[3px] divide-black border-[3px] border-black bg-white">
            {recent.map((s) => (
              <li key={s.id} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <span className="line-clamp-2 text-lg">{(s.payload as { text: string }).text}</span>
                <span className={`shrink-0 border-2 border-black px-2 font-semibold ${s.status === "sent" ? "bg-genda" : s.status === "pending" ? "bg-white" : "bg-muted"}`}>
                  {STATUS[s.status] ?? s.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function FamilyPage() {
  return (
    <>
      <AppHeader />
      <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-4 pb-28 pt-6">
        <h1 className="text-3xl">Family <span lang="hi" className="font-hindi text-xl font-extrabold text-mor">परिवार</span></h1>
        <p className="mb-5 mt-1 text-lg">Nothing leaves the house without your say. <span lang="hi">आपकी हाँ के बिना कुछ नहीं जाता।</span></p>
        <Suspense fallback={<p className="text-xl">Loading…</p>}>
          <Family />
        </Suspense>
        <VoiceBar context={{ page: "family" }} />
      </main>
    </>
  );
}
