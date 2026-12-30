#!/bin/sh
# All the motion on the site: a 48 s loop of the plant and a 20 s loop of every room, at each level.
# The server is shared. Every batch waits for 5 GB of free memory, leaves when it gets tight, and carries on where it stopped.
export DN=OPTIX; n() { ls out/$1 2>/dev/null | grep -c png; }
room_to_work() { until [ "$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)" -gt 5000 ]; do sleep 30; done; }
run() { t=0; while [ $t -lt 4 ]; do room_to_work; nice -n 19 .venv/bin/python sketch.py "$@"; c=$?; [ $c = 0 ] && return 0; [ $c = 75 ] && sleep 60 || t=$((t + 1)); done; return 1; }
rooms() { export LEVEL=$1 SPP=48; for r in product intake plan build verify review ship learn groundwork; do [ "$(n r-$r-$1)" -ge 300 ] || ONLY=$r run b roomloop 60; [ "$(n r-$r-$1)" -ge 300 ] && echo "DONE room $r $1" || echo "FAILED room $r $1"; done; }
home() { export LEVEL=$1 SPP=16; for a in 0 186 372 558; do run b video 85 0 $a $((a + 186)); done; [ "$(n h-$1)" -ge 744 ] && echo "DONE home $1" || echo "FAILED home $1"; }
rooms 1; home 3; home 1; rooms 3; rooms 2; home 2; echo ALLDONE
