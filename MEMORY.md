# Chaupal project memory

Working notes for humans and agents. Update the changelog with every commit.

## Current state

- Sprite: `chaupal` in org `gauarv-chaudhary`, URL https://chaupal-bujty.sprites.app
- Sprites Connectors (custom API, access policy `name_prefix: chaupal`):
  - `openai` → `https://api.sprites.dev/v1/gateway/custom_api/rTlqTNWgeImjGXKvtpfS3g` (Bearer)
  - `gnani` → `https://api.sprites.dev/v1/gateway/custom_api/jl3-xge-doE-81C2Ik_fBQ` (`X-API-Key-ID`)
- Agent model: `AGENT_MODEL=gpt-5.4-mini` (listed through the connector from inside the Sprite)
- Database: Neon via Drizzle; migrations in `drizzle/`.

## Decisions

- Build on the existing Next.js 16 + Clerk + Neon stack; no new infrastructure.
- Multiplayer sync is polling (1.5s visible, backoff hidden), not WebSockets.
- Telegram account linking uses a single-use deep-link token checked with `getUpdates`,
  so no public webhook or Clerk exception is needed.
- Out of scope for the Hacksgiving deadline: HarfBuzz greeting tracing, Box, MCP app
  card, Chess.com, Stockfish, streaming voice.

## Blockers / manual steps

- Telegram bot token not provided yet (BotFather). Sharing falls back to a link.
- Repository is private; judges need access.

## Changelog

- 2026-11-30 — `chore: add project memory, agent rules and Sprite deploy pipeline`.
  Installed the sprite CLI, created the `chaupal` Sprite, created `openai` and `gnani`
  custom connectors via the Sprites API, verified the OpenAI connector from inside the
  Sprite (model list returned). Added gateway-aware provider fetch, deploy/start
  scripts and the connector smoke test.
- 2026-11-30 — `feat: neobrutalist Chaupal design system and landing page`. shadcn +
  neobrutalism registry (button, card, badge, input, alert), chaupal palette (haldi,
  genda, sindoor, mor, neel, kajal), Archivo Black / Space Grotesk / Mukta, 20px base.
  Landing page with the knight-captures-rook hero. Proxy now lets public static files
  through and rewrites missing second factor to a friendly `/two-step` page (check kept).
- 2026-11-30 — `feat: add social game schema, profile provisioning and dashboard`.
  Additive migration `0001_social_games` (games, game_moves, rangolis, messages, shares,
  profile columns) applied to Neon. `ensureProfile()` upserts the profile; `/dashboard`
  shows the four tiles and recent games. Sign-in/up fallback redirects now `/dashboard`.
