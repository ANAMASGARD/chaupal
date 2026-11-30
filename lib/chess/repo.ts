import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, isNull, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { gameMoves, games } from "@/db/schema";
import { ActionError } from "@/lib/actions/registry";
import { chooseComputerMove } from "./bot";
import { colorOf, legalMoves, loadGame, planMove, type MoveInput } from "./engine";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

type Game = typeof games.$inferSelect;

export async function createGame(userId: string, userName: string, mode: "friend" | "computer") {
  const [game] = await db
    .insert(games)
    .values({
      whiteId: userId,
      whiteName: userName,
      blackName: mode === "computer" ? "Computer" : null,
      mode,
      fen: START_FEN,
      status: mode === "computer" ? "active" : "waiting",
      inviteCode: randomBytes(6).toString("base64url"),
    })
    .returning();
  return game;
}

export async function findGame(gameId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(gameId)) return null;
  return (await db.query.games.findFirst({ where: eq(games.id, gameId) })) ?? null;
}

export async function requireMemberGame(gameId: string, userId: string) {
  const game = await findGame(gameId);
  if (!game || !colorOf(game, userId)) throw new ActionError("Game not found.", "not_found", 404);
  return game;
}

export async function latestGameFor(userId: string) {
  const [game] = await db
    .select()
    .from(games)
    .where(and(or(eq(games.whiteId, userId), eq(games.blackId, userId)), ne(games.status, "finished")))
    .orderBy(desc(games.updatedAt))
    .limit(1);
  return game ?? null;
}

export async function gameView(game: Game, userId: string) {
  const moves = await db
    .select({ san: gameMoves.san, from: gameMoves.from, to: gameMoves.to, source: gameMoves.source, byUser: gameMoves.byUser })
    .from(gameMoves)
    .where(eq(gameMoves.gameId, game.id))
    .orderBy(asc(gameMoves.ply));
  const chess = loadGame(game);
  const color = colorOf(game, userId);
  return {
    id: game.id,
    mode: game.mode,
    fen: game.fen,
    status: game.status,
    result: game.result,
    revision: game.revision,
    inviteCode: color === "w" ? game.inviteCode : undefined,
    turn: chess.turn(),
    inCheck: chess.inCheck(),
    myColor: color,
    white: game.whiteName ?? "White",
    black: game.blackName ?? (game.mode === "friend" ? "Waiting for family" : "Computer"),
    moves: moves.map(({ byUser, ...m }) => ({ ...m, mine: byUser === userId })),
  };
}

export type GameView = Awaited<ReturnType<typeof gameView>>;

export async function joinGame(inviteCode: string, userId: string, userName: string) {
  const game = await db.query.games.findFirst({ where: eq(games.inviteCode, inviteCode) });
  if (!game) throw new ActionError("This invitation link is not valid.", "not_found", 404);
  if (colorOf(game, userId)) return game;
  const [joined] = await db
    .update(games)
    .set({ blackId: userId, blackName: userName, status: "active", revision: sql`${games.revision} + 1`, updatedAt: new Date() })
    .where(and(eq(games.id, game.id), isNull(games.blackId), ne(games.whiteId, userId)))
    .returning();
  if (!joined) throw new ActionError("Someone else already joined this game.", "taken", 409);
  return joined;
}

async function persistMove(
  game: Game,
  actor: string,
  input: MoveInput,
  expectedRevision: number,
  source: string,
) {
  const plan = planMove(game, actor, input, expectedRevision);
  if (!plan.ok) {
    if (plan.code === "stale") throw await staleError(game.id, actor);
    throw new ActionError(plan.reason, plan.code, plan.code === "not_member" ? 404 : 409);
  }
  const [updated] = await db
    .update(games)
    .set({ ...plan.next, revision: sql`${games.revision} + 1`, updatedAt: new Date() })
    .where(and(eq(games.id, game.id), eq(games.revision, expectedRevision)))
    .returning();
  if (!updated) throw await staleError(game.id, actor);
  await db.insert(gameMoves).values({
    gameId: game.id,
    ply: loadGame(updated).history().length,
    ...plan.move,
    byUser: actor,
    source,
  });
  return { game: updated, move: plan.move };
}

async function staleError(gameId: string, actor: string) {
  const [last] = await db
    .select()
    .from(gameMoves)
    .where(eq(gameMoves.gameId, gameId))
    .orderBy(desc(gameMoves.ply))
    .limit(1);
  const fresh = await findGame(gameId);
  const who = last && last.byUser !== actor ? `Your opponent played ${last.san} first` : "The board changed";
  return new ActionError(`${who}, so your move was not played. Look at the new position and try again.`, "stale", 409, {
    revision: fresh?.revision,
  });
}

export async function makeMove(gameId: string, userId: string, input: MoveInput, expectedRevision: number, source: string) {
  const game = await requireMemberGame(gameId, userId);
  const result = await persistMove(game, userId, input, expectedRevision, source);
  let reply: { san: string } | undefined;
  if (result.game.mode === "computer" && result.game.status === "active") {
    const bot = chooseComputerMove(loadGame(result.game));
    if (bot) {
      const answered = await persistMove(result.game, "computer", { san: bot.san }, result.game.revision, "computer");
      result.game = answered.game;
      reply = answered.move;
    }
  }
  return { ...result, reply };
}

export async function resign(gameId: string, userId: string) {
  const game = await requireMemberGame(gameId, userId);
  if (game.status !== "active") throw new ActionError("This game is not in progress.", "not_active", 409);
  const result = colorOf(game, userId) === "w" ? "Black wins by resignation" : "White wins by resignation";
  const [updated] = await db
    .update(games)
    .set({ status: "finished", result, revision: sql`${games.revision} + 1`, updatedAt: new Date() })
    .where(and(eq(games.id, game.id), eq(games.revision, game.revision)))
    .returning();
  if (!updated) throw await staleError(game.id, userId);
  return updated;
}

export { legalMoves };
