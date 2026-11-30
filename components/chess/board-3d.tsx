"use client";

import { Bounds, ContactShadows, OrbitControls, Outlines, RoundedBox } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Chess } from "chess.js";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { HALDI, MOR, PieceBody, squareToXZ, useGeometries, type Kind, type Side } from "@/components/landing/chess-scene";

export type SquareClick = { square: string; piece: { pieceType: string } | null };

type Props = {
  fen: string;
  orientation: "white" | "black";
  selected: string | null;
  targets: string[];
  lastMove?: { from: string; to: string };
  interactive: boolean;
  onSquareClick: (args: SquareClick) => void;
};

function AnimatedPiece({
  square,
  kind,
  side,
  from,
  onClick,
}: {
  square: string;
  kind: Kind;
  side: Side;
  from?: string;
  onClick: () => void;
}) {
  const geos = useGeometries();
  const group = useRef<THREE.Group>(null);
  const [x, z] = squareToXZ(square);
  const start = useMemo(() => (from ? squareToXZ(from) : null), [from]);
  const born = useRef<number | null>(null);

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    if (!start) {
      g.position.set(x, 0, z);
      return;
    }
    born.current ??= performance.now();
    const t = Math.min(1, (performance.now() - born.current) / 600);
    const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const lift = Math.sin(t * Math.PI) * (kind === "n" ? 0.9 : 0.2);
    g.position.set(THREE.MathUtils.lerp(start[0], x, e), lift, THREE.MathUtils.lerp(start[1], z, e));
  });

  return (
    <group
      ref={group}
      position={start ? [start[0], 0, start[1]] : [x, 0, z]}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <PieceBody kind={kind} side={side} geos={geos} />
    </group>
  );
}

function BoardScene({ fen, orientation, selected, targets, lastMove, interactive, onSquareClick }: Props) {
  const [hover, setHover] = useState<string | null>(null);
  const board = useMemo(() => new Chess(fen).board(), [fen]);
  const pieces = board.flat().filter((p): p is NonNullable<typeof p> => Boolean(p));
  const pieceAt = (sq: string) => pieces.find((p) => p.square === sq) ?? null;

  const click = (square: string) => {
    if (!interactive) return;
    const p = pieceAt(square);
    onSquareClick({ square, piece: p ? { pieceType: `${p.color}${p.type.toUpperCase()}` } : null });
  };

  const squares = [];
  for (let f = 0; f < 8; f++) {
    for (let r = 0; r < 8; r++) {
      const sq = `${"abcdefgh"[f]}${r + 1}`;
      const [x, z] = squareToXZ(sq);
      const dark = (f + r) % 2 === 0;
      let color = dark ? MOR : HALDI;
      if (lastMove && (sq === lastMove.from || sq === lastMove.to)) color = dark ? "#c99a1a" : "#ffd25e";
      if (sq === selected) color = "#5a67d8";
      squares.push(
        <mesh
          key={sq}
          position={[x, -0.05, z]}
          receiveShadow
          onClick={(e) => {
            e.stopPropagation();
            click(sq);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHover(sq);
          }}
          onPointerOut={() => setHover((h) => (h === sq ? null : h))}
        >
          <boxGeometry args={[1, 0.1, 1]} />
          <meshStandardMaterial color={color} roughness={0.8} emissive={hover === sq && interactive ? "#ffb703" : "#000"} emissiveIntensity={0.25} />
        </mesh>,
      );
    }
  }

  return (
    <>
      <ambientLight intensity={0.6} />
      <hemisphereLight args={["#fff8e7", "#8a6d3b", 0.6]} />
      <pointLight position={[3.5, 7, 3]} intensity={60} color="#ffcf8a" castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-6, 8, -4]} intensity={0.6} color="#b8c4ff" />
      <Bounds fit observe margin={1.04}>
        <RoundedBox args={[9, 0.5, 9]} radius={0.18} position={[0, -0.36, 0]} receiveShadow>
          <meshStandardMaterial color="#ffb703" roughness={0.6} />
          <Outlines thickness={0.05} color="black" />
        </RoundedBox>
        {/* Invisible box covering the tallest pieces so the fit never crops the back rank. */}
        <mesh position={[0, 0.6, 0]} visible={false}>
          <boxGeometry args={[9, 1.3, 9]} />
        </mesh>
      </Bounds>
      {squares}
      {targets.map((sq) => {
        const [x, z] = squareToXZ(sq);
        const capture = Boolean(pieceAt(sq));
        return (
          <mesh key={`t${sq}`} position={[x, 0.02, z]} rotation={[-Math.PI / 2, 0, 0]} onClick={(e) => { e.stopPropagation(); click(sq); }}>
            {capture ? <ringGeometry args={[0.36, 0.46, 32]} /> : <circleGeometry args={[0.17, 32]} />}
            <meshBasicMaterial color="#2f3a8f" transparent opacity={0.85} />
          </mesh>
        );
      })}
      {pieces.map((p) => (
        <AnimatedPiece
          key={`${p.square}-${p.color}${p.type}-${lastMove?.to === p.square ? lastMove.from : ""}`}
          square={p.square}
          kind={p.type}
          side={p.color}
          from={lastMove?.to === p.square ? lastMove.from : undefined}
          onClick={() => click(p.square)}
        />
      ))}
      <ContactShadows position={[0, -0.62, 0]} opacity={0.45} scale={13} blur={2.4} far={3} />
      <OrbitControls
        makeDefault
        enableZoom={false}
        enablePan={false}
        minPolarAngle={0.2}
        maxPolarAngle={0.75}
        minAzimuthAngle={orientation === "white" ? -0.7 : Math.PI - 0.7}
        maxAzimuthAngle={orientation === "white" ? 0.7 : Math.PI + 0.7}
      />
    </>
  );
}

export default function Board3D(props: Props) {
  const z = props.orientation === "white" ? 7.4 : -7.4;
  return (
    <div className="aspect-[13/10] w-full cursor-pointer">
      <Canvas key={props.orientation} shadows dpr={[1, 2]} gl={{ alpha: true }} camera={{ position: [0, 11.5, z], fov: 35 }}>
        <BoardScene {...props} />
      </Canvas>
    </div>
  );
}
