import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { Button } from "@/components/ui/button";
import { ensureProfile } from "@/lib/auth/user";
import { createGame } from "@/lib/chess/repo";

export const metadata: Metadata = { title: "New game" };

async function start(formData: FormData) {
  "use server";
  const mode = formData.get("mode") === "computer" ? "computer" : "friend";
  const profile = await ensureProfile();
  const game = await createGame(profile.clerkUserId, profile.displayName ?? "Friend", mode);
  redirect(`/play/${game.id}`);
}

export default function NewGamePage() {
  return (
    <>
      <AppHeader />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-5 py-12">
        <h1 className="text-4xl sm:text-5xl">Who will you play with?</h1>
        <p lang="hi" className="mt-2 text-2xl font-semibold text-mor">किसके साथ खेलेंगे?</p>
        <form action={start} className="mt-10 grid gap-6 sm:grid-cols-2">
          <Button type="submit" name="mode" value="friend" size="xl" className="h-auto flex-col items-start whitespace-normal p-7 text-left">
            <span className="text-2xl">Family member</span>
            <span lang="hi" className="text-xl font-extrabold">परिवार के साथ</span>
            <span className="font-sans text-lg font-normal">You get a link to send them.</span>
          </Button>
          <Button type="submit" name="mode" value="computer" size="xl" variant="secondary" className="h-auto flex-col items-start whitespace-normal p-7 text-left">
            <span className="text-2xl">Computer</span>
            <span lang="hi" className="text-xl font-extrabold">कंप्यूटर के साथ</span>
            <span className="font-sans text-lg font-normal">A gentle practice partner.</span>
          </Button>
        </form>
      </main>
    </>
  );
}
