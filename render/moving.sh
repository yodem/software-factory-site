#!/bin/sh
# All the motion on the site: a slow loop of the plant (768 frames) and a 20 s loop of every room, at each level.
# The server is shared. Every batch waits for 5 GB of free memory, leaves when it gets tight, and carries on where it stopped.
export DN=OPTIX; n() { ls out/$1 2>/dev/null | grep -c png; }
free_mb() { awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo; }
room_to_work() { k=0; while [ $k -lt 3 ]; do if [ "$(free_mb)" -gt 5000 ]; then k=$((k + 1)); else k=0; fi; sleep 20; done; }  # free for a minute, not for a moment
run() { t=0; while [ $t -lt 4 ]; do room_to_work; nice -n 19 .venv/bin/python sketch.py "$@"; c=$?; [ $c = 0 ] && return 0; { [ $c = 75 ] || [ $c = 137 ]; } && sleep 60 || t=$((t + 1)); done; return 1; }
rooms() { export LEVEL=$1 SPP=96; for r in product intake plan build verify review ship learn groundwork; do [ "$(n r-$r-$1)" -ge 300 ] || ONLY=$r run b roomloop 120; [ "$(n r-$r-$1)" -ge 300 ] && echo "DONE room $r $1" || echo "FAILED room $r $1"; done; unset ONLY; }
home() { export LEVEL=$1; [ -f out/big-$1 ] || { SPP=90 run b still 150 && touch out/big-$1; }; export SPP=12; for a in 0 192 384 576; do run b video 150 0 $a $((a + 192)); done; [ "$(n b-$1)" -ge 768 ] && echo "DONE home $1" || echo "FAILED home $1"; }
stills() { for l in 1 3 2; do export LEVEL=$l; [ -f out/big-$l ] || { SPP=90 run b still 150 && touch out/big-$l && echo "DONE still $l"; }; done; }
stills; home 1; rooms 1; rooms 3; rooms 2; home 3; home 2; echo ALLDONE
