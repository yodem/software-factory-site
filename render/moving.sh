#!/bin/sh
# All the motion on the site: a 48 s loop of the plant and a 20 s loop of every room, at each level.
# Small batches that carry on where they stopped: the server's memory guard may end a process.
export DN=OPTIX; P="nice .venv/bin/python"; n() { ls out/$1 2>/dev/null | grep -c png; }
rooms() { for r in product intake plan build verify review ship learn groundwork; do
  for t in 1 2 3 4; do [ "$(n r-$r-$1)" -ge 300 ] && break; SPP=48 LEVEL=$1 ONLY=$r $P sketch.py b roomloop 60; done; [ "$(n r-$r-$1)" -ge 300 ] && echo "DONE room $r $1" || echo "FAILED room $r $1"; done; }
home() { for a in 0 186 372 558; do for t in 1 2 3 4; do SPP=16 LEVEL=$1 $P sketch.py b video 85 0 $a $((a + 186)) && break; done; done; [ "$(n h-$1)" -ge 744 ] && echo "DONE home $1" || echo "FAILED home $1"; }
for l in 1 2 3; do for t in 1 2 3; do SPP=90 LEVEL=$l $P sketch.py b still 100 && break; done; done
rooms 1; home 3; home 1; rooms 3; rooms 2; home 2; echo ALLDONE
