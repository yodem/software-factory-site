#!/bin/sh
# Wait for the first home screen, then start the queue again with Review drawn anew (the other finished rooms are skipped).
until grep -qE "(DONE|FAILED) home 1" moving.log || ! systemctl --user -q is-active factory-moving; do sleep 10; done
systemctl --user stop factory-moving 2>/dev/null; mkdir -p old
[ -d out/r-review-1 ] && rm -rf old/first-review-1 && mv out/r-review-1 old/first-review-1; [ -f out/close-b-review-1.png ] && mv out/close-b-review-1.png old/first-review-1.png
cp moving.log moving-2.log
systemd-run --user --unit=factory-moving --collect -p WorkingDirectory="$PWD" -p MemoryMax=5500M -p CPUWeight=20 -p IOWeight=20 -p OOMScoreAdjust=900 -p OOMPolicy=continue sh -c "sh moving.sh > moving.log 2>&1"
