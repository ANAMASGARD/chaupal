import type { Chess, Move } from "chess.js";

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function material(chess: Chess, color: "w" | "b") {
  let score = 0;
  for (const row of chess.board()) {
    for (const sq of row) {
      if (sq) score += (sq.color === color ? 1 : -1) * VALUE[sq.type];
    }
  }
  return score;
}

/** Small two-ply material search: friendly for beginners, never illegal. */
export function chooseComputerMove(chess: Chess): Move | null {
  const me = chess.turn();
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  let best: Move = moves[0];
  let bestScore = -Infinity;
  for (const move of moves) {
    chess.move(move);
    let score: number;
    if (chess.isCheckmate()) score = 1000;
    else if (chess.isDraw()) score = -0.5;
    else {
      let worst = Infinity;
      for (const reply of chess.moves({ verbose: true })) {
        chess.move(reply);
        worst = Math.min(worst, chess.isCheckmate() ? -1000 : material(chess, me));
        chess.undo();
      }
      score = worst;
    }
    chess.undo();
    // Deterministic tie-break that still varies by position.
    score += ((move.from.charCodeAt(0) * 7 + move.to.charCodeAt(1) * 3) % 10) / 1000;
    if (score > bestScore) {
      bestScore = score;
      best = move;
    }
  }
  return best;
}
