#!/bin/bash
# Repeats of the ported set, old and new: flake.sh <n> <workers> <busy loops or 0>
cd "$(dirname "$0")/../.."
B="node lab/vitest/bench.mjs --n=$1 --workers=$2"; [ "$3" != 0 ] && B="$B --burn=$3"
$B --name=old-fixtures-w$2-b$3 --mode=old --list=lab/vitest/old.json --shard=1/2
$B --name=old-logic-w$2-b$3 --mode=old --list=lab/vitest/old.json --shard=2/2
$B --name=new-w$2-b$3 --mode=new "--args="
