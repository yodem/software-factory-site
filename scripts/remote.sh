#!/bin/sh
# Runs a command on a copy of this checkout on another machine, so a busy laptop does not slow the checks.
# RENDER_HOST=user@host scripts/remote.sh "npx vitest run"      The copy is named after the folder, so two checkouts never mix.
set -e
H="${RENDER_HOST:?set RENDER_HOST to user@host}"; HERE="$(cd "$(dirname "$0")/.." && pwd)"; NAME="$(basename "$HERE")-$(printf %s "$HERE" | cksum | cut -d' ' -f1)"
ssh "$H" "mkdir -p factory-checks/$NAME"
rsync -az --delete --exclude node_modules --exclude .next --exclude out --exclude .git --exclude render --exclude .claude --exclude .vercel --exclude test-results "$HERE/" "${H}:factory-checks/$NAME/"
ssh "$H" "export PATH=\$HOME/.nvm/versions/node/v24.15.0/bin:\$PATH; cd factory-checks/$NAME && { [ -d node_modules/next ] || CI=1 pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 || true; }; nice -n 10 sh -c '$*'"
