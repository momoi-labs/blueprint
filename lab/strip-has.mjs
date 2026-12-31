// CI lab only: drops every selector with :has() from built CSS, to time the suite without them.
import { readFileSync, writeFileSync } from 'node:fs';
import postcss from 'postcss';
let dropped = 0;
for (const f of process.argv.slice(2)) {
  const root = postcss.parse(readFileSync(f, 'utf8'));
  root.walkRules(rule => {
    if (!rule.selector.includes(':has(')) return;
    dropped++;
    const keep = rule.selectors.filter(s => !s.includes(':has('));
    if (keep.length) rule.selectors = keep; else rule.remove();
  });
  writeFileSync(f, root.toString());
}
console.log(`dropped :has() from ${dropped} rules in ${process.argv.length - 2} files`);
