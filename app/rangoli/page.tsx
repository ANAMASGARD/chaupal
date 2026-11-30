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
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-4">
        <h1 className="mb-3 flex flex-wrap items-baseline gap-x-3 text-2xl">
          Rangoli at the doorstep <span lang="hi" className="font-hindi text-xl font-extrabold text-mor">दरवाज़े की रंगोली</span>
        </h1>
        <Suspense fallback={<p className="text-xl">Drawing…</p>}>
          <Studio />
        </Suspense>
        <VoiceBar context={{ page: "rangoli" }} />
      </main>
    </>
  );
}
