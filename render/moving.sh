#!/bin/sh
# All the motion on the site: a 96 s loop of the plant and a 20 s loop of every room, at each level.
# The server is shared. Every batch waits for 5 GB of free memory, leaves when it gets tight, and carries on where it stopped.
export DN=OPTIX; n() { ls out/$1 2>/dev/null | grep -c png; }
room_to_work() { until [ "$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)" -gt 5000 ]; do sleep 30; done; }
run() { t=0; while [ $t -lt 4 ]; do room_to_work; nice -n 19 .venv/bin/python sketch.py "$@"; c=$?; [ $c = 0 ] && return 0; [ $c = 75 ] && sleep 60 || t=$((t + 1)); done; return 1; }
rooms() { export LEVEL=$1 SPP=48; for r in product intake plan build verify review ship learn groundwork; do [ "$(n r-$r-$1)" -ge 300 ] || ONLY=$r run b roomloop 60; [ "$(n r-$r-$1)" -ge 300 ] && echo "DONE room $r $1" || echo "FAILED room $r $1"; done; }
sky() { export LEVEL=1 SPP=16; run b sky 85 0 0 393; echo "DONE sky $(n sky)"; }
home() { export LEVEL=$1 SPP=90; run b still 100; export SPP=16; for a in 0 294 588 882; do run b video 85 0 $a $((a + 294)); done; [ "$(n b-$1)" -ge 1176 ] && echo "DONE home $1" || echo "FAILED home $1"; }
sky; home 1; rooms 1; home 3; rooms 3; home 2; rooms 2; echo ALLDONE
