<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Chaupal (चौपाल) — agent guide

Voice-first, Hindi-first companion for older adults: chess with family across devices,
a rangoli generator driven by voice, and consent-gated sharing to Telegram. Runs on a
Fly.io Sprite; the agent's LLM and Gnani speech go through Sprites Connectors.

## Rules that must not be broken

- **One action layer.** Every capability is an action in `lib/actions/` with a zod
  input schema. The board UI (`/api/actions/[name]`), the voice agent (`lib/agent`) and
  any future surface call the same `runAction`. Never add a capability only to one surface.
- **Engines own the truth.** chess.js decides legality and outcomes; the rangoli
  generator decides geometry. The LLM only chooses parameters and never invents a
  board, move, colour region or result.
- **Revisions.** Every mutable row (`games`, `rangolis`) has a `revision`. Writes pass
  `expectedRevision` and use a conditional `UPDATE ... WHERE revision = $expected`.
  A stale write is refused with a readable reason (HTTP 409), never retried silently.
- **Consent.** Anything that leaves the house (Telegram) is created as a pending share.
  `confirm_share` is rejected in the same agent turn that created the share; it needs a
  new human turn ("haan") or a button tap. "Mat bhejo" cancels.
- **Keys stay out of the Sprite.** `lib/integrations/gateway.ts` attaches provider keys
  only when the base URL is not a Sprites gateway URL (local dev). Never write
  `OPENAI_API_KEY`/`GNANI_API_KEY` into the Sprite.
- **Auth.** Every query is scoped to the Clerk user from `requireUser()`; never trust a
  client-supplied user ID. Second-factor enforcement in `proxy.ts` stays.
- Accessibility: 20px base text, 48px touch targets, visible focus, reduced motion,
  bilingual labels for primary controls.

## Layout

- `app/` routes; `components/ui` (neobrutalism shadcn registry), `components/*` features
- `lib/actions` registry + actions, `lib/chess`, `lib/rangoli`, `lib/agent`,
  `lib/integrations` (gateway, gnani, telegram), `lib/auth`
- `db/schema.ts` + `drizzle/` migrations (additive only)
- `scripts/sprite-deploy.sh` deploys to the `chaupal` Sprite; `scripts/connector-smoke.mjs`
  verifies connectors from inside it.

## Commands

- `npm run dev` · `npm run lint` · `npm test` · `npm run build`
- `npm run db:generate` then `npm run db:migrate` (uses `DATABASE_URL_UNPOOLED`)
- `scripts/sprite-deploy.sh` then `sprite exec -- node /home/sprite/chaupal/scripts/connector-smoke.mjs`

## Workflow

One coherent feature per commit (Conventional Commits). Before each commit: lint, test,
build, inspect the diff for secrets, and add a dated entry to the changelog in `MEMORY.md`.
Never claim an integration works without having exercised it.
