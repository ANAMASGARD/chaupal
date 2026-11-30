#!/usr/bin/env bash
# Started by the Sprite service runtime on every boot/wake.
set -euo pipefail
cd "$(dirname "$0")/.."
set -a
# shellcheck disable=SC1091
source .env.production.local
set +a
export NODE_ENV=production HOSTNAME=0.0.0.0 PORT=8080
exec node .next/standalone/server.js
