import "server-only";
import { randomBytes } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { profiles, shares } from "@/db/schema";
import { requireMemberGame } from "@/lib/chess/repo";
import { botUsername, getUpdates, sendMessage, sendPhoto, telegramConfigured } from "@/lib/integrations/telegram";
import { checkConsent, matchLinkUpdate } from "@/lib/share/rules";
import { appUrl } from "./chess";
import { ActionError, defineAction } from "./registry";

type Payload = { text: string; imagePng?: string; rangoli?: boolean };

async function profileOf(userId: string) {
  const profile = await db.query.profiles.findFirst({ where: eq(profiles.clerkUserId, userId) });
  if (!profile) throw new ActionError("Profile not found.", "not_found", 404);
  return profile;
}

export const shareToFamily = defineAction({
  name: "share_to_family",
  description:
    "Prepare something to send to the family's Telegram: a short message, a chess game (invitation link or result) or the user's rangoli picture. This does NOT send anything — it creates a pending share that the user must approve. After calling it, ask the user whether to send it and stop.",
  input: z.object({
    kind: z.enum(["message", "game", "rangoli"]),
    text: z.string().max(500).optional().describe("Message text in the user's language"),
    gameId: z.string().optional(),
  }),
  async run(ctx, input) {
    let text = input.text?.trim() ?? "";
    if (input.kind === "game") {
      if (!input.gameId) throw new ActionError("Which game should be shared?", "invalid_input");
      const game = await requireMemberGame(input.gameId, ctx.userId);
      const line =
        game.status === "waiting"
          ? `${ctx.userName} has invited you to a game of chess on Chaupal. Join here: ${appUrl(`/join/${game.inviteCode}`)}`
          : game.status === "finished"
            ? `${ctx.userName}'s chess game on Chaupal is over: ${game.result}.`
            : `${ctx.userName} is playing chess on Chaupal: ${appUrl(`/play/${game.id}`)}`;
      text = text ? `${text}\n\n${line}` : line;
    }
    if (input.kind === "rangoli" && !text) text = `${ctx.userName} made this rangoli on Chaupal.`;
    if (!text) throw new ActionError("What should the message say?", "invalid_input");

    const payload: Payload = { text, rangoli: input.kind === "rangoli" };
    const [share] = await db
      .insert(shares)
      .values({ userId: ctx.userId, kind: input.kind, payload, createdTurnId: ctx.turnId })
      .returning();
    const linked = Boolean((await profileOf(ctx.userId)).telegramChatId);
    return {
      shareId: share.id,
      status: "pending",
      preview: text,
      telegramLinked: linked && telegramConfigured(),
      needsUserApproval: true,
    };
  },
});

async function pendingShare(userId: string, shareId?: string) {
  const where = shareId
    ? and(eq(shares.id, shareId), eq(shares.userId, userId))
    : and(eq(shares.userId, userId), eq(shares.status, "pending"));
  const [share] = await db.select().from(shares).where(where).orderBy(desc(shares.createdAt)).limit(1);
  return share ?? null;
}

export const confirmShare = defineAction({
  name: "confirm_share",
  description:
    "Send a pending share after the user clearly said yes (हाँ, haan, भेज दो, yes) in their latest message. Omit shareId to use the most recent pending share.",
  input: z.object({ shareId: z.string().uuid().optional() }),
  async run(ctx, { shareId }) {
    const share = await pendingShare(ctx.userId, shareId);
    const consent = checkConsent(share, ctx);
    if (!consent.ok) throw new ActionError(consent.reason, "consent_required", 409);
    const payload = share!.payload as Payload;
    const profile = await profileOf(ctx.userId);

    if (!telegramConfigured() || !profile.telegramChatId) {
      await db
        .update(shares)
        .set({ status: "failed", detail: "Telegram not connected", decidedAt: new Date() })
        .where(eq(shares.id, share!.id));
      return {
        status: "failed",
        outcome: "Telegram is not connected yet — share the text another way",
        fallbackText: payload.text,
      };
    }

    try {
      const sent = payload.imagePng
        ? await sendPhoto(profile.telegramChatId, Buffer.from(payload.imagePng, "base64"), payload.text)
        : await sendMessage(profile.telegramChatId, payload.text);
      await db
        .update(shares)
        .set({ status: "sent", telegramMessageId: String(sent.message_id), decidedAt: new Date() })
        .where(and(eq(shares.id, share!.id), eq(shares.status, "pending")));
      return { status: "sent", outcome: `Sent to ${profile.telegramChatTitle ?? "the family"} on Telegram` };
    } catch (error) {
      await db
        .update(shares)
        .set({ status: "failed", detail: String((error as Error).message).slice(0, 200), decidedAt: new Date() })
        .where(eq(shares.id, share!.id));
      throw new ActionError("Telegram did not accept the message. Please try again later.", "telegram_failed", 502);
    }
  },
});

