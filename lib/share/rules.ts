export type ShareRecord = { userId: string; status: string; createdTurnId: string };
export type ConsentCtx = { userId: string; source: "touch" | "voice" | "agent"; turnId: string };

/**
 * A share may only leave the house on a human decision. The agent cannot create
 * and confirm a share in the same turn: confirmation needs a new user utterance
 * ("haan") or a tap on the consent card.
 */
export function checkConsent(share: ShareRecord | null, ctx: ConsentCtx): { ok: true } | { ok: false; reason: string } {
  if (!share || share.userId !== ctx.userId) return { ok: false, reason: "There is nothing waiting to be shared." };
  if (share.status !== "pending") return { ok: false, reason: `This was already ${share.status}.` };
  if (ctx.source === "agent" && ctx.turnId === share.createdTurnId) {
    return { ok: false, reason: "The user has not said yes yet. Ask them first and wait for their answer." };
  }
  return { ok: true };
}

export type LinkUpdate = { text?: string; chatId: string; chatTitle: string; date: number };

/** Finds the `/start <token>` message for a single-use, unexpired link token. */
export function matchLinkUpdate(
  updates: LinkUpdate[],
  token: string | null,
  expiresAt: Date | null,
  now = new Date(),
): LinkUpdate | null {
  if (!token || !expiresAt || expiresAt.getTime() < now.getTime()) return null;
  const pattern = new RegExp(`^/start(?:@\\w+)?\\s+${token.replace(/[-]/g, "\\-")}$`);
  return [...updates].reverse().find((u) => u.text && pattern.test(u.text.trim())) ?? null;
}
