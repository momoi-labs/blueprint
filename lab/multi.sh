#!/bin/bash
# lab/multi.sh PROCESSES CONCURRENCY : the whole reduced suite on one machine, as parallel processes.
s=$(date +%s.%N); c0=$(head -1 /proc/stat)
for i in $(seq 1 $1); do node lab/lean.mjs --list=lab/lean.json --shard=$i/$1 --concurrency=$2 --browsers=${3:-1} > out-$i.txt 2>&1 & done; wait
e=$(date +%s.%N)
c1=$(head -1 /proc/stat); busy=$(echo "$c0 $c1" | awk '{n=NF/2; for(i=2;i<=n;i++){t+=$(i+n)-$i} idle=$(5+n)-$5+$(6+n)-$6; printf "%.0f%%", 100*(1-idle/t)}')
echo "MULTI busy=$busy v=$LAB_V n=$1 c=$2 b=${3:-1} wall=$(echo "$e - $s" | bc) ok=$(cat out-*.txt | grep -c '^T|1') failed=$(cat out-*.txt | grep -c '^T|0')"
grep -h PHASES out-*.txt; grep -hE '^T\|0|LABFAIL' out-*.txt | head -10; rm -f out-*.txt
