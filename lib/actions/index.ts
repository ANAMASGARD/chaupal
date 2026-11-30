import "server-only";
import { z } from "zod";
import { chessActions } from "./chess";
import { ActionError, type Action, type ActionContext } from "./registry";
import { rangoliActions } from "./rangoli";
import { shareActions } from "./share";

const all: Action[] = [...chessActions, ...rangoliActions, ...shareActions] as Action[];

export const actions = new Map(all.map((a) => [a.name, a]));

export async function runAction(name: string, ctx: ActionContext, rawInput: unknown) {
  const action = actions.get(name);
  if (!action) throw new ActionError(`Unknown action ${name}`, "unknown_action", 404);
  if (action.uiOnly && ctx.source === "agent") throw new ActionError(`${name} is not available to the agent`, "forbidden", 403);
  const parsed = action.input.safeParse(rawInput ?? {});
  if (!parsed.success) {
    throw new ActionError(`Invalid input for ${name}: ${z.prettifyError(parsed.error)}`, "invalid_input", 400);
  }
  return action.run(ctx, parsed.data);
}

export function agentTools() {
  return all
    .filter((a) => !a.uiOnly)
    .map((a) => ({
      type: "function" as const,
      function: { name: a.name, description: a.description, parameters: z.toJSONSchema(a.input, { io: "input" }) },
    }));
}
