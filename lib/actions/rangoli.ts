import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { rangolis } from "@/db/schema";
import { COLORS, resolveColor } from "@/lib/rangoli/colors";
import { DEFAULT_DESIGN, REGIONS, REGION_LABELS, type RangoliDesign } from "@/lib/rangoli/generator";
import { ActionError, defineAction } from "./registry";

export async function loadRangoli(userId: string) {
  const existing = await db.query.rangolis.findFirst({ where: eq(rangolis.ownerId, userId) });
  if (existing) return existing;
  const [created] = await db
    .insert(rangolis)
    .values({ ownerId: userId, design: DEFAULT_DESIGN, fills: {} })
    .onConflictDoNothing()
    .returning();
  return created ?? (await db.query.rangolis.findFirst({ where: eq(rangolis.ownerId, userId) }))!;
}

export function rangoliView(row: Awaited<ReturnType<typeof loadRangoli>>) {
  return {
    design: row.design as RangoliDesign,
    fills: row.fills as Record<string, string>,
    revision: row.revision,
  };
}

async function write(userId: string, expectedRevision: number, set: Partial<typeof rangolis.$inferInsert>) {
  const [row] = await db
    .update(rangolis)
    .set({ ...set, revision: sql`${rangolis.revision} + 1`, updatedAt: new Date() })
    .where(and(eq(rangolis.ownerId, userId), eq(rangolis.revision, expectedRevision)))
    .returning();
  if (!row) {
    throw new ActionError("The rangoli changed in the meantime, so nothing was coloured. Look again and retry.", "stale", 409);
  }
  return rangoliView(row);
}

const regionHelp = REGIONS.map((r) => `${r} (${REGION_LABELS[r].en} / ${REGION_LABELS[r].hi})`).join(", ");
const colorHelp = Object.entries(COLORS).map(([k, c]) => `${k} (${c.hi})`).join(", ");

export const getRangoli = defineAction({
  name: "get_rangoli",
  description: `Read the user's rangoli: design, which regions are filled with which colour, and the revision. Regions: ${regionHelp}. Call before changing it.`,
  input: z.object({}),
  async run(ctx) {
    return { ...rangoliView(await loadRangoli(ctx.userId)), regions: REGIONS, colors: Object.keys(COLORS) };
  },
});

export const fillRangoliRegions = defineAction({
  name: "fill_rangoli_regions",
  description: `Colour named regions of the rangoli. Only the listed regions change. "middle/बीच" = center; "outside/बाहर" = border unless the user says ring. Colours: ${colorHelp}.`,
  input: z.object({
    expectedRevision: z.number().int().nonnegative(),
    fills: z.array(z.object({ region: z.enum(REGIONS), color: z.string().max(30) })).min(1).max(5),
  }),
  async run(ctx, { expectedRevision, fills }) {
    const current = rangoliView(await loadRangoli(ctx.userId));
    const next = { ...current.fills };
    for (const f of fills) {
      const color = resolveColor(f.color);
      if (!color) throw new ActionError(`I don't have the colour "${f.color}". Choose from: ${colorHelp}.`, "unknown_color");
      next[f.region] = color;
    }
    const view = await write(ctx.userId, expectedRevision, { fills: next });
    return { ...view, changed: fills.map((f) => f.region), refresh: true, navigate: "/rangoli" };
  },
});

export const setRangoliDesign = defineAction({
  name: "set_rangoli_design",
  description:
    "Change the rangoli pattern drawn by the generator: symmetry (6, 8, 10 or 12 petals) and petal shape (lotus = wide, leaf = slim, drop = teardrop). Colours are kept.",
  input: z.object({
    expectedRevision: z.number().int().nonnegative(),
    symmetry: z.union([z.literal(6), z.literal(8), z.literal(10), z.literal(12)]),
    petal: z.enum(["lotus", "leaf", "drop"]),
  }),
  async run(ctx, { expectedRevision, symmetry, petal }) {
    const view = await write(ctx.userId, expectedRevision, { design: { symmetry, petal } });
    return { ...view, refresh: true, navigate: "/rangoli" };
  },
});

export const clearRangoli = defineAction({
  name: "clear_rangoli",
  description: "Remove all colours from the rangoli, only when the user asks to start over.",
  input: z.object({ expectedRevision: z.number().int().nonnegative() }),
  async run(ctx, { expectedRevision }) {
    return { ...(await write(ctx.userId, expectedRevision, { fills: {} })), refresh: true, navigate: "/rangoli" };
  },
});

export const rangoliActions = [getRangoli, fillRangoliRegions, setRangoliDesign, clearRangoli];
