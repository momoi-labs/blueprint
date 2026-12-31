import { always, eventually, next } from "@antithesishq/bombadil";
import { extract } from "@antithesishq/bombadil/browser";
import { snapshot } from "./snapshot.ts";
import { clean, state, step } from "./rules.ts";
export { play } from "./actions.ts";
export { noUncaughtExceptions, noUnhandledPromiseRejections, noConsoleErrors } from "@antithesishq/bombadil/browser/defaults/properties";
const S = extract(snapshot);
const settles = (good: () => boolean) => always(eventually(good).within(1, "seconds"));
const steps = (name: string) => {
  const rule = step[name];
  return always(() => { const a = S.current; return next(() => { const b = S.current;
    if (clean(name, a) || rule.when && !rule.when(a, b)) return true;
    return rule.now ? rule.ok(a, b, b) : eventually(() => rule.ok(a, b, S.current)).within(1, "seconds"); }); });
};
