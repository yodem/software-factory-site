#!/bin/sh
# Everything the site shows. Small batches: the server's memory guard may end a process, and then only that batch runs again.
export DN=OPTIX; P=.venv/bin/python
ok() { $P -c "import sys,struct;sys.exit(not all(struct.unpack('>II',open(f,'rb').read(24)[16:])==(2500,1330) for f in sys.argv[1:]))" "$@" 2>/dev/null; }
for l in 3 1 2; do for g in "product intake plan" "build verify review" "ship learn groundwork"; do
  f=""; for r in $g; do f="$f out/close-b-$r-$l.png"; done
  for t in 1 2 3; do ok $f && break; SPP=48 LEVEL=$l ONLY="$g" $P sketch.py b close 100 0 all; done; ok $f || echo "FAILED rooms $l $g"
done; done; echo ROOMSDONE
for l in 1 3 2; do for t in 1 2 3 4; do [ "$(ls out/v-b$l 2>/dev/null | wc -l)" -ge 108 ] && break; SPP=16 LEVEL=$l $P sketch.py b video 85 0 0 108; done; [ "$(ls out/v-b$l | wc -l)" -ge 108 ] || echo "FAILED loop $l"; done; echo ALLDONE
