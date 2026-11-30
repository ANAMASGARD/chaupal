import { Chess, type Move, type PieceSymbol } from "chess.js";

export type GameRecord = {
  id: string;
  whiteId: string;
  blackId: string | null;
  mode: string;
  fen: string;
  pgn: string;
  status: string;
  result: string | null;
  revision: number;
};

export type MoveInput = { from: string; to: string; promotion?: string } | { san: string };

export type MoveRejection = {
  ok: false;
  code: "not_member" | "not_active" | "not_your_turn" | "stale" | "illegal";
  reason: string;
};

export type PlannedMove = {
  ok: true;
  move: { san: string; from: string; to: string };
  next: { fen: string; pgn: string; status: string; result: string | null };
};

export const PIECE_NAMES: Record<PieceSymbol, { en: string; hi: string }> = {
  p: { en: "pawn", hi: "प्यादा" },
  n: { en: "knight", hi: "घोड़ा" },
  b: { en: "bishop", hi: "ऊँट" },
  r: { en: "rook", hi: "हाथी" },
  q: { en: "queen", hi: "वज़ीर" },
  k: { en: "king", hi: "राजा" },
};

export function loadGame(record: Pick<GameRecord, "fen" | "pgn">) {
  const chess = new Chess();
  if (record.pgn) chess.loadPgn(record.pgn);
  else chess.load(record.fen);
  return chess;
}

export function colorOf(record: Pick<GameRecord, "whiteId" | "blackId" | "mode">, userId: string) {
  if (record.whiteId === userId) return "w" as const;
  if (record.blackId === userId) return "b" as const;
  return null;
}

export function outcome(chess: Chess): { status: string; result: string | null } {
  if (chess.isCheckmate()) {
    return { status: "finished", result: chess.turn() === "w" ? "Black wins by checkmate" : "White wins by checkmate" };
  }
  if (chess.isStalemate()) return { status: "finished", result: "Draw by stalemate" };
  if (chess.isThreefoldRepetition()) return { status: "finished", result: "Draw by repetition" };
  if (chess.isInsufficientMaterial()) return { status: "finished", result: "Draw by insufficient material" };
  if (chess.isDraw()) return { status: "finished", result: "Draw by the fifty-move rule" };
  return { status: "active", result: null };
}

/**
 * Pure move validation. The caller persists `next` with a conditional update on
 * `expectedRevision`, so a concurrent move still loses the race at the database.
 */
export function planMove(
  record: GameRecord,
  actor: string,
  input: MoveInput,
  expectedRevision: number,
): PlannedMove | MoveRejection {
  const color = actor === "computer" && record.mode === "computer" ? "b" : colorOf(record, actor);
  if (!color) return { ok: false, code: "not_member", reason: "You are not a player in this game." };
  if (record.status !== "active") {
    return {
      ok: false,
      code: "not_active",
      reason: record.status === "waiting" ? "Your opponent hasn't joined yet." : "This game is already over.",
    };
  }
  if (expectedRevision !== record.revision) {
    return { ok: false, code: "stale", reason: "The board changed before this move arrived." };
  }

  const chess = loadGame(record);
  if (chess.turn() !== color) return { ok: false, code: "not_your_turn", reason: "It's your opponent's turn." };

  let move: Move;
  try {
    move =
      "san" in input
        ? chess.move(input.san)
        : chess.move({ from: input.from, to: input.to, promotion: input.promotion ?? "q" });
  } catch {
    const label = "san" in input ? input.san : `${input.from}-${input.to}`;
    return { ok: false, code: "illegal", reason: `${label} is not a legal move here.` };
  }

  return {
    ok: true,
    move: { san: move.san, from: move.from, to: move.to },
    next: { fen: chess.fen(), pgn: chess.pgn(), ...outcome(chess) },
  };
}

export type LegalMove = {
  san: string;
  from: string;
  to: string;
  piece: string;
  pieceHi: string;
  captures?: string;
  capturesHi?: string;
};

export function legalMoves(record: Pick<GameRecord, "fen" | "pgn">): LegalMove[] {
  return loadGame(record)
    .moves({ verbose: true })
    .map((m) => ({
      san: m.san,
      from: m.from,
      to: m.to,
      piece: PIECE_NAMES[m.piece].en,
      pieceHi: PIECE_NAMES[m.piece].hi,
      ...(m.captured ? { captures: PIECE_NAMES[m.captured].en, capturesHi: PIECE_NAMES[m.captured].hi } : {}),
    }));
}
