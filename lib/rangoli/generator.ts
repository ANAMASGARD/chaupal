export const REGIONS = ["center", "inner-ring", "petals", "outer-ring", "border"] as const;
export type Region = (typeof REGIONS)[number];

export const REGION_LABELS: Record<Region, { en: string; hi: string }> = {
  center: { en: "middle", hi: "बीच" },
  "inner-ring": { en: "inner ring", hi: "अंदर का घेरा" },
  petals: { en: "petals", hi: "पंखुड़ियाँ" },
  "outer-ring": { en: "outer ring", hi: "बाहर का घेरा" },
  border: { en: "outside border", hi: "किनारा" },
};

export type RangoliDesign = { symmetry: 6 | 8 | 10 | 12; petal: "lotus" | "leaf" | "drop" };
export const DEFAULT_DESIGN: RangoliDesign = { symmetry: 8, petal: "lotus" };

export type Shape = { region: Region; d: string };

const C = 300;
const r2 = (n: number) => Math.round(n * 100) / 100;

function polar(radius: number, angle: number) {
  return [r2(C + radius * Math.cos(angle)), r2(C + radius * Math.sin(angle))] as const;
}

function annulus(inner: number, outer: number) {
  const ring = (r: number) => `M ${C - r} ${C} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
  return `${ring(outer)} ${ring(inner)}`;
}

function petalPath(angle: number, from: number, to: number, halfWidth: number) {
  const [x0, y0] = polar(from, angle);
  const [x1, y1] = polar(to, angle);
  const mid = (from + to) / 2;
  const [lx, ly] = polar(mid, angle - halfWidth);
  const [rx, ry] = polar(mid, angle + halfWidth);
  return `M ${x0} ${y0} Q ${lx} ${ly} ${x1} ${y1} Q ${rx} ${ry} ${x0} ${y0} Z`;
}

/** Deterministic: the same design always yields the same shapes and region names. */
export function generateRangoli(design: RangoliDesign): Shape[] {
  const n = design.symmetry;
  const step = (2 * Math.PI) / n;
  const width = { lotus: 0.55, leaf: 0.32, drop: 0.42 }[design.petal] * step * 1.6;
  const shapes: Shape[] = [];

  shapes.push({ region: "border", d: Array.from({ length: n * 2 }, (_, i) => petalPath(i * (step / 2) - Math.PI / 2, 228, design.petal === "drop" ? 292 : 280, width / 2.2)).join(" ") });
  shapes.push({ region: "outer-ring", d: annulus(198, 222) });
  shapes.push({
    region: "outer-ring",
    d: Array.from({ length: n * 2 }, (_, i) => {
      const [x, y] = polar(180, i * (step / 2) - Math.PI / 2 + step / 4);
      return `M ${x - 8} ${y} a 8 8 0 1 0 16 0 a 8 8 0 1 0 -16 0 Z`;
    }).join(" "),
  });
  shapes.push({ region: "petals", d: Array.from({ length: n }, (_, i) => petalPath(i * step - Math.PI / 2, 82, 192, width)).join(" ") });
  shapes.push({ region: "inner-ring", d: annulus(52, 78) });
  shapes.push({ region: "center", d: annulus(0.001, 44) });
  return shapes;
}
