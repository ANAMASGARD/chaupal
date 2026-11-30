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

- Telegram bot token not provided yet (BotFather). Sharing falls back to a link. To enable:
  add `TELEGRAM_BOT_TOKEN` and `TELEGRAM_BOT_USERNAME` to `.env.local`, rerun
  `scripts/sprite-deploy.sh`.
- Repository is private; judges need access.
- Not verified by an agent: signed-in browser flows (needs a human with Clerk 2FA), a
  physical microphone, and two real devices. The server paths behind them are covered by
  the live test suite.

## Verification status (2026-11-30)

- Live Sprite: landing 200, `/sign-in` renders Clerk, `/dashboard` redirects to sign-in
  with a public return URL, anonymous `/api/agent` → 401.
- Sprite service `chaupal` registered with `http_port` 8080 (restarts on wake);
  `.env.production.local` mode 600 with no provider keys.
- `connector-smoke.mjs` from inside the Sprite: gateway list (2 connected), OpenAI chat
  completion, Gnani TTS — all ok.
- `npm test`: 20 unit tests pass. `LIVE=1` suite: 4 pass (Hindi chess move, consent,
  rangoli fills, Gnani round trip).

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
- 2026-11-30 — `feat: implement multiplayer chess and game persistence`. Pure
  `lib/chess/engine.ts` (membership, turn, status, revision, legality, outcome) with
  Hindi piece names for legal moves; `lib/chess/repo.ts` persists with a conditional
  `UPDATE ... WHERE revision = expected` and explains stale moves ("Your opponent played
  X first"); two-ply computer opponent. Shared action registry (`lib/actions`) with
  create/get/move/resign actions behind `/api/actions/[name]`; polling `/api/games/[id]`.
  Pages `/play/new`, `/play/[gameId]`, `/join/[code]`. Promotion auto-queens. 10 vitest
  tests pass.
- 2026-11-30 — `feat: add Hindi and English voice interaction with Gnani AI`. Agent tool
  loop (`lib/agent/run.ts`, native fetch, OpenAI-compatible chat completions, max 6 tool
  calls, 12-message history persisted in `messages`) over the shared action registry.
  `gpt-5.4-mini` rejects tools with reasoning effort on chat completions, so
  `reasoning_effort: "none"`. Gnani Prisma v3.0 STT (`hi-IN,en-IN`, `codemix`) and Timbre
  v2.5 TTS routes with size limits and per-user rate limits. Browser recording is decoded
  and re-encoded as 16 kHz mono WAV. Voice bar: tap to talk, states, transcript, tool
  chips, stop, mute, text fallback. Verified live (`LIVE=1 npx vitest run
  tests/live-agent.test.ts`): Hindi request created a computer game, "घोड़ा f3 पर चलाओ"
  played Nf3 with a Hindi reply, and Gnani TTS → STT round-tripped Hindi.
- 2026-11-30 — `feat: integrate Telegram for consent-gated family sharing`. Share actions
  (`share_to_family` → pending, `confirm_share`, `cancel_share`) with `checkConsent`:
  the agent cannot confirm in the turn that created the share; taps on the Haan / Mat
  bhejo card always can. The latest pending share is injected into the agent prompt so
  "haan" confirms rather than re-creating. Telegram via Bot API (native fetch):
  single-use 15-minute deep-link token (`?start=` / `?startgroup=`) verified with
  `getUpdates`, so no webhook or Clerk exception. Without a bot token, confirm reports
  "not connected" and the card offers Web Share / copy. `/family` page shows link status
  and share history. Live test passed (ask → "हाँ, भेज दो" → honest not-connected result).
- 2026-11-30 — `feat: add rangoli generator with voice region fills`. Deterministic SVG
  generator (`lib/rangoli/generator.ts`) with named regions center, inner-ring, petals,
  outer-ring, border; symmetry 6/8/10/12 and lotus/leaf/drop petals. Hindi/Hinglish/English
  colour names (`lib/rangoli/colors.ts`). Revision-checked actions get/fill/set design/
  clear. `/rangoli` studio: tap-to-fill palette, pattern controls, "Show the family" which
  renders the SVG to PNG in the browser and attaches it to the pending share. Live test:
  "बीच में पीला और बाहर लाल भरो" filled exactly {center: yellow, border: red}.
- 2026-11-30 — `feat: social sign-in without mandatory two-factor`. Removed the
  second-factor gate from `proxy.ts` and the `/two-step` page; set Clerk
  `auth_multi_factor.required_for_sign_in/up` to false (MFA stays optional). Enabled
  Google, GitHub, Facebook and Microsoft OAuth on the development instance (shared dev
  credentials; production needs each provider's own client ID/secret). Sign-in/up pages
  use the Chaupal theme and land on `/dashboard`.
- 2026-11-30 — `feat: compact single-screen layout with hamburger menu`. 18px base;
  sticky compact header with a hamburger menu (Home, Play chess, Rangoli, Family,
  Account; Escape/outside click closes, current page highlighted). Chess board and
  rangoli canvas are sized by `--stage: calc(100dvh - 15.5rem)` in a two-column
  `.stage-grid`, so the whole board, status and voice bar fit a 1024×640 laptop window.
  Voice bar is one 64px row; move messages moved to the sidebar; dashboard tiles in 4 columns.
- 2026-11-30 — `style: rounded corners across the neobrutalist UI`. `--radius: 0.75rem`;
  a base-layer rule rounds buttons, inputs and every outlined box (`border-2`,
  `border-[3px]`, `border-[4px]`), with explicit `rounded-*` utilities still winning
  (the mic stays round). Divided lists and the board stage clip to the radius; Clerk
  sign-in/up use the same radius.
- 2026-11-30 — `feat: 3D chess landing hero and 22-language UI via Sarvam`. Landing
  redesigned around an evening-indigo hero with a three.js / @react-three/fiber / drei
  scene: procedural lathe-geometry pieces with black outlines, a marigold board, warm
  lamp lighting, auto-rotating orbit, and a scripted Italian-game line whose white moves
  show the Hindi voice command that produced them (reduced motion = static board).
  Language picker (English + 22 scheduled languages, native names) in the landing and app
  headers; `I18nProvider` + `<T k>` translate the landing, menu and dashboard. Strings
  are translated on demand with Sarvam `sarvam-translate:v1` (batched multi-line requests,
  429 backoff) and cached in the new `ui_translations` table (migration 0002), so anonymous
  visitors can only ever trigger translation of the fixed dictionary. `/api/i18n/[lang]`
  is public. Sarvam goes through a third Sprites Connector (`sarvam`,
  `api-subscription-key`); the key is stripped from the Sprite env. Clerk `UserButton`
  shows on the landing header when signed in, a Sign in button otherwise.
- 2026-11-30 — `feat: playable 3D chess board in the game room`. `components/chess/board-3d.tsx`
  renders the live FEN with the landing page's 3D pieces (exported from `chess-scene.tsx`):
  click a piece then a square, legal targets shown as discs/rings, selected square in
  indigo, last move tinted marigold, moved piece animates (knight hops). Camera sits behind
  the player's colour with limited orbit. Moves still go through the same
  `make_chess_move` action. 2D/3D toggle beside the status line, remembered in
  localStorage; 3D is the default. Not yet clicked through by an agent (needs a signed-in
  session).
- 2026-11-30 — `style: brighter 3D game board`. Removed the navy backdrop (board now sits
  on the haldi page colour), black pieces are true ebony instead of indigo (also on the
  landing scene), camera tilted about 60° so every square is visible like the 2D board,
  orbit limited to small tilts, contact shadows added under the board.
- 2026-11-30 — `feat: 3D-only chess board, frameless and auto-fitted`. Removed the 2D
  board and the 2D/3D toggle (react-chessboard no longer used in the room). The 3D board
  has no outer frame or background; canvas is 13:10 in a wider `.stage-wide` column
  (height still equals `--stage`, so it fits a laptop screen), and drei `<Bounds fit
  observe>` frames the board plus a hidden piece-height box so no corner or back-rank
  piece is cropped at any width. Second side's pieces are deep blue (`#1d2b8f`) again.

## 2026-11-30 — Whole-page translation (Sarvam)
- Picking a language now translates all visible text on the current page (text nodes + placeholder/aria-label/title) via `POST /api/i18n/page` -> Sarvam, cached in `ui_translations` (`dyn:<hash>` keys).
- `components/i18n/page-translator.tsx` observes DOM changes, restores English on switch-back. Moves, URLs, chess notation and Clerk widgets are skipped (`translate="no"`, `shouldTranslate`).
- Endpoint is signed-in only and rate limited (40/min). Not exercised end-to-end signed-in by the agent.
