#!/bin/bash
# run.sh SECONDS PER_RUN PARALLEL page... ; run from a folder with bombadil installed and the spec copied in.
T=$1; R=$2; P=$3; shift 3
mkdir -p /tmp/kiso; echo hi > /tmp/kiso/a.txt; echo x > /tmp/kiso/b.png; echo z > /tmp/kiso/c.zip
for page in "$@"; do
  name=${page%%\?*}; q=${page#"$name"}; d=out/$(echo "$page" | tr -c 'a-z0-9\n' _); mkdir -p $d
  s=$(date +%s.%N)
  npx bombadil browser fuzz "http://127.0.0.1:4173/scripts/fixtures/$name.html$q" spec.ts --headless --no-sandbox --no-screenshots --chrome-variant headless-shell --instrument-javascript inline --width 1280 --height 900 --parallelism $P --swarm --time-limit-fuzz ${T}s --time-limit-run ${R}s --output-path $d/r.bin $EXTRA > $d/log.txt 2>&1
  code=$?
  echo "RUN $page exit=$code wall=$(echo "$(date +%s.%N) - $s" | bc)"
  grep -oE '^[A-Za-z]+ was violated|[A-Za-z]+ was violated' $d/log.txt | sort | uniq -c | sed "s|^|VIOL $page |"
  if [ -n "$HEAD" ]; then head -c 3500 $d/log.txt; ls -la $d | head; fi
  node reach.mjs "$page" $d/r*.bin
  tail -c 600 $d/log.txt | sed 's/^/TAIL /' | tail -4
done
