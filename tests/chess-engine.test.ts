import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { chooseComputerMove } from "@/lib/chess/bot";
import { legalMoves, planMove, type GameRecord } from "@/lib/chess/engine";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function game(over: Partial<GameRecord> = {}): GameRecord {
  return {
    id: "g1",
    whiteId: "dadi",
    blackId: "rahul",
    mode: "friend",
    fen: START,
    pgn: "",
    status: "active",
    result: null,
    revision: 3,
    ...over,
  };
}

describe("planMove", () => {
  it("plays a legal move and returns the next position", () => {
    const plan = planMove(game(), "dadi", { from: "e2", to: "e4" }, 3);
    expect(plan.ok).toBe(true);
    if (plan.ok) {
      expect(plan.move.san).toBe("e4");
      expect(plan.next.status).toBe("active");
    }
  });

  it("accepts SAN from the agent", () => {
    const plan = planMove(game(), "dadi", { san: "Nf3" }, 3);
    expect(plan.ok && plan.move.to).toBe("f3");
  });

  it("rejects an illegal move", () => {
    const plan = planMove(game(), "dadi", { from: "e2", to: "e5" }, 3);
    expect(plan).toMatchObject({ ok: false, code: "illegal" });
  });

  it("rejects a move out of turn", () => {
    const plan = planMove(game(), "rahul", { from: "e7", to: "e5" }, 3);
    expect(plan).toMatchObject({ ok: false, code: "not_your_turn" });
  });

  it("refuses a stale move when the revision moved on", () => {
    const plan = planMove(game({ revision: 4 }), "dadi", { from: "e2", to: "e4" }, 3);
    expect(plan).toMatchObject({ ok: false, code: "stale" });
  });

  it("rejects outsiders and inactive games", () => {
    expect(planMove(game(), "stranger", { san: "e4" }, 3)).toMatchObject({ ok: false, code: "not_member" });
    expect(planMove(game({ status: "waiting" }), "dadi", { san: "e4" }, 3)).toMatchObject({ ok: false, code: "not_active" });
  });

  it("detects checkmate", () => {
    const pgn = new Chess();
    for (const m of ["f3", "e5", "g4"]) pgn.move(m);
    const plan = planMove(game({ pgn: pgn.pgn(), fen: pgn.fen() }), "rahul", { san: "Qh4#" }, 3);
    expect(plan.ok && plan.next).toMatchObject({ status: "finished", result: "Black wins by checkmate" });
  });

  it("detects stalemate", () => {
    const stale = planMove(game({ fen: "7k/8/6K1/5Q2/8/8/8/8 w - - 0 1" }), "dadi", { san: "Qf7" }, 3);
    expect(stale.ok && stale.next.result).toBe("Draw by stalemate");
  });
});

describe("legalMoves", () => {
  it("annotates captures with Hindi piece names", () => {
    const fen = "4k3/8/8/4r3/8/3N4/8/4K3 w - - 0 1";
    const capture = legalMoves({ fen, pgn: "" }).find((m) => m.san === "Nxe5");
    expect(capture).toMatchObject({ piece: "knight", pieceHi: "घोड़ा", captures: "rook", capturesHi: "हाथी" });
  });
});

describe("computer opponent", () => {
  it("always returns a legal move and takes a free queen", () => {
    const chess = new Chess("4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1");
    expect(chooseComputerMove(chess)?.san).toBe("exd5");
  });
});
