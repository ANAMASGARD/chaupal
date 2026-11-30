#!/usr/bin/env bash
# Deploys the working tree to the "chaupal" Sprite and (re)starts its service.
# Usage: scripts/sprite-deploy.sh
set -euo pipefail
cd "$(dirname "$0")/.."

SPRITE="${SPRITE:-chaupal}"
APP_DIR=/home/sprite/chaupal
APP_URL="${APP_URL:-https://chaupal-bujty.sprites.app}"
LLM_CONNECTOR="${LLM_CONNECTOR:-https://api.sprites.dev/v1/gateway/custom_api/rTlqTNWgeImjGXKvtpfS3g}"
GNANI_CONNECTOR="${GNANI_CONNECTOR:-https://api.sprites.dev/v1/gateway/custom_api/jl3-xge-doE-81C2Ik_fBQ}"
SARVAM_CONNECTOR="${SARVAM_CONNECTOR:-https://api.sprites.dev/v1/gateway/custom_api/D35EQ50qJBxVPR7E8NfchA}"

# Production env: everything from .env.local except provider keys, which live in
# Sprites Connectors and must never be copied into the Sprite.
env_file=$(mktemp)
trap 'rm -f "$env_file"' EXIT
grep -vE '^(OPENAI_API_KEY|GNANI_API_KEY|SARVAM_API_KEY|LLM_BASE_URL|GNANI_BASE_URL|SARVAM_BASE_URL|APP_URL|NEON_BRANCH)=' .env.local > "$env_file"
{
  echo "APP_URL=$APP_URL"
  echo "LLM_BASE_URL=$LLM_CONNECTOR"
  echo "GNANI_BASE_URL=$GNANI_CONNECTOR"
  echo "SARVAM_BASE_URL=$SARVAM_CONNECTOR"
} >> "$env_file"

echo "Uploading source to $SPRITE:$APP_DIR"
sprite exec -s "$SPRITE" -- mkdir -p "$APP_DIR"
tar czf - --exclude=node_modules --exclude=.next --exclude='.env*' --exclude=.git \
  --exclude=.sprite --exclude=.clerk --exclude=.neon --exclude='*.tsbuildinfo' . \
  | sprite exec -s "$SPRITE" --stdin -- tar xzf - -C "$APP_DIR"
sprite exec -s "$SPRITE" --stdin -- bash -c "cat > $APP_DIR/.env.production.local && chmod 600 $APP_DIR/.env.production.local" < "$env_file"

echo "Installing and building inside the Sprite"
sprite exec -s "$SPRITE" --no-stdin -- bash -c "cd $APP_DIR && npm ci --no-audit --no-fund && npm run build \
  && cp -r public .next/standalone/ && mkdir -p .next/standalone/.next && cp -r .next/static .next/standalone/.next/"

echo "Registering service"
sprite exec -s "$SPRITE" --no-stdin -- bash -c "sprite-env services get chaupal >/dev/null 2>&1 \
  && sprite-env services restart chaupal --duration 8s \
  || sprite-env services create chaupal --cmd bash --args $APP_DIR/scripts/sprite-start.sh --dir $APP_DIR --http-port 8080 --duration 8s"

sprite config update -s "$SPRITE" --url-auth public >/dev/null
echo "Deployed: $APP_URL"
