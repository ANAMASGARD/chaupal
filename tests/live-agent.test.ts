// Opt-in end-to-end check against the real database, LLM and Gnani:
//   LIVE=1 npx vitest run tests/live-agent.test.ts
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const live = process.env.LIVE === "1";
if (live) {
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const i = line.indexOf("=");
    if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i)] ??= line.slice(i + 1).replace(/^(['"])(.*)\1$/, "$2");
  }
}

describe.skipIf(!live)("live agent", () => {
  const userId = `user_livetest_${Date.now()}`;

  it("starts a computer game and plays a Hindi voice move through the action layer", async () => {
    const { runAgent } = await import("@/lib/agent/run");
    const { latestGameFor } = await import("@/lib/chess/repo");

    const first = await runAgent({ userId, userName: "Dadi", text: "कंप्यूटर के साथ शतरंज खेलना है", context: { page: "dashboard" } });
    console.log("turn 1:", first.reply, first.steps);
    const game = await latestGameFor(userId);
    expect(game?.mode).toBe("computer");

    const second = await runAgent({
      userId,
      userName: "Dadi",
      text: "घोड़ा f3 पर चलाओ",
      context: { page: "chess", gameId: game!.id },
    });
    console.log("turn 2:", second.reply, second.steps);
    expect(second.steps.some((s) => s.name === "make_chess_move" && s.ok)).toBe(true);
    expect(/[\u0900-\u097F]/.test(second.reply)).toBe(true);
  }, 120_000);

  it("asks before sharing and only confirms on the user's next turn", async () => {
    const { runAgent } = await import("@/lib/agent/run");
    const { db } = await import("@/db");
    const { profiles } = await import("@/db/schema");
    await db.insert(profiles).values({ clerkUserId: userId, displayName: "Dadi" }).onConflictDoNothing();
    const ask = await runAgent({ userId, userName: "Dadi", text: "परिवार को संदेश भेजो कि आज मैंने शतरंज खेला", context: {} });
    console.log("share ask:", ask.reply, ask.steps);
    expect(ask.steps.some((s) => s.name === "share_to_family" && s.ok)).toBe(true);
    expect(ask.steps.some((s) => s.name === "confirm_share" && s.ok)).toBe(false);
    const yes = await runAgent({ userId, userName: "Dadi", text: "हाँ, भेज दो", context: {} });
    console.log("share yes:", yes.reply, yes.steps);
    expect(yes.steps.some((s) => s.name === "confirm_share" && s.ok)).toBe(true);
  }, 120_000);

  it("fills exactly the rangoli regions the user names", async () => {
    const { runAgent } = await import("@/lib/agent/run");
    const { loadRangoli } = await import("@/lib/actions/rangoli");
    const turn = await runAgent({ userId, userName: "Dadi", text: "रंगोली में बीच में पीला और बाहर लाल भरो", context: { page: "rangoli" } });
    console.log("rangoli:", turn.reply, turn.steps);
    const row = await loadRangoli(userId);
    expect(row.fills).toEqual({ center: "yellow", border: "red" });
  }, 120_000);

  it("synthesizes Hindi speech and transcribes it back", async () => {
    const { synthesize, transcribe } = await import("@/lib/integrations/gnani");
    const wav = await synthesize("घोड़ा एफ तीन पर चलाओ");
    expect(new TextDecoder().decode(wav.slice(0, 4))).toBe("RIFF");
    const result = await transcribe(new Blob([wav], { type: "audio/wav" }));
    console.log("stt:", result);
    expect(result.transcript.length).toBeGreaterThan(0);
  }, 60_000);
});
