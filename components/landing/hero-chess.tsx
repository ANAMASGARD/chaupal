"use client";

import { Mic } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { T } from "@/components/i18n/i18n-provider";
import type { SpokenMove } from "./chess-scene";

const ChessScene = dynamic(() => import("./chess-scene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center">
      <span className="animate-pulse text-7xl text-genda" aria-hidden>♞</span>
    </div>
  ),
});

export function HeroChess() {
  const [spoken, setSpoken] = useState<SpokenMove | null>({ uci: "", hi: "घोड़े से उसका हाथी काट दो", en: "Take his rook with the knight" });
  const onSpoken = useCallback((move: SpokenMove | null) => move && setSpoken(move), []);

  return (
    <figure className="relative h-[24rem] w-full sm:h-[30rem] lg:h-[36rem]" aria-label="A 3D chessboard playing moves requested by voice in Hindi">
      <div aria-hidden className="pointer-events-none absolute inset-[8%] rounded-full bg-genda/25 blur-3xl" />
      <div className="absolute inset-0 cursor-grab active:cursor-grabbing">
        <ChessScene onSpoken={onSpoken} />
      </div>
      {spoken?.hi && (
        <figcaption
          key={spoken.hi}
          className="anim-bubble absolute left-2 top-2 flex max-w-[19rem] items-start gap-3 border-[3px] border-black bg-white px-4 py-3 text-black shadow-lg sm:left-4 sm:top-4"
        >
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-black bg-sindoor">
            <Mic className="size-5" aria-hidden />
          </span>
          <span>
            <span lang="hi" className="block font-hindi text-xl font-extrabold leading-snug">{spoken.hi}</span>
            <span className="block text-sm text-muted-foreground">“{spoken.en}”</span>
          </span>
        </figcaption>
      )}
      <p className="absolute bottom-2 right-2 max-w-[16rem] border-2 border-black bg-genda px-3 py-1 text-sm font-semibold text-black shadow-md sm:bottom-4 sm:right-4">
        <T k="hero.caption" />
      </p>
    </figure>
  );
}
