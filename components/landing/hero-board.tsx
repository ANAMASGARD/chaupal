const FILES = ["d", "e", "f", "g"];
const RANKS = [6, 5, 4, 3];

export function HeroBoard() {
  return (
    <figure className="relative mx-auto w-full min-w-0 max-w-sm" aria-label="Chaupal moving a knight after a spoken Hindi request">
      <div className="anim-bubble relative z-10 mb-6 ml-auto w-fit max-w-[18rem] border-[3px] border-black bg-white px-5 py-4 shadow-lg">
        <p lang="hi" className="text-2xl font-extrabold leading-snug">
          घोड़े से उसका हाथी काट दो
        </p>
        <p className="mt-1 text-base text-muted-foreground">“Take his rook with the knight.”</p>
        <span aria-hidden className="absolute -bottom-[15px] right-10 h-6 w-6 rotate-45 border-b-[3px] border-r-[3px] border-black bg-white" />
      </div>

      <div className="relative grid grid-cols-4 overflow-hidden border-[3px] border-black shadow-xl">
        {RANKS.map((rank, r) =>
          FILES.map((file, c) => {
            const dark = (r + c) % 2 === 1;
            return (
              <div
                key={`${file}${rank}`}
                className={`relative aspect-square ${dark ? "bg-mor" : "bg-haldi"}`}
              >
                {c === 0 && (
                  <span className={`absolute left-1 top-0.5 text-xs font-bold ${dark ? "text-white" : "text-black"}`}>{rank}</span>
                )}
                {r === 3 && (
                  <span className={`absolute bottom-0.5 right-1 text-xs font-bold ${dark ? "text-white" : "text-black"}`}>{file}</span>
                )}
              </div>
            );
          }),
        )}
        {/* Rook on e5, knight on d3: Nxe5 */}
        <Piece glyph="♜" col={1} row={1} className="anim-captured text-sindoor" />
        <Piece glyph="♞" col={0} row={3} className="anim-knight text-black" />
      </div>

      <figcaption className="mt-5 flex items-center gap-3 text-base">
        <span className="inline-block border-2 border-black bg-genda px-2 py-0.5 font-head">Nxe5</span>
        Played on the real board, checked by the chess engine.
      </figcaption>
    </figure>
  );
}

function Piece({ glyph, col, row, className = "" }: { glyph: string; col: number; row: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={`absolute flex aspect-square w-1/4 items-center justify-center text-6xl leading-none sm:text-7xl ${className}`}
      style={{ left: `${col * 25}%`, top: `${row * 25}%` }}
    >
      {glyph}
    </span>
  );
}
