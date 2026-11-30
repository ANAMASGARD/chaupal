import "server-only";
import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { messages, shares } from "@/db/schema";
import { agentTools, runAction } from "@/lib/actions";
import { ActionError } from "@/lib/actions/registry";
import { providerFetch } from "@/lib/integrations/gateway";
import { systemPrompt, type AgentContext } from "./prompt";

const MAX_TOOL_CALLS = 6;
const HISTORY = 12;

type ChatMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };

export type AgentStep = { name: string; ok: boolean; summary: string };
export type AgentEffects = { navigate?: string; refresh?: boolean; shareId?: string };

export function detectLanguage(text: string): "hi" | "en" {
  return /[\u0900-\u097F]/.test(text) ? "hi" : "en";
}

async function complete(body: unknown) {
  const res = await providerFetch("llm", "/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    timeoutMs: 30_000,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.choices?.[0]?.message) {
    console.error("llm failed", res.status, JSON.stringify(json).slice(0, 400));
    throw new Error("The companion could not think right now. Please try again.");
  }
  return json.choices[0].message as { content: string | null; tool_calls?: ToolCall[] };
}

function summarize(name: string, result: unknown) {
  const r = (result ?? {}) as Record<string, unknown>;
  if (name === "make_chess_move") return `Played ${r.played}${r.computerReplied ? `, computer replied ${r.computerReplied}` : ""}`;
  if (name === "create_chess_game") return r.mode === "computer" ? "Started a game with the computer" : "Created a family game";
  if (name === "get_chess_game") return "Read the board";
  if (name === "get_rangoli") return "Looked at the rangoli";
  if (name === "share_to_family") return "Prepared a share — waiting for your yes";
  if (name === "confirm_share") return String(r.outcome ?? "Shared");
  if (name === "cancel_share") return "Kept it at home";
  if (name === "fill_rangoli_regions") return "Coloured the rangoli";
  if (name === "set_rangoli_design") return "Drew a new rangoli";
  return name.replace(/_/g, " ");
}

export async function runAgent(input: {
  userId: string;
  userName: string;
  text: string;
  context: AgentContext;
}) {
  const turnId = randomUUID();
  const language = detectLanguage(input.text);
  const history = (
    await db
      .select({ role: messages.role, content: messages.content })
      .from(messages)
      .where(eq(messages.userId, input.userId))
      .orderBy(desc(messages.createdAt))
      .limit(HISTORY)
  ).reverse();

  const [pending] = await db
    .select({ id: shares.id, payload: shares.payload })
    .from(shares)
    .where(and(eq(shares.userId, input.userId), eq(shares.status, "pending")))
    .orderBy(desc(shares.createdAt))
    .limit(1);
  const pendingNote = pending
    ? `\n\nA share is waiting for the user's decision (shareId ${pending.id}): "${(pending.payload as { text: string }).text.slice(0, 200)}". If the user's message is a yes, call confirm_share; if it is a no, call cancel_share. Do not prepare another share for it.`
    : "";

  const convo: ChatMessage[] = [
    { role: "system", content: systemPrompt(input.userName, language, input.context) + pendingNote },
    ...history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user", content: input.text },
  ];

  const steps: AgentStep[] = [];
  const effects: AgentEffects = {};
  const ctx = { userId: input.userId, userName: input.userName, source: "agent" as const, turnId };
  const tools = agentTools();
  let reply = "";
  let calls = 0;

  for (let round = 0; round < MAX_TOOL_CALLS + 1; round++) {
    const message = await complete({
      model: process.env.AGENT_MODEL ?? "gpt-5.4-mini",
      messages: convo,
      tools,
      tool_choice: calls >= MAX_TOOL_CALLS ? "none" : "auto",
      reasoning_effort: "none",
    });
    if (!message.tool_calls?.length) {
      reply = message.content?.trim() ?? "";
      break;
    }
    convo.push({ role: "assistant", content: message.content, tool_calls: message.tool_calls });
    for (const call of message.tool_calls) {
      calls++;
      let content: string;
      try {
        const args = call.function.arguments ? JSON.parse(call.function.arguments) : {};
        const result = await runAction(call.function.name, ctx, args);
        const r = (result ?? {}) as Record<string, unknown>;
        if (typeof r.navigate === "string") effects.navigate = r.navigate;
        if (r.refresh) effects.refresh = true;
        if (typeof r.shareId === "string" && r.status === "pending") effects.shareId = r.shareId;
        steps.push({ name: call.function.name, ok: true, summary: summarize(call.function.name, result) });
        content = JSON.stringify(result);
      } catch (error) {
        const message = error instanceof ActionError ? error.message : "The action failed.";
        if (!(error instanceof ActionError)) console.error(error);
        steps.push({ name: call.function.name, ok: false, summary: message });
        content = JSON.stringify({ error: message, code: error instanceof ActionError ? error.code : "failed" });
      }
      convo.push({ role: "tool", tool_call_id: call.id, content });
    }
  }

  if (!reply) reply = language === "hi" ? "माफ़ कीजिए, मैं समझ नहीं पाया। फिर से कहिए?" : "Sorry, I didn't catch that. Could you say it again?";

  await db.insert(messages).values([
    { userId: input.userId, role: "user", content: input.text, turnId, context: input.context },
    { userId: input.userId, role: "assistant", content: reply, turnId, context: { steps } },
  ]);

  return { turnId, reply, steps, effects, language };
}
