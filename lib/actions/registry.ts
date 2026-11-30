import { z } from "zod";

export type ActionSource = "touch" | "voice" | "agent";

export type ActionContext = {
  userId: string;
  userName: string;
  source: ActionSource;
  /** One user utterance or UI gesture. Consent rules compare turns. */
  turnId: string;
};

export class ActionError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status = 400,
    readonly data?: unknown,
  ) {
    super(message);
  }
}

export type Action<S extends z.ZodType = z.ZodType> = {
  name: string;
  description: string;
  input: S;
  /** Hidden from the LLM (UI-only actions). */
  uiOnly?: boolean;
  run: (ctx: ActionContext, input: z.infer<S>) => Promise<unknown>;
};

export function defineAction<S extends z.ZodType>(action: Action<S>): Action<S> {
  return action;
}
