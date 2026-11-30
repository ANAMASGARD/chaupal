"use client";

import { Chess, type Square } from "chess.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Chessboard } from "react-chessboard";
import { requestShare } from "@/components/share/consent-card";
import { Button } from "@/components/ui/button";
import type { GameView } from "@/lib/chess/repo";

const Board3D = dynamic(() => import("./board-3d"), {
  ssr: false,
  loading: () => (
    <div className="flex aspect-square w-full items-center justify-center bg-[#1b2160]">
      <span className="animate-pulse text-7xl text-genda" aria-hidden>♞</span>
    </div>
  ),
});

const VIEW_KEY = "chaupal_board_view";

export const REFRESH_EVENT = "chaupal:refresh";

async function postAction(name: string, input: unknown) {
  const res = await fetch(`/api/actions/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? "Something went wrong.");
  return body;
}

export function GameRoom({ initial, inviteUrl }: { initial: GameView; inviteUrl?: string }) {
  const [game, setGame] = useState(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [view3d, setView3d] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring a saved preference after hydration
    if (localStorage.getItem(VIEW_KEY) === "2d") setView3d(false);
  }, []);
  const toggleView = () =>
    setView3d((v) => {
      localStorage.setItem(VIEW_KEY, v ? "2d" : "3d");
      return !v;
    });
  const [notice, setNotice] = useState<{ tone: "info" | "warn"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const revisionRef = useRef(initial.revision);

  const refresh = useCallback(async (force = false) => {
    const res = await fetch(`/api/games/${initial.id}?since=${force ? -1 : revisionRef.current}`, { cache: "no-store" });
    if (res.status !== 200) return;
    const next: GameView = await res.json();
    if (next.revision !== revisionRef.current || force) {
      const opponentMoved = next.moves.length > 0 && !next.moves[next.moves.length - 1].mine && next.revision > revisionRef.current;
      revisionRef.current = next.revision;
      setGame(next);
      setSelected(null);
      if (opponentMoved && next.mode === "friend") {
        setNotice({ tone: "info", text: `${next.myColor === "w" ? next.black : next.white} played ${next.moves[next.moves.length - 1].san}.` });
      }
    }
  }, [initial.id]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const loop = async () => {
      await refresh().catch(() => {});
      if (!stopped) timer = setTimeout(loop, document.hidden ? 6000 : 1500);
    };
    timer = setTimeout(loop, 1500);
    const onRefresh = () => void refresh(true);
    window.addEventListener(REFRESH_EVENT, onRefresh);
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener(REFRESH_EVENT, onRefresh);
    };
  }, [refresh]);

  const chess = useMemo(() => new Chess(game.fen), [game.fen]);
  const myTurn = game.status === "active" && game.turn === game.myColor;

  const targets = useMemo(() => {
    if (!selected || !myTurn) return [];
    return chess.moves({ square: selected as Square, verbose: true }).map((m) => m.to);
  }, [chess, selected, myTurn]);

  const play = useCallback(
    async (from: string, to: string) => {
      setBusy(true);
      setNotice(null);
      try {
        const result = await postAction("make_chess_move", { gameId: game.id, from, to, expectedRevision: game.revision });
        if (result.computerReplied) setNotice({ tone: "info", text: `Computer replied ${result.computerReplied}.` });
      } catch (error) {
        setNotice({ tone: "warn", text: (error as Error).message });
      } finally {
        setSelected(null);
        setBusy(false);
        await refresh(true);
      }
    },
    [game.id, game.revision, refresh],
  );

  const shareGame = async () => {
    try {
      const share = await postAction("share_to_family", { kind: "game", gameId: game.id });
      requestShare(share.shareId);
    } catch (error) {
      setNotice({ tone: "warn", text: (error as Error).message });
    }
  };

  const isLegal = (from: string, to: string) =>
    chess.moves({ square: from as Square, verbose: true }).some((m) => m.to === to);

  const onSquareClick = ({ square, piece }: { square: string; piece: { pieceType: string } | null }) => {
    if (!myTurn || busy) return;
    if (selected && targets.includes(square as Square)) {
      void play(selected, square);
      return;
    }
    const mine = piece && piece.pieceType[0] === game.myColor;
    setSelected(mine ? square : null);
  };

  const squareStyles: Record<string, React.CSSProperties> = {};
  if (selected) squareStyles[selected] = { boxShadow: "inset 0 0 0 5px #2f3a8f" };
  for (const t of targets) {
    squareStyles[t] = { background: "radial-gradient(circle, rgba(47,58,143,.85) 22%, transparent 24%)" };
  }
  const last = game.moves[game.moves.length - 1];
  if (last) {
    squareStyles[last.from] = { ...squareStyles[last.from], backgroundColor: "rgba(255,183,3,.55)" };
    squareStyles[last.to] = { ...squareStyles[last.to], backgroundColor: "rgba(255,183,3,.75)" };
  }

  const status =
    game.status === "waiting"
      ? "Waiting for your family member to join."
      : game.status === "finished"
        ? game.result ?? "Game over."
        : myTurn
          ? game.inCheck ? "Your move — your king is in check!" : "Your move."
          : `${game.turn === "w" ? game.white : game.black} is thinking…`;

  return (
    <div className="stage-grid">
      <div className="stage-main">
        <div className="mb-3 flex items-stretch gap-2">
          <p role="status" aria-live="polite" className={`flex-1 border-[3px] border-black px-4 py-2 font-head text-lg ${myTurn ? "bg-genda" : "bg-white"}`}>
            {status}
          </p>
          <button
            type="button"
            onClick={toggleView}
            aria-pressed={view3d}
            aria-label={view3d ? "Switch to flat 2D board" : "Switch to 3D board"}
            className="min-w-16 border-[3px] border-black bg-white px-3 font-head text-lg shadow-md active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            {view3d ? "2D" : "3D"}
          </button>
        </div>
        <div className="border-[3px] border-black shadow-lg">
          {view3d ? (
            <Board3D
              fen={game.fen}
              orientation={game.myColor === "b" ? "black" : "white"}
              selected={selected}
              targets={targets}
              lastMove={last ? { from: last.from, to: last.to } : undefined}
              interactive={myTurn && !busy}
              onSquareClick={onSquareClick}
            />
          ) : (
          <Chessboard
            options={{
              id: `game-${game.id}`,
              position: game.fen,
              boardOrientation: game.myColor === "b" ? "black" : "white",
              allowDragging: myTurn && !busy,
              canDragPiece: ({ piece }) => piece.pieceType[0] === game.myColor,
              onPieceDrop: ({ sourceSquare, targetSquare }) => {
                if (!targetSquare || !isLegal(sourceSquare, targetSquare)) return false;
                void play(sourceSquare, targetSquare);
                return true;
              },
              onSquareClick,
              squareStyles,
              darkSquareStyle: { backgroundColor: "#0e7c7b" },
              lightSquareStyle: { backgroundColor: "#fff1c9" },
              animationDurationInMs: 250,
            }}
          />
          )}
        </div>
      </div>

      <aside className="flex flex-col gap-3 text-base">
        {notice && (
          <p role="alert" className={`border-[3px] border-black px-4 py-2 font-semibold ${notice.tone === "warn" ? "bg-sindoor" : "bg-white"}`}>
            {notice.text}
          </p>
        )}
        <div className="border-[3px] border-black bg-white px-4 py-3">
          <p><span aria-hidden>♔</span> {game.white}{game.myColor === "w" && " (you)"}</p>
          <p><span aria-hidden>♚</span> {game.black}{game.myColor === "b" && " (you)"}</p>
        </div>

        {game.status === "waiting" && inviteUrl && (
          <div className="border-[3px] border-black bg-genda p-4">
            <p className="font-head text-lg">Invite your family</p>
            <p className="mt-1 break-all text-sm">{inviteUrl}</p>
            <Button
              className="mt-3 w-full bg-white"
              variant="outline"
              onClick={async () => {
                await navigator.clipboard.writeText(inviteUrl);
                setCopied(true);
              }}
            >
              {copied ? "Link copied" : "Copy invite link"}
            </Button>
            <Button className="mt-3 w-full" variant="secondary" onClick={() => shareGame()}>
              Send on Telegram <span lang="hi">टेलीग्राम पर भेजें</span>
            </Button>
          </div>
        )}

        <div className="border-[3px] border-black bg-white px-4 py-3">
          <h2 className="text-lg">Moves</h2>
          {game.moves.length === 0 ? (
            <p className="mt-2 text-base">No moves yet.</p>
          ) : (
            <ol className="mt-1 grid max-h-[calc(var(--stage)-14rem)] min-h-16 grid-cols-2 gap-x-4 overflow-y-auto font-head text-base">
              {game.moves.map((m, i) => (
                <li key={i} className={m.mine ? "" : "text-mor"}>
                  {i % 2 === 0 && <span className="text-muted-foreground">{i / 2 + 1}. </span>}
                  {m.san}
                  {m.source === "voice" && <span className="sr-only"> (by voice)</span>}
                  {m.source === "voice" && <span aria-hidden> 🎙</span>}
                </li>
              ))}
            </ol>
          )}
        </div>

        {game.status === "finished" && (
          <Button variant="secondary" onClick={() => shareGame()}>
            Tell the family <span lang="hi">परिवार को बताएँ</span>
          </Button>
        )}

        {game.status === "active" && game.myColor && (
          <Button
            variant="outline"
            className="bg-white"
            disabled={busy}
            onClick={async () => {
              if (!confirm("Resign this game?")) return;
              try {
                await postAction("resign_chess_game", { gameId: game.id });
              } catch (error) {
                setNotice({ tone: "warn", text: (error as Error).message });
              }
              await refresh(true);
            }}
          >
            Resign <span lang="hi">हार मानें</span>
          </Button>
        )}
      </aside>
    </div>
  );
}
