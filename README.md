# Chaupal · चौपाल

**Good company is just a conversation away.**

[![Live demo](https://img.shields.io/badge/demo-chaupal--bujty.sprites.app-indigo)](https://chaupal-bujty.sprites.app)
[![Hacksgiving 2026](https://img.shields.io/badge/Fly.io-Hacksgiving%202026-7c3aed)](https://fly.io/hacksgiving/)

In an Indian village, the evening square is the *chaupal*: a lamp, a board, and someone across it.
For many elders today, the person across the board lives in another city. **Chaupal** rebuilds that
square as a **voice-first companion** on a [Fly.io Sprite](https://fly.io/sprites/). A grandmother
speaks in Hindi; her agent plays her move on a real chessboard that her grandson sees on his phone,
colours the rangoli she describes, translates the page into any of 22 Indian languages, and shares
with the family **only when she says *haan***.

| | |
| --- | --- |
| **Live demo** | [https://chaupal-bujty.sprites.app](https://chaupal-bujty.sprites.app) |
| **Hacksgiving** | Built for [Fly.io Hacksgiving 2026](https://fly.io/hacksgiving/) — agent on a Sprite, AI via **Sprites Connectors** (no provider keys on the machine) |

## See it live

Open [chaupal-bujty.sprites.app](https://chaupal-bujty.sprites.app): **landing** (3D chess hero), **language picker** (22 Indian languages + English via Sarvam), **consent card** on the landing page, then **Sign in** (Google, GitHub, Facebook, Microsoft). After sign-in: **Dashboard** (voice), **Play** (3D chess), **Rangoli**, **Family** (Telegram).

## What it does

- **Talk in Hindi, English or Hinglish.** Tap the big red button. Gnani Prisma transcribes, the agent
  acts, Gnani Timbre answers aloud. A text box is always there if the mic is awkward.
- **Chess across cities.** Invite family with a link, or practise against the computer. Moves from touch
  or voice (“घोड़े से उसका हाथी काट दो”, “knight to f3”). Both screens stay in sync by polling.
- **3D board only.** Interactive three.js board in the game room — click a piece, then a square; illegal
  moves never reach the server.
- **Engines own the truth.** chess.js validates every move; the LLM never invents legality. Stale moves are
  refused when the opponent moved first (revision check on `games`).
- **Rangoli at the doorstep.** A deterministic generator draws the pattern; the agent only picks design and
  colours. “बीच में पीला, बाहर लाल” fills exactly the centre and border.
- **22 languages + English.** Dictionary strings and on-page text go through Sarvam (cached in Postgres).
- **Nothing leaves without her say.** Telegram shares start as *pending*. The server rejects
  `confirm_share` in the same agent turn that created the share; it needs the next “हाँ” or a tap on
  *हाँ, भेजो*. *मत भेजो* keeps it at home.

## Two-minute demo (for judges)

1. Open the [landing page](https://chaupal-bujty.sprites.app) — watch the 3D chess animation; switch language to Marathi or Tamil.
2. **Sign in** (Google or GitHub) on a tablet (“Dadi”) and on a phone (“grandson”).
3. Dadi: tap the red button — “शतरंज खेलते हैं, मेरे पोते को बुलाओ” (or use the text box).
4. **Family → Connect Telegram** (optional) or copy the invite link; grandson opens `/join/...`.
5. Dadi: “घोड़ा f3 पर चलाओ” — Nf3 appears on both boards within seconds.
6. **Rangoli**: “बीच में पीला, बाहर लाल” — only those regions fill.
7. “मेरी रंगोली परिवार को दिखाओ” → consent card → “मत भेजो”, then again → “हाँ” to send (when Telegram is configured).

From inside the Sprite:

```bash
sprite exec -- node /home/sprite/chaupal/scripts/connector-smoke.mjs
```

## Architecture

```mermaid
flowchart LR
  Touch["Board and rangoli UI"] --> ActionsApi["/api/actions/name"]
  Voice["Mic, Gnani STT"] --> Agent["/api/agent tool loop"]
  Agent --> Registry
  ActionsApi --> Registry["lib/actions registry (zod)"]
  Registry --> Chess["chess.js + revision check"]
  Registry --> Rangoli["Rangoli generator"]
  Registry --> Share["Pending share, consent check"]
  Share --> Telegram["Telegram Bot API"]
  Agent --> LLM["OpenAI via Sprites Connector"]
  Voice --> Gnani["Gnani via Sprites Connector"]
  I18n["Language picker"] --> Sarvam["Sarvam via Sprites Connector"]
  Registry --> Neon[("Neon Postgres")]
```

**One action layer:** touch, voice and the agent all call `runAction(name, ctx, input)` in `lib/actions`.
Each action validates input with zod and scopes every query to the signed-in Clerk user.

### Sprites Connectors (Hacksgiving requirement)

| Connector | Type | Used for |
| --- | --- | --- |
| `openai` | Custom API (Bearer) | Agent reasoning and tool calls (`gpt-5.4-mini`) |
| `gnani` | Custom API (`X-API-Key-ID`) | Prisma v3.0 STT, Timbre v2.5 TTS |
| `sarvam` | Custom API (`api-subscription-key`) | UI translation (22 scheduled languages + English) |

On the Sprite, `LLM_BASE_URL`, `GNANI_BASE_URL` and `SARVAM_BASE_URL` point at
`https://api.sprites.dev/v1/gateway/custom_api/<connection_id>`. `lib/integrations/gateway.ts` does **not**
attach provider keys to those gateway URLs, and `scripts/sprite-deploy.sh` strips keys from the uploaded
env — so **OpenAI, Gnani and Sarvam credentials never live on the Sprite filesystem**.

## Prerequisites

| Tool | Version / notes |
| --- | --- |
| **Node.js** | 20+ (project tested on 24) |
| **npm** | 10+ |
| **Git** | clone this repo |
| **Clerk** | app with social SSO (Google, GitHub, Facebook, Microsoft) |
| **Neon** | Postgres database (`DATABASE_URL` + `DATABASE_URL_UNPOOLED` for migrations) |
| **OpenAI** | API key for local dev (Sprite uses Connector instead) |
| **Gnani** | API key for local speech (`api.vachana.ai`) |
| **Sarvam** | API key for local translation (`api.sarvam.ai`) |
| **Fly Sprites** (deploy only) | [sprite CLI](https://sprites.dev), org with Connectors configured |
| **Telegram** (optional) | Bot token from [@BotFather](https://t.me/BotFather) |

## Clone and run locally

### 1. Get the code

```bash
git clone https://github.com/ANAMASGARD/chaupal.git
cd chaupal
```

### 2. Install dependencies

```bash
npm ci
```

### 3. Configure environment

```bash
cp .env.example .env.local
```

Fill in `.env.local` (see table below). At minimum you need **Clerk**, **Neon**, **OpenAI**, and **Gnani**
to use voice and the agent. **Sarvam** is required for non-English UI. **Telegram** is optional.

For local development, keep direct provider URLs:

```bash
LLM_BASE_URL=https://api.openai.com/v1
OPENAI_API_KEY=sk-...
GNANI_BASE_URL=https://api.vachana.ai
GNANI_API_KEY=...
SARVAM_BASE_URL=https://api.sarvam.ai
SARVAM_API_KEY=...
APP_URL=http://localhost:3000
```

### 4. Run database migrations

Migrations use the unpooled Neon URL:

```bash
npm run db:migrate
```

### 5. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), sign in, and go to **Dashboard**.

### 6. Sanity checks

```bash
npm run lint
npm test
npm run build
```

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key |
| `CLERK_SECRET_KEY` | Yes | Clerk secret key |
| `DATABASE_URL` | Yes | Neon pooled connection |
| `DATABASE_URL_UNPOOLED` | Yes | Neon direct connection (migrations) |
| `APP_URL` | Yes | Public origin for invite links (`http://localhost:3000` locally) |
| `LLM_BASE_URL` | Yes | OpenAI-compatible base URL |
| `OPENAI_API_KEY` | Local only | Omit on Sprite (use Connector) |
| `AGENT_MODEL` | No | Default `gpt-5.4-mini` |
| `GNANI_BASE_URL` | Yes | Gnani API base |
| `GNANI_API_KEY` | Local only | Omit on Sprite (use Connector) |
| `SARVAM_BASE_URL` | Yes | Sarvam translate API |
| `SARVAM_API_KEY` | Local only | Omit on Sprite (use Connector) |
| `TELEGRAM_BOT_TOKEN` | Optional | Family Telegram delivery |
| `TELEGRAM_BOT_USERNAME` | Optional | Bot username without `@` |

## Clerk (auth)

1. Create an application at [dashboard.clerk.com](https://dashboard.clerk.com).
2. Enable **Google**, **GitHub**, **Facebook**, and **Microsoft** under *User & authentication → Social connections*.
3. Add `http://localhost:3000` and your Sprite URL to allowed origins / redirect URLs.
4. Copy keys into `.env.local`.

This repo uses the Clerk CLI config under `.clerk/` (social providers, no mandatory 2FA for Google SSO).

## Neon (database)

1. Create a project at [neon.tech](https://neon.tech).
2. Copy **pooled** and **direct** connection strings into `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
3. Run `npm run db:migrate` from your machine.

Schema: `profiles`, `games`, `game_moves`, `rangolis`, `messages`, `shares`, `ui_translations` — see `db/schema.ts`.

## Telegram (optional)

Without a bot, sharing still works: Chaupal asks for consent, then offers text to copy or the system share sheet.

1. Message [@BotFather](https://t.me/BotFather) → `/newbot` → pick name and `..._bot` username.
2. Add to `.env.local`:

   ```bash
   TELEGRAM_BOT_TOKEN=...
   TELEGRAM_BOT_USERNAME=YourBotName
   ```

3. In Chaupal: **Family → Connect Telegram** → open the group or DM link → **Start** in Telegram → **I pressed Start** in the app (15-minute single-use token, polled via `getUpdates` — no webhook).

## Deploy to the Fly.io Sprite

One-time setup:

```bash
curl -fsSL https://sprites.dev/install.sh | sh
sprite login
sprite create chaupal   # skip if you already have the hackathon Sprite
sprite use chaupal
```

Create three **Sprites Connectors** (custom API) for OpenAI, Gnani and Sarvam, with access policy scoped to this app. Put Clerk, Neon, and Telegram vars in `.env.local` on your laptop — **not** provider keys that belong in Connectors.

Deploy the current tree:

```bash
scripts/sprite-deploy.sh
```

The script uploads sources, writes `.env.production.local` on the Sprite (gateway URLs for LLM/Gnani/Sarvam, no provider keys), runs `npm ci` + `npm run build`, and registers the HTTP service on port **8080** with a **public** Sprite URL.

Verify from inside the Sprite:

```bash
sprite exec -- node /home/sprite/chaupal/scripts/connector-smoke.mjs
```

Default public URL: **https://chaupal-bujty.sprites.app** (Sprite URLs are always `https://<name>-<org-id>.sprites.app`).

## Tests

```bash
npm test
# 23 unit tests (consent, chess rules, rangoli, i18n filters) + 4 skipped live cases

LIVE=1 npx vitest run tests/live-agent.test.ts
# Real agent + Neon + OpenAI + Gnani (needs .env.local keys)
```

## Project layout

```
app/                 Next.js routes (landing, dashboard, play, rangoli, family, API)
components/          UI (3D chess, voice bar, i18n, neobrutalism shadcn)
lib/actions/         Single action registry (zod + runAction)
lib/agent/           Voice agent tool loop
lib/chess/           chess.js helpers
lib/rangoli/         Deterministic rangoli generator
lib/integrations/    gateway.ts, gnani, telegram
db/                  Drizzle schema
drizzle/             SQL migrations (additive only)
scripts/             sprite-deploy.sh, connector-smoke.mjs, capture-readme-screenshots.mjs
docs/                SUBMISSION.md, screenshots for README
```

Agent-oriented notes: [`AGENTS.md`](AGENTS.md) · Changelog: [`MEMORY.md`](MEMORY.md) · Judge kit: [`docs/SUBMISSION.md`](docs/SUBMISSION.md).

## Regenerating README screenshots

```bash
npx --yes playwright@1.49.1 install chromium
node scripts/capture-readme-screenshots.mjs
# Optional: SCREENSHOT_BASE=http://localhost:3000 node scripts/capture-readme-screenshots.mjs
```

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · Tailwind CSS 4 ·
[neobrutalism](https://neobrutalism.com) shadcn registry · Clerk · Neon + Drizzle · chess.js ·
three.js / react-three-fiber · zod · Gnani · OpenAI · Sarvam · Telegram Bot API · Fly.io Sprites.

## Known limitations

- Multiplayer sync is polling (1.5 s visible, 6 s hidden), not WebSockets.
- Pawn promotion from touch always promotes to queen; voice can name the piece.
- Telegram needs a bot token on the server for delivery to a group.
- In-process rate limits — fine for a single Sprite demo.

## Privacy

Audio goes to Gnani for transcription and is not stored. Conversation text is stored in Neon for short agent memory. Nothing is sent to Telegram without an explicit yes in a new turn.

## License

MIT — see repository default license if present; otherwise treat as hackathon submission source for judging.