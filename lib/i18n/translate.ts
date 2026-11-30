import "server-only";
import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { uiTranslations } from "@/db/schema";
import { providerFetch } from "@/lib/integrations/gateway";
import type { LanguageCode } from "./languages";
import { STRINGS, type StringKey } from "./strings";

const hash = (s: string) => createHash("sha1").update(s).digest("hex").slice(0, 12);
const inflight = new Map<string, Promise<Record<string, string>>>();

async function sarvamTranslate(text: string, target: LanguageCode, attempt = 0): Promise<string> {
  const res = await providerFetch("sarvam", "/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      input: text,
      source_language_code: "en-IN",
      target_language_code: target,
      model: "sarvam-translate:v1",
    }),
    timeoutMs: 30_000,
  });
  if (res.status === 429 && attempt < 5) {
    await new Promise((r) => setTimeout(r, 800 * 2 ** attempt + Math.random() * 400));
    return sarvamTranslate(text, target, attempt + 1);
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || typeof body?.translated_text !== "string") {
    throw new Error(`Sarvam translate ${res.status}: ${JSON.stringify(body).slice(0, 200)}`);
  }
  return body.translated_text as string;
}

/** Groups single-line strings into requests under the model's input limit. */
function chunk(keys: StringKey[], limit = 1500) {
  const groups: StringKey[][] = [];
  let current: StringKey[] = [];
  let size = 0;
  for (const key of keys) {
    const len = STRINGS[key].length + 1;
    if (current.length && size + len > limit) {
      groups.push(current);
      current = [];
      size = 0;
    }
    current.push(key);
    size += len;
  }
  if (current.length) groups.push(current);
  return groups;
}

async function pool<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await fn(item);
  }));
}

/**
 * Only the fixed STRINGS dictionary is ever translated, so anonymous visitors can
 * trigger at most one Sarvam call per string per language; results are cached in Neon.
 */
async function build(lang: LanguageCode) {
  const cached = await db.select().from(uiTranslations).where(eq(uiTranslations.lang, lang));
  const out: Record<string, string> = {};
  const missing: StringKey[] = [];
  for (const key of Object.keys(STRINGS) as StringKey[]) {
    const row = cached.find((r) => r.key === key);
    if (row && row.sourceHash === hash(STRINGS[key])) out[key] = row.text;
    else missing.push(key);
  }

  const save = async (key: StringKey, text: string) => {
    out[key] = text;
    await db
      .insert(uiTranslations)
      .values({ lang, key, sourceHash: hash(STRINGS[key]), text })
      .onConflictDoUpdate({ target: [uiTranslations.lang, uiTranslations.key], set: { text, sourceHash: hash(STRINGS[key]) } });
  };

  await pool(chunk(missing), 2, async (group) => {
    try {
      const lines = (await sarvamTranslate(group.map((k) => STRINGS[k]).join("\n"), lang))
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length === group.length) {
        for (let i = 0; i < group.length; i++) await save(group[i], lines[i]);
        return;
      }
      for (const key of group) await save(key, await sarvamTranslate(STRINGS[key], lang));
    } catch (error) {
      console.error("translate failed", lang, group.join(","), (error as Error).message);
    }
  });
  return out;
}

export function getTranslations(lang: LanguageCode) {
  if (lang === "en-IN") return Promise.resolve({ ...STRINGS } as Record<string, string>);
  let job = inflight.get(lang);
  if (!job) {
    job = build(lang).finally(() => inflight.delete(lang));
    inflight.set(lang, job);
  }
  return job;
}
