#!/bin/sh
# After here.sh: the people move in every Advanced and Intermediate room too. Skips what exists.
cd "$(dirname "$0")"; n() { ls "out/$1/" 2>/dev/null | grep -c png; }
while pgrep -f "^sh render/here.sh" >/dev/null; do sleep 10; done
for l in 3 2; do for r in product intake plan build verify review ship learn groundwork; do
  t=0; while [ "$(n r-$r-$l)" -lt 300 ] && [ $t -lt 3 ]; do t=$((t + 1)); SPP=96 LEVEL=$l ONLY=$r nice -n 10 .venv/bin/python sketch.py b roomloop 120 >"out/mac-$r-$l.log" 2>&1; done; echo "room $r $l: $(n r-$r-$l) $(date +%T)"; done; echo "LEVELDONE $l"; done
