"use client";

import { ContactShadows, OrbitControls, Outlines, RoundedBox } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

export type Kind = "p" | "n" | "b" | "r" | "q" | "k";
export type Side = "w" | "b";
type PieceState = { id: string; kind: Kind; side: Side; square: string; captured: boolean };

export type SpokenMove = { uci: string; hi?: string; en?: string };

/** A short Italian-game line; white's moves carry the spoken request that produced them. */
export const SCRIPT: SpokenMove[] = [
  { uci: "e2e4", hi: "प्यादा e4 पर", en: "Pawn to e4" },
  { uci: "e7e5" },
  { uci: "g1f3", hi: "घोड़ा f3 पर चलाओ", en: "Knight to f3" },
  { uci: "b8c6" },
  { uci: "f1c4", hi: "ऊँट c4 पर", en: "Bishop to c4" },
  { uci: "g8f6" },
  { uci: "f3g5", hi: "घोड़ा g5 पर", en: "Knight to g5" },
  { uci: "d7d5" },
  { uci: "e4d5", hi: "प्यादे से d5 काटो", en: "Pawn takes d5" },
  { uci: "f6d5" },
  { uci: "g5f7", hi: "घोड़े से f7 काटो!", en: "Knight takes f7!" },
];

export const IVORY = "#fff6e0";
export const NEEL = "#2f3a8f";
export const DEEP_BLUE = "#1d2b8f";
export const HALDI = "#fff1c9";
export const MOR = "#0e7c7b";

function initialPieces(): PieceState[] {
  const back: Kind[] = ["r", "n", "b", "q", "k", "b", "n", "r"];
  const files = "abcdefgh";
  const out: PieceState[] = [];
  for (let i = 0; i < 8; i++) {
    out.push({ id: `w${back[i]}${i}`, kind: back[i], side: "w", square: `${files[i]}1`, captured: false });
    out.push({ id: `wp${i}`, kind: "p", side: "w", square: `${files[i]}2`, captured: false });
    out.push({ id: `bp${i}`, kind: "p", side: "b", square: `${files[i]}7`, captured: false });
    out.push({ id: `b${back[i]}${i}`, kind: back[i], side: "b", square: `${files[i]}8`, captured: false });
  }
  return out;
}

export function squareToXZ(square: string): [number, number] {
  return [square.charCodeAt(0) - 97 - 3.5, 3.5 - (Number(square[1]) - 1)];
}

function lathe(points: [number, number][]) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 32);
}

const BASE: [number, number][] = [[0, 0], [0.36, 0], [0.36, 0.07], [0.3, 0.11], [0.32, 0.15], [0.22, 0.2]];

export function useGeometries() {
  return useMemo(() => {
    const knightShape = new THREE.Shape();
    const pts: [number, number][] = [[-0.2, 0], [0.22, 0], [0.18, 0.28], [0.26, 0.52], [0.2, 0.62], [0.02, 0.74], [-0.04, 0.66], [-0.3, 0.5], [-0.32, 0.4], [-0.12, 0.38], [-0.2, 0.2]];
    knightShape.moveTo(...pts[0]);
    for (const p of pts.slice(1)) knightShape.lineTo(...p);
    knightShape.closePath();
    const head = new THREE.ExtrudeGeometry(knightShape, { depth: 0.26, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 });
    head.translate(0, 0, -0.13);

    return {
      p: lathe([...BASE, [0.13, 0.42], [0.2, 0.46], [0.11, 0.5], [0, 0.5]]),
      pHead: new THREE.SphereGeometry(0.15, 24, 16),
      r: lathe([...BASE, [0.2, 0.55], [0.3, 0.6], [0.3, 0.8], [0, 0.8]]),
      b: lathe([...BASE, [0.13, 0.55], [0.22, 0.6], [0.12, 0.64], [0, 0.64]]),
      bHead: new THREE.SphereGeometry(0.16, 24, 16).scale(1, 1.45, 1),
      q: lathe([...BASE, [0.15, 0.7], [0.26, 0.76], [0.16, 0.8], [0.24, 0.98], [0, 1.0]]),
      k: lathe([...BASE, [0.16, 0.78], [0.27, 0.84], [0.17, 0.88], [0.22, 1.02], [0, 1.04]]),
      nBase: lathe([...BASE, [0.24, 0.26], [0, 0.26]]),
      nHead: head,
      ball: new THREE.SphereGeometry(0.06, 16, 12),
      crossV: new THREE.BoxGeometry(0.07, 0.26, 0.07),
      crossH: new THREE.BoxGeometry(0.2, 0.07, 0.07),
      merlon: new THREE.BoxGeometry(0.12, 0.12, 0.12),
    };
  }, []);
}

export type Geos = ReturnType<typeof useGeometries>;

