#!/bin/sh
# Everything the review page needs, in order of how soon it is useful.
P=.venv/bin/python; export SPP=16 DN=OPTIX
for v in b a d c; do $P sketch.py $v still 100; $P sketch.py $v id 100; done
for v in b a d c; do $P sketch.py $v close 100; done
for v in b a d c; do $P sketch.py $v video 85 0 0 108; done
echo ALLDONE
