#!/bin/sh
until grep -q TESTED ~/factory-render/videos.log 2>/dev/null; do sleep 5; done
for r in product intake plan build verify review ship learn groundwork; do .venv/bin/python sketch.py b close 100 0 $r; done
echo ALLDONE
