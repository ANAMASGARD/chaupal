import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { RangoliStudio } from "@/components/rangoli/rangoli-studio";
import { VoiceBar } from "@/components/voice/voice-bar";
import { loadRangoli, rangoliView } from "@/lib/actions/rangoli";
import { requireUserId } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Rangoli" };

async function Studio() {
  const userId = await requireUserId();
  return <RangoliStudio initial={rangoliView(await loadRangoli(userId))} />;
}

export default function RangoliPage() {
  return (
    <>
      <AppHeader />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-5 pb-48 pt-8">
        <h1 className="text-4xl sm:text-5xl">Rangoli at the doorstep</h1>
        <p lang="hi" className="mb-8 mt-2 text-2xl font-semibold text-mor">दरवाज़े की रंगोली</p>
        <Suspense fallback={<p className="text-xl">Drawing…</p>}>
          <Studio />
        </Suspense>
        <VoiceBar context={{ page: "rangoli" }} />
      </main>
    </>
  );
}
