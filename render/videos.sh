#!/bin/sh
# The four moving scenes: one test frame of each first, so a mistake shows at once.
export SPP=16 DN=OPTIX; P=.venv/bin/python
while systemctl --user -q is-active factory-again; do sleep 5; done
for v in b a d c; do $P sketch.py $v video 85 0 0 1; [ -f out/v-$v/0000.png ] || echo "FAILED $v"; done; echo TESTED
while systemctl --user -q is-active factory-rooms; do sleep 10; done
for v in b a d c; do $P sketch.py $v video 85 0 0 108; done
echo ALLDONE
