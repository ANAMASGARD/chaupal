import { describe, expect, it } from "vitest";
import { checkConsent, matchLinkUpdate } from "@/lib/share/rules";

const share = { userId: "dadi", status: "pending", createdTurnId: "turn-1" };

describe("checkConsent", () => {
  it("refuses an agent confirming in the same turn it prepared the share", () => {
    expect(checkConsent(share, { userId: "dadi", source: "agent", turnId: "turn-1" }).ok).toBe(false);
  });

  it("accepts the agent in a later turn after the user said yes", () => {
    expect(checkConsent(share, { userId: "dadi", source: "agent", turnId: "turn-2" }).ok).toBe(true);
  });

  it("accepts a tap on the consent card", () => {
    expect(checkConsent(share, { userId: "dadi", source: "touch", turnId: "turn-1" }).ok).toBe(true);
  });

  it("never lets another user confirm, and never sends twice", () => {
    expect(checkConsent(share, { userId: "rahul", source: "touch", turnId: "x" }).ok).toBe(false);
    expect(checkConsent({ ...share, status: "sent" }, { userId: "dadi", source: "touch", turnId: "x" }).ok).toBe(false);
    expect(checkConsent(null, { userId: "dadi", source: "touch", turnId: "x" }).ok).toBe(false);
  });
});

describe("matchLinkUpdate", () => {
  const now = new Date("2026-11-30T06:00:00Z");
  const future = new Date("2026-11-30T06:10:00Z");
  const updates = [
    { text: "/start wrong-token", chatId: "1", chatTitle: "Stranger", date: 1 },
    { text: "/start@chaupal_bot abc-123", chatId: "42", chatTitle: "Sharma family", date: 2 },
  ];

  it("links the chat that sent the exact token", () => {
    expect(matchLinkUpdate(updates, "abc-123", future, now)?.chatId).toBe("42");
  });

  it("rejects expired or missing tokens", () => {
    expect(matchLinkUpdate(updates, "abc-123", new Date("2026-11-30T05:59:00Z"), now)).toBeNull();
    expect(matchLinkUpdate(updates, null, future, now)).toBeNull();
    expect(matchLinkUpdate(updates, "abc", future, now)).toBeNull();
  });
});
