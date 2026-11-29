import { UserButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";

async function Account() {
  await auth.protect();
  return (
    <main className="mx-auto flex w-full max-w-lg items-center justify-between p-6">
      <h1 className="text-2xl font-semibold">Your Chaupal account</h1>
      <UserButton />
    </main>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<p>Loading account…</p>}>
      <Account />
    </Suspense>
  );
}
