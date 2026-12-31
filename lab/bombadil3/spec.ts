import { always, next } from "@antithesishq/bombadil";
import { extract } from "@antithesishq/bombadil/browser";
import { snapshot } from "./snapshot.ts";
import { clean, state, step } from "./rules.ts";
export { play, settle } from "./actions.ts";
export { noUncaughtExceptions, noUnhandledPromiseRejections, noConsoleErrors } from "@antithesishq/bombadil/browser/defaults/properties";
const S = extract(snapshot);
// Every action is followed by waits until nothing moves, so a rule is judged
// once, on a page at rest, and no later action can hide or fake a failure.
const rest = () => (S.current.last as any)?.t === "Wait" && !S.current.busy;
const settles = (good: () => boolean) => always(() => !rest() || good());
const whenAtRest = (judge: () => boolean, left = 12): any => next(() => (rest() || left === 0 ? judge() : (S.current.last as any)?.t === "Wait" ? whenAtRest(judge, left - 1) : true));
const steps = (name: string) => {
  const rule = step[name];
  return always(() => { const a = S.current; return next(() => { const b = S.current;
    if (clean(name, a) || rule.when && !rule.when(a, b)) return true;
    return rule.now ? rule.ok(a, b, b) : whenAtRest(() => rule.ok(a, b, S.current)); }); });
};
