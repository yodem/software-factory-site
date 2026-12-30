#!/bin/sh
# Runs one render script on the dev server, capped, and brings the pictures back.
set -e; cd "$(dirname "$0")"; H=${RENDER_HOST:?set RENDER_HOST to user@host}
rsync -az --exclude .venv --exclude out --exclude assets ./ $H:factory-render/
ssh $H "cd factory-render && mkdir -p out && systemd-run --user --scope -q -p MemoryMax=6G -p CPUWeight=30 nice -n 10 .venv/bin/python $* 2>&1 | grep -E 'RENDER|Error|rror:|Trace|line |Killed' | tail -20"
rsync -az $H:factory-render/out/ out/
