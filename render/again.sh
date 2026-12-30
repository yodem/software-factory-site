#!/bin/sh
# The skyline and the view from above changed: new stills and outlines, once the main run is done.
while systemctl --user -q is-active factory-render; do sleep 15; done
P=.venv/bin/python
for v in a c; do $P sketch.py $v still 100; $P sketch.py $v id 100; done; $P sketch.py a close 100; $P sketch.py c close 100
echo ALLDONE
