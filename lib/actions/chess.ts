import "server-only";
import { z } from "zod";
import { createGame, gameView, latestGameFor, legalMoves, makeMove, requireMemberGame, resign } from "@/lib/chess/repo";
import { ActionError, defineAction } from "./registry";

const square = z.string().regex(/^[a-h][1-8]$/);

export function appUrl(path: string) {
  return `${(process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "")}${path}`;
}

export const createChessGame = defineAction({
  name: "create_chess_game",
  description:
    "Start a new chess game. mode 'friend' creates an invite link for a family member; mode 'computer' starts a practice game against the computer.",
  input: z.object({ mode: z.enum(["friend", "computer"]) }),
  async run(ctx, { mode }) {
    const game = await createGame(ctx.userId, ctx.userName, mode);
    return {
      gameId: game.id,
      mode,
      inviteUrl: mode === "friend" ? appUrl(`/join/${game.inviteCode}`) : undefined,
      navigate: `/play/${game.id}`,
    };
  },
});

export const getChessGame = defineAction({
  name: "get_chess_game",
  description:
    "Read the current position of a chess game: whose turn, revision, move history and (when it is the user's turn) every legal move annotated with the moving piece and captured piece in English and Hindi. Always call this before make_chess_move. Omit gameId to use the user's latest unfinished game.",
  input: z.object({ gameId: z.string().optional() }),
  async run(ctx, { gameId }) {
    const game = gameId ? await requireMemberGame(gameId, ctx.userId) : await latestGameFor(ctx.userId);
    if (!game) throw new ActionError("No chess game in progress. Create one first.", "not_found", 404);
    const view = await gameView(game, ctx.userId);
    const myTurn = view.status === "active" && view.turn === view.myColor;
    return { ...view, myTurn, legalMoves: myTurn ? legalMoves(game) : [] };
  },
});

export const makeChessMove = defineAction({
  name: "make_chess_move",
  description:
    "Play one move for the user. Pass the exact SAN from get_chess_game's legalMoves (or from/to squares) and the revision you read. If the opponent moved in between, the move is refused as stale — tell the user why and read the board again.",
  input: z
    .object({
      gameId: z.string(),
      expectedRevision: z.number().int().nonnegative(),
      san: z.string().max(10).optional(),
      from: square.optional(),
      to: square.optional(),
      promotion: z.enum(["q", "r", "b", "n"]).optional(),
    })
    .refine((v) => v.san || (v.from && v.to), "Provide san or from and to"),
  async run(ctx, input) {
    const move = input.san ? { san: input.san } : { from: input.from!, to: input.to!, promotion: input.promotion };
    const source = ctx.source === "touch" ? "touch" : "voice";
    const { game, move: played, reply } = await makeMove(input.gameId, ctx.userId, move, input.expectedRevision, source);
    return {
      played: played.san,
      computerReplied: reply?.san,
      status: game.status,
      result: game.result,
      revision: game.revision,
      refresh: true,
      navigate: `/play/${game.id}`,
    };
  },
});

export const resignChessGame = defineAction({
  name: "resign_chess_game",
  description: "Resign the given chess game. Only do this when the user clearly asks to resign or give up.",
  input: z.object({ gameId: z.string() }),
  async run(ctx, { gameId }) {
    const game = await resign(gameId, ctx.userId);
    return { status: game.status, result: game.result, refresh: true };
  },
});

export const chessActions = [createChessGame, getChessGame, makeChessMove, resignChessGame];
