#!/bin/bash
# Old and new versions of the ported set on one machine, alternating.
cd "$(dirname "$0")/../.."
N=${1:-5}
B="node lab/vitest/bench.mjs"
echo BUILD fixtures; time node scripts/build-fixtures.mjs > /dev/null 2>&1
echo BUILD gallery; (cd apps/kiso-gallery && time npx vite build --logLevel error)
echo BUILD package; (cd packages/kiso-react && time npx tsc -p tsconfig.json)
$B --name=old-fixtures --mode=old --n=$N --list=lab/vitest/old.json --shard=1/2
$B --name=old-logic --mode=old --n=$N --list=lab/vitest/old.json --shard=2/2
$B --name=new-unit --mode=new --n=$N "--args=--project unit"
for t in dist bundle src; do
  export KISO_TARGET=$t
  $B --name=new-$t-cold --mode=new --n=$N --cold "--args=--project browser --project phone"
  $B --name=new-$t-warm --mode=new --n=$N "--args=--project browser --project phone"
done
export KISO_TARGET=dist
$B --name=new-all-warm --mode=new --n=$N "--args="
$B --name=old-fixtures-2 --mode=old --n=$N --list=lab/vitest/old.json --shard=1/2
