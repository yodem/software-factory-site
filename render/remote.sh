#!/bin/sh
# remote.sh <script args>: send code, run on the dev server's GPU with a memory cap, bring the pictures back.
set -e; cd "$(dirname "$0")"; H=${RENDER_HOST:?set RENDER_HOST to user@host}
rsync -az --exclude .venv --exclude out --exclude '*.tga' ./ $H:factory-render/
ssh $H "cd factory-render && mkdir -p out && systemd-run --user --scope -q -p MemoryMax=7G -p CPUWeight=30 nice -n 10 sh -c '$*' 2>&1 | grep -E 'RENDER|Error|rror:|line |Killed|memory' | tail -8"
rsync -az --exclude 'v-*' $H:factory-render/out/ out/
