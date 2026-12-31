#!/bin/bash
# Seventy tests of the seven single-test ports: 7 files of 10 tests, then 70 files of one, against the originals run 10 times each.
cd "$(dirname "$0")"
mkdir -p scale-tests scale-files
for f in chip-input combobox dashboard-expand media-preview metric-labels pane-grid scope-switcher; do
  sed "s/^test('/for (let i = 0; i < 10; i++) test(i + ' ' + '/" browser/$f.test.js > scale-tests/$f.test.js
  for i in 0 1 2 3 4 5 6 7 8 9; do cp browser/$f.test.js scale-files/$f-$i.test.js; done
done
for round in 1 2; do
  for w in 4 8; do
    node bench.mjs --name=scale-old-w$w --mode=scale --times=10 --n=3 --workers=$w
    for t in dist bundle; do
      export KISO_TARGET=$t
      LAB_SCALE=scale-tests node bench.mjs --name=scale-new-$t-7x10-w$w --mode=new --n=3 --workers=$w "--args=--project scale"
      LAB_SCALE=scale-files node bench.mjs --name=scale-new-$t-70x1-w$w --mode=new --n=3 --workers=$w "--args=--project scale"
    done
    LAB_SCALE=scale-files LAB_NO_ISOLATE=1 node bench.mjs --name=scale-new-bundle-70x1-shared-w$w --mode=new --n=3 --workers=$w "--args=--project scale"
  done
done