export function PieceBody({ kind, side, geos }: { kind: Kind; side: Side; geos: Geos }) {
  const color = side === "w" ? IVORY : DEEP_BLUE;
  const mat = <meshStandardMaterial color={color} roughness={side === "w" ? 0.45 : 0.3} metalness={side === "w" ? 0.05 : 0.25} />;
  const outline = <Outlines thickness={0.025} color="black" />;
  const part = (key: string, geo: THREE.BufferGeometry, pos: [number, number, number] = [0, 0, 0], rot?: [number, number, number]) => (
    <mesh key={key} geometry={geo} position={pos} rotation={rot} castShadow>
      {mat}
      {outline}
    </mesh>
  );

  switch (kind) {
    case "p":
      return <>{part("a", geos.p)}{part("b", geos.pHead, [0, 0.6, 0])}</>;
    case "r":
      return (
        <>
          {part("a", geos.r)}
          {[0, 1, 2, 3].map((i) => part(`m${i}`, geos.merlon, [Math.cos((i * Math.PI) / 2) * 0.2, 0.86, Math.sin((i * Math.PI) / 2) * 0.2]))}
        </>
      );
    case "b":
      return <>{part("a", geos.b)}{part("b", geos.bHead, [0, 0.8, 0])}{part("c", geos.ball, [0, 1.06, 0])}</>;
    case "q":
      return <>{part("a", geos.q)}{part("b", geos.ball, [0, 1.06, 0])}</>;
    case "k":
      return <>{part("a", geos.k)}{part("b", geos.crossV, [0, 1.18, 0])}{part("c", geos.crossH, [0, 1.2, 0])}</>;
    case "n":
      return <>{part("a", geos.nBase)}{part("b", geos.nHead, [0, 0.24, 0], [0, side === "w" ? -Math.PI / 2 : Math.PI / 2, 0])}</>;
    default: {
      const never: never = kind;
      return never;
    }
  }
}

function Piece({ piece, geos, animate }: { piece: PieceState; geos: Geos; animate: boolean }) {
  const group = useRef<THREE.Group>(null);
  const from = useRef<THREE.Vector3 | null>(null);
  const started = useRef(0);
  const [x, z] = squareToXZ(piece.square);

  useEffect(() => {
    if (group.current) {
      from.current = group.current.position.clone();
      started.current = performance.now();
    }
  }, [piece.square, piece.captured]);

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const targetY = piece.captured ? -1.4 : 0;
    if (!animate || !from.current) {
      g.position.set(x, targetY, z);
      g.visible = !piece.captured;
      return;
    }
    const t = Math.min(1, (performance.now() - started.current) / (piece.captured ? 900 : 750));
    const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const lift = piece.kind === "n" && !piece.captured ? Math.sin(t * Math.PI) * 0.9 : Math.sin(t * Math.PI) * 0.18;
    g.position.set(
      THREE.MathUtils.lerp(from.current.x, x, e),
      THREE.MathUtils.lerp(from.current.y, targetY, e) + (piece.captured ? 0 : lift),
      THREE.MathUtils.lerp(from.current.z, z, e),
    );
    g.scale.setScalar(piece.captured ? 1 - e * 0.6 : 1);
    g.visible = !(piece.captured && t >= 1);
  });

  return (
    <group ref={group} position={[x, 0, z]}>
      <PieceBody kind={piece.kind} side={piece.side} geos={geos} />
    </group>
  );
}

function Board() {
  const squares = [];
  for (let f = 0; f < 8; f++) {
    for (let r = 0; r < 8; r++) {
      squares.push(
        <mesh key={`${f}${r}`} position={[f - 3.5, -0.05, r - 3.5]} receiveShadow>
          <boxGeometry args={[1, 0.1, 1]} />
          <meshStandardMaterial color={(f + r) % 2 === 0 ? HALDI : MOR} roughness={0.8} />
        </mesh>,
      );
    }
  }
  return (
    <group>
      <RoundedBox args={[9, 0.5, 9]} radius={0.18} position={[0, -0.36, 0]} receiveShadow>
        <meshStandardMaterial color="#ffb703" roughness={0.6} />
        <Outlines thickness={0.05} color="black" />
      </RoundedBox>
      {squares}
    </group>
  );
}

function Scene({ onSpoken, animate }: { onSpoken: (move: SpokenMove | null) => void; animate: boolean }) {
  const geos = useGeometries();
  const [pieces, setPieces] = useState(initialPieces);
  const step = useRef(0);

  useEffect(() => {
    if (!animate) return;
    const tick = () => {
      if (step.current >= SCRIPT.length) {
        step.current = 0;
        setPieces(initialPieces());
        onSpoken(null);
        return;
      }
      const move = SCRIPT[step.current++];
      const fromSq = move.uci.slice(0, 2);
      const toSq = move.uci.slice(2, 4);
      setPieces((prev) =>
        prev.map((p) =>
          !p.captured && p.square === toSq ? { ...p, captured: true } : !p.captured && p.square === fromSq ? { ...p, square: toSq } : p,
        ),
      );
      if (move.hi) onSpoken(move);
    };
    const timer = setInterval(tick, 2100);
    return () => clearInterval(timer);
  }, [animate, onSpoken]);

  return (
    <>
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#fff1c9", "#1b2160", 0.6]} />
      <pointLight position={[3.5, 6, 3]} intensity={60} color="#ffb347" castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-6, 8, -4]} intensity={0.6} color="#b8c4ff" />
      <Board />
      {pieces.map((p) => (
        <Piece key={p.id} piece={p} geos={geos} animate={animate} />
      ))}
      <ContactShadows position={[0, -0.62, 0]} opacity={0.55} scale={14} blur={2.4} far={3} />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate={animate}
        autoRotateSpeed={0.5}
        minPolarAngle={0.55}
        maxPolarAngle={1.15}
      />
    </>
  );
}

export default function ChessScene({ onSpoken }: { onSpoken: (move: SpokenMove | null) => void }) {
  const [animate, setAnimate] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading a media query after mount
    setAnimate(!mq.matches);
  }, []);

  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 10.5, 11.5], fov: 40 }} gl={{ antialias: true, alpha: true }}>
      <Scene onSpoken={onSpoken} animate={animate} />
    </Canvas>
  );
}