export const cancelShare = defineAction({
  name: "cancel_share",
  description: "Discard a pending share when the user says no (मत भेजो, nahi, no). Omit shareId for the most recent one.",
  input: z.object({ shareId: z.string().uuid().optional() }),
  async run(ctx, { shareId }) {
    const share = await pendingShare(ctx.userId, shareId);
    if (!share || share.status !== "pending") throw new ActionError("There is nothing waiting to be shared.", "not_found", 404);
    await db.update(shares).set({ status: "cancelled", decidedAt: new Date() }).where(eq(shares.id, share.id));
    return { status: "cancelled", outcome: "Nothing was sent" };
  },
});

export const getShare = defineAction({
  name: "get_share",
  description: "Read a share for the consent card.",
  uiOnly: true,
  input: z.object({ shareId: z.string().uuid() }),
  async run(ctx, { shareId }) {
    const share = await pendingShare(ctx.userId, shareId);
    if (!share) throw new ActionError("Share not found.", "not_found", 404);
    const payload = share.payload as Payload;
    const profile = await profileOf(ctx.userId);
    return {
      id: share.id,
      kind: share.kind,
      status: share.status,
      text: payload.text,
      hasImage: Boolean(payload.imagePng),
      needsImage: Boolean(payload.rangoli && !payload.imagePng),
      destination: telegramConfigured() && profile.telegramChatId ? profile.telegramChatTitle ?? "Family on Telegram" : null,
    };
  },
});

export const attachShareImage = defineAction({
  name: "attach_share_image",
  description: "Attach the rendered rangoli PNG to a pending share.",
  uiOnly: true,
  input: z.object({ shareId: z.string().uuid(), png: z.string().max(1_500_000) }),
  async run(ctx, { shareId, png }) {
    const share = await pendingShare(ctx.userId, shareId);
    if (!share || share.status !== "pending") throw new ActionError("Share not found.", "not_found", 404);
    const bytes = Buffer.from(png, "base64");
    if (bytes.subarray(1, 4).toString() !== "PNG") throw new ActionError("Not a PNG image.", "invalid_input");
    await db.update(shares).set({ payload: { ...(share.payload as Payload), imagePng: png } }).where(eq(shares.id, share.id));
    return { ok: true };
  },
});

export const startTelegramLink = defineAction({
  name: "start_telegram_link",
  description: "Create a single-use Telegram link token.",
  uiOnly: true,
  input: z.object({}),
  async run(ctx) {
    if (!telegramConfigured()) throw new ActionError("Telegram is not set up on this server yet.", "not_configured", 503);
    const token = randomBytes(12).toString("base64url");
    await db
      .update(profiles)
      .set({ telegramLinkToken: token, telegramLinkExpiresAt: new Date(Date.now() + 15 * 60_000) })
      .where(eq(profiles.clerkUserId, ctx.userId));
    const bot = botUsername();
    return {
      chatUrl: `https://t.me/${bot}?start=${token}`,
      groupUrl: `https://t.me/${bot}?startgroup=${token}`,
      expiresInMinutes: 15,
    };
  },
});

export const checkTelegramLink = defineAction({
  name: "check_telegram_link",
  description: "Complete a pending Telegram link.",
  uiOnly: true,
  input: z.object({}),
  async run(ctx) {
    const profile = await profileOf(ctx.userId);
    if (profile.telegramChatId && !profile.telegramLinkToken) return { linked: true, chat: profile.telegramChatTitle };
    const updates = (await getUpdates())
      .filter((u) => u.message)
      .map((u) => ({
        text: u.message!.text,
        date: u.message!.date,
        chatId: String(u.message!.chat.id),
        chatTitle: u.message!.chat.title ?? u.message!.chat.first_name ?? "Telegram",
      }));
    const match = matchLinkUpdate(updates, profile.telegramLinkToken, profile.telegramLinkExpiresAt);
    if (!match) return { linked: false };
    await db
      .update(profiles)
      .set({ telegramChatId: match.chatId, telegramChatTitle: match.chatTitle, telegramLinkToken: null, telegramLinkExpiresAt: null })
      .where(eq(profiles.clerkUserId, ctx.userId));
    await sendMessage(match.chatId, `Chaupal is connected. ${ctx.userName} will share games and pictures here — only when they say yes.`);
    return { linked: true, chat: match.chatTitle };
  },
});

export const disconnectTelegram = defineAction({
  name: "disconnect_telegram",
  description: "Remove the Telegram link.",
  uiOnly: true,
  input: z.object({}),
  async run(ctx) {
    await db
      .update(profiles)
      .set({ telegramChatId: null, telegramChatTitle: null, telegramLinkToken: null, telegramLinkExpiresAt: null })
      .where(eq(profiles.clerkUserId, ctx.userId));
    return { linked: false };
  },
});

export const shareActions = [
  shareToFamily,
  confirmShare,
  cancelShare,
  getShare,
  attachShareImage,
  startTelegramLink,
  checkTelegramLink,
  disconnectTelegram,
];
