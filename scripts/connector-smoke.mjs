// Run inside the Sprite: node scripts/connector-smoke.mjs
// Makes genuine requests through the Sprites Connector gateway (no keys attached).
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.production.local", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
);

const results = [];
async function check(name, fn) {
  const started = Date.now();
  try {
    const detail = await fn();
    results.push({ name, ok: true, ms: Date.now() - started, detail });
  } catch (error) {
    results.push({ name, ok: false, ms: Date.now() - started, detail: String(error) });
  }
}

await check("gateway list", async () => {
  const res = await fetch("https://api.sprites.dev/v1/gateway/list");
  const body = await res.json();
  return `${res.status} connected=${(body.connected ?? body.connections ?? []).length ?? "?"}`;
});

await check("openai chat completion", async () => {
  const res = await fetch(`${env.LLM_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: env.AGENT_MODEL,
      messages: [{ role: "user", content: "Reply with one Hindi word meaning hello." }],
    }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(body).slice(0, 200)}`);
  return body.choices[0].message.content;
});

await check("gnani tts", async () => {
  const res = await fetch(`${env.GNANI_BASE_URL}/api/v1/tts/inference`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: "नमस्ते, चौपाल में आपका स्वागत है।",
      voice: "Poorvi",
      model: "timbre-v2.5",
      language: "hi-en",
      speed: 1,
      audio_config: { sample_rate: 24000, num_channels: 1, sample_width: 2, encoding: "linear_pcm", container: "wav" },
    }),
  });
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (!res.ok) throw new Error(`${res.status} ${new TextDecoder().decode(bytes.slice(0, 200))}`);
  return `${bytes.length} bytes ${new TextDecoder().decode(bytes.slice(0, 4))}`;
});

console.table(results);
process.exit(results.every((r) => r.ok) ? 0 : 1);
