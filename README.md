# Chaupal · चौपाल

**Good company is just a conversation away.**

In an Indian village, the evening square is the *chaupal*: a lamp, a board, and someone across it.
For many elders today, the person across the board lives in another city. Chaupal rebuilds that
square as a voice-first companion. A grandmother speaks in Hindi; her agent plays her move on a real
chessboard that her grandson sees on his phone, colours the rangoli she describes, and shares it with
the family only when she says *haan*.

Live on a Fly.io Sprite: **https://chaupal-bujty.sprites.app**

Built for [Fly.io Hacksgiving 2026](https://fly.io/hacksgiving/).

## What it does

- **Talk in Hindi, English or Hinglish.** Tap the big red button. Gnani Prisma transcribes, the agent
  acts, Gnani Timbre answers aloud. A text box is always available as a fallback.
- **Chess across cities.** Invite a family member with a link, or practise with the computer. Moves come
  from touch or voice ("घोड़े से उसका हाथी काट दो", "knight to f3"). Both screens stay in sync by polling.
- **Engines own the truth.** chess.js validates every move on the server; the LLM never decides legality.
  If the grandson moves first, the agent's stale move is refused against the board's revision and the
  user is told why.
- **Rangoli at the doorstep.** A deterministic generator draws the pattern; the agent only chooses the
  design and colours. "बीच में पीला, बाहर लाल" fills exactly the centre and the border.
- **Nothing leaves without her say.** Sharing to Telegram is a pending share. The server refuses a
  confirmation from the same agent turn that prepared it; it needs her next "हाँ" or a tap on
  *हाँ, भेजो*. *मत भेजो* keeps it at home.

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
  Registry --> Neon[("Neon Postgres")]
```

One action layer: touch, voice and the agent all call the same `runAction(name, ctx, input)`
(`lib/actions`). Each action validates input with zod and scopes every query to the signed-in Clerk user.

### Sprites Connectors in use

| Connector | Type | Used for |
| --- | --- | --- |
| `openai` | Custom API (Bearer) | The agent's reasoning and tool calls (`gpt-5.4-mini`) |
| `gnani` | Custom API (`X-API-Key-ID`) | Prisma v3.0 speech-to-text, Timbre v2.5 text-to-speech |
| `sarvam` | Custom API (`api-subscription-key`) | Translating the UI into 22 Indian languages |

Inside the Sprite, `LLM_BASE_URL` and `GNANI_BASE_URL` point at
`https://api.sprites.dev/v1/gateway/custom_api/<connection_id>`. `lib/integrations/gateway.ts` attaches
no key to gateway URLs, and the deploy script strips `OPENAI_API_KEY` / `GNANI_API_KEY` from the Sprite's
environment, so provider keys never exist on the machine. `scripts/connector-smoke.mjs` verifies both
connectors from inside the Sprite.

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · Tailwind CSS 4 with the
[neobrutalism](https://neobrutalism.com) shadcn registry · Clerk (Google, GitHub, Facebook, Microsoft SSO) · Neon
Postgres + Drizzle · chess.js + react-chessboard · zod · Gnani · OpenAI · Telegram Bot API · Fly.io Sprites.

## Run locally

```bash
npm ci
cp .env.example .env.local   # fill Clerk, Neon, OPENAI_API_KEY, GNANI_API_KEY
npm run db:migrate
npm run dev
```

Locally, `LLM_BASE_URL=https://api.openai.com/v1` and `GNANI_BASE_URL=https://api.vachana.ai` with keys.

### Telegram (optional)

1. Create a bot with [@BotFather](https://t.me/BotFather); set `TELEGRAM_BOT_TOKEN` and
   `TELEGRAM_BOT_USERNAME`.
2. In Chaupal, open **Family → Connect Telegram**, add the bot to the family group (or your own chat) and
   press Start, then **I pressed Start**. The single-use token expires after 15 minutes and is checked with
   `getUpdates`, so no public webhook is required.

Without a bot token, sharing still asks for consent and then offers the text through the system share sheet.

## Deploy to the Sprite

```bash
curl -fsSL https://sprites.dev/install.sh | sh && sprite login
sprite create chaupal && sprite use chaupal
scripts/sprite-deploy.sh                       # upload, npm ci, build, register service, public URL
sprite exec -- node /home/sprite/chaupal/scripts/connector-smoke.mjs
```

The app runs as a Sprite **service** (`sprite-env services create chaupal ... --http-port 8080`), so it
restarts on every wake; nothing depends on a terminal session.

## Tests

```bash
npm test                                         # 20 unit tests: rules, consent, link tokens, rangoli
LIVE=1 npx vitest run tests/live-agent.test.ts   # real agent + Neon + OpenAI + Gnani
```

The live suite checks that a Hindi request starts a computer game and "घोड़ा f3 पर चलाओ" plays Nf3 with a
Hindi reply; that sharing waits for the next "हाँ"; that the rangoli fills exactly the named regions; and
that Gnani TTS → STT round-trips Hindi.

## Known limitations

- Multiplayer sync is polling (1.5 s visible, 6 s hidden), not WebSockets.
- Pawn promotion from touch always makes a queen; voice can name the piece.
- Telegram delivery needs a bot token configured on the server.
- Rate limits are per process, which is fine for one Sprite.
- Not built yet (roadmap): HarfBuzz-shaped greeting tracing, Box memories, an MCP app card, Chess.com stats.

## Privacy

Audio is sent to Gnani for transcription and not stored. Conversations (text only) are stored in Neon for
the agent's short memory. Nothing is sent to Telegram without the user's explicit yes.
