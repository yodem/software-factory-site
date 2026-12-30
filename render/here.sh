#!/bin/sh
# This Mac's part: the Plan room, the home film from its end backwards (the server works from its start), then the other rooms. Skips what exists.
cd "$(dirname "$0")"; export LEVEL=1; n() { ls "out/$1" 2>/dev/null | grep -c png; }; busy() { while pgrep -f "sketch.py b (roomloop|video)" >/dev/null; do sleep 4; done; }
room() { busy; [ "$(n r-$1-1)" -ge 300 ] || SPP=96 ONLY=$1 nice -n 10 .venv/bin/python sketch.py b roomloop 120 >"out/mac-$1.log" 2>&1; echo "room $1 $(n r-$1-1) $(date +%T)"; }
room plan
for a in 720 672 624 576 528 480 432 384 336 288 240 192 144 96 48 0; do
  rsync -az "$RENDER_HOST:factory-render/out/b-1/" out/b-1/ 2>/dev/null; SPP=12 nice -n 10 .venv/bin/python sketch.py b video 150 0 $a $((a + 48)) >"out/mac-home.log" 2>&1; echo "home from $a: $(n b-1) frames $(date +%T)"; [ "$(n b-1)" -ge 768 ] && break; done; echo HOMEDONE
for r in product intake build verify review ship learn groundwork; do room $r; done; echo ALLDONE
