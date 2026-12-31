#!/bin/bash
# The flaky pointer-pin test alone, 100 times per run, original and port, plain and under load; then the ports with production React.
cd "$(dirname "$0")"
mkdir -p scale-tests
for i in 1 2 3 4; do sed "s/^test('/for (let i = 0; i < 25; i++) test(i + ' ' + '/" browser/dashboard-expand.test.js > scale-tests/pin-$i.test.js; done
for load in "" "--burn=4"; do for round in 1 2 3; do
  LAB_ONLY=dashboard node bench.mjs --name=pin-old$load --mode=scale --times=100 --n=1 --workers=4 $load
  LAB_SCALE=scale-tests node bench.mjs --name=pin-new$load --mode=new --n=1 --workers=4 $load "--args=--project scale"
done; done
for env in test production; do
  export NODE_ENV=$env
  node bench.mjs --name=ports-$env-react --mode=new --n=1 --cold "--args=--project browser --project phone"
  node bench.mjs --name=ports-$env-react --mode=new --n=5 "--args=--project browser --project phone"
  LAB_SWEEP=1 node bench.mjs --name=sweep-$env-react --mode=new --n=3 "--args=--project sweep"
done
