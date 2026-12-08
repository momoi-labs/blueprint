// Thin playwright shim used only when running inside the shared test runtime.
// Routes browser launches to the run's fresh Chromium pool while keeping each
// test's contexts and pages completely isolated.
const rt = () => globalThis.__KISO_RUNTIME__;
const realPw = () => rt()?.playwright;

function parseScale(options) {
  const args = options?.args;
  if (!Array.isArray(args)) return 1;
  for (const arg of args) {
    const m = String(arg).match(/^--force-device-scale-factor=([0-9.]+)$/);
    if (m) return Number(m[1]);
  }
  return 1;
}

function guardPageTimeouts(page) {
  const orig = page.setDefaultTimeout.bind(page);
  page.setDefaultTimeout = timeout => orig(timeout >= 1000 && timeout < 15000 ? 15000 : timeout);
  return page;
}

function makeBrowserProxy(scale) {
  const first = () => rt().getBrowser(scale);
  const contexts = new Set();
  return {
    async newPage(options) {
      const page = guardPageTimeouts(await rt().getBrowser(scale).newPage(options));
      const ctx = page.context();
      contexts.add(ctx);
      ctx.once('close', () => contexts.delete(ctx));
      return page;
    },
    async newContext(options) {
      const ctx = await rt().getBrowser(scale).newContext(options);
      contexts.add(ctx);
      ctx.once('close', () => contexts.delete(ctx));
      const origNewPage = ctx.newPage.bind(ctx);
      ctx.newPage = async (...args) => guardPageTimeouts(await origNewPage(...args));
      return ctx;
    },
    version() {
      return first().version();
    },
    contexts() {
      return first().contexts();
    },
    isConnected() {
      return first().isConnected();
    },
    async close() {
      const pending = [...contexts];
      contexts.clear();
      await Promise.all(pending.map(ctx => ctx.close().catch(() => {})));
    },
  };
}

function makeBrowserTypeProxy(name) {
  return {
    name: () => name,
    async launch(options) {
      if (!rt()) return realPw()[name].launch(options);
      return makeBrowserProxy(parseScale(options));
    },
    executablePath() {
      return realPw()?.[name]?.executablePath?.();
    },
  };
}

export const chromium = makeBrowserTypeProxy('chromium');
export const firefox = makeBrowserTypeProxy('firefox');
export const webkit = makeBrowserTypeProxy('webkit');
export const devices = new Proxy({}, {
  get(_, prop) {
    return realPw()?.devices?.[prop];
  },
  ownKeys() {
    return Object.keys(realPw()?.devices || {});
  },
  getOwnPropertyDescriptor(_, prop) {
    const dev = realPw()?.devices;
    if (!dev || !(prop in dev)) return undefined;
    return { enumerable: true, configurable: true, value: dev[prop] };
  },
});

export default { chromium, firefox, webkit, devices };
