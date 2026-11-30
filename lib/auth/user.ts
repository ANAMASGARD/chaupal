import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";

export class AuthError extends Error {}

export async function requireUserId() {
  const { userId } = await auth();
  if (!userId) throw new AuthError("Authentication required");
  return userId;
}

/** Idempotently provisions the profile row for the signed-in user. */
export async function ensureProfile() {
  const userId = await requireUserId();
  const existing = await db.query.profiles.findFirst({ where: eq(profiles.clerkUserId, userId) });
  if (existing?.displayName) return existing;

  const user = await currentUser();
  const displayName =
    user?.firstName ?? user?.username ?? user?.primaryEmailAddress?.emailAddress.split("@")[0] ?? "Friend";
  const [row] = await db
    .insert(profiles)
    .values({ clerkUserId: userId, displayName })
    .onConflictDoUpdate({ target: profiles.clerkUserId, set: { displayName } })
    .returning();
  return row;
}
