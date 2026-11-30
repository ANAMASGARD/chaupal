import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Two-step verification" };

export default function TwoStepPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-5 py-16">
        <h1 className="text-4xl">One more step to keep your account safe</h1>
        <p lang="hi" className="mt-2 text-2xl font-semibold text-mor">सुरक्षा के लिए एक और कदम</p>
        <p className="mt-6 text-xl">
          Chaupal needs two-step verification. Sign out, then sign in again and finish the second step — a code
          from your authenticator app or a backup code. If you haven&apos;t set one up yet, Clerk will guide you.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Button asChild size="xl">
            <Link href="/sign-in">Sign in again</Link>
          </Button>
          <Button asChild size="xl" variant="outline" className="bg-white">
            <Link href="/">Back to home</Link>
          </Button>
        </div>
      </main>
    </>
  );
}
