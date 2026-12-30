#!/bin/sh
# Films of the rooms of one level on this Mac, one after the other, next to the server's queue. rooms-here.sh <level>
cd "$(dirname "$0")"; export LEVEL=$1 SPP=96; n() { ls "out/r-$1-$LEVEL" 2>/dev/null | grep -c png; }
for r in plan product intake build verify review ship learn groundwork; do while pgrep -f "sketch.py b roomloop" >/dev/null; do sleep 5; done
  [ "$(n $r)" -ge 300 ] || ONLY=$r nice -n 10 .venv/bin/python sketch.py b roomloop 120 >"out/mac-$r.log" 2>&1; [ "$(n $r)" -ge 300 ] && echo "DONE room $r $LEVEL $(date +%T)" || echo "FAILED room $r $LEVEL"; done; echo ROOMSDONE
