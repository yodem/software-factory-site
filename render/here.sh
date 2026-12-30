#!/bin/sh
# This Mac's part, one picture job at a time: stills of every room at levels 2 and 3, then the Beginner room loops. Skips what exists.
cd "$(dirname "$0")"; n() { ls "out/$1/" 2>/dev/null | grep -c png; }; busy() { while pgrep -f "sketch.py b (roomloop|video|crew)" >/dev/null; do sleep 4; done; }
run() { busy; SPP=96 LEVEL=$2 ONLY=$1 nice -n 10 .venv/bin/python sketch.py b roomloop 120 $3 >"out/mac-$1-$2.log" 2>&1 || echo "FAILED $1 $2"; }
ALL="product intake plan build verify review ship learn groundwork"
busy; echo "product 1: $(n r-product-1) $(date +%T)"
for x in product:3 plan:2; do r=${x%:*}; l=${x#*:}; [ -f out/close-b-$r-$l.png ] || run $r $l 1; busy; LEVEL=$l ONLY=$r .venv/bin/python sketch.py b crew 60 >out/who-again.log 2>&1 && echo "who $r $l $(date +%T)" || echo "FAILED who $r $l"; done; echo AGAINDONE
for l in 3 2; do for r in $ALL; do [ -f out/close-b-$r-$l.png ] || run $r $l 1; [ -f out/close-b-$r-$l.png ] && echo "still $r $l $(date +%T)"; done; done; echo STILLSDONE
for r in $ALL; do [ "$(n r-$r-1)" -ge 300 ] || run $r 1; echo "room $r: $(n r-$r-1) $(date +%T)"; done; echo ALLDONE
