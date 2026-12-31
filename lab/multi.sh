#!/bin/bash
# lab/multi.sh PROCESSES CONCURRENCY : the whole reduced suite on one machine, as parallel processes.
s=$(date +%s.%N)
for i in $(seq 1 $1); do node lab/lean.mjs --list=lab/lean.json --shard=$i/$1 --concurrency=$2 --browsers=${3:-1} > out-$i.txt 2>&1 & done; wait
e=$(date +%s.%N)
echo "MULTI n=$1 c=$2 b=${3:-1} wall=$(echo "$e - $s" | bc) ok=$(cat out-*.txt | grep -c '^T|1') failed=$(cat out-*.txt | grep -c '^T|0')"
grep -h PHASES out-*.txt; grep -hE '^T\|0|LABFAIL' out-*.txt | head -10; rm -f out-*.txt
