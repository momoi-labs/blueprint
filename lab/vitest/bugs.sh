#!/bin/bash
# For each bug number: apply the patch, build, run the original tests and the ports once each.
cd "$(dirname "$0")/../.."
one() { # name
  node scripts/build-kiso-package.mjs; (cd packages/kiso-react && npx tsc -p tsconfig.json; cp src/styles.css dist/styles.css); node scripts/build-fixtures.mjs > /dev/null 2>&1
  node lab/vitest/bench.mjs --name="$1/old" --mode=old --n=2 --list=lab/vitest/old.json --shard=1/2 | grep -E '^(B|F|S)\||\|fail=[1-9]'
  node lab/vitest/bench.mjs --name="$1/new" --mode=new --n=2 "--args=--project browser --project phone" | grep -E '^(B|F|S)\||\|fail=[1-9]'
}
[ -n "$BASE" ] && one base
for n in "$@"; do
  p=$(ls lab/vitest/bugs/$n-*.patch); git apply "$p" || { echo "BAD PATCH $p"; continue; }
  one "$(basename "$p" .patch)"
  git apply -R "$p"
done
