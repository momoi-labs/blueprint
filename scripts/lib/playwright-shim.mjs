const rt = () => globalThis.__KISO_RUNTIME__;
const realPw = () => rt()?.playwright;

async function loadRealPlaywright() {
  return realPw() || await import('playwright?real');
}

function parsePoolScale(options) {
  if (options == null) return 1;
  if (typeof options !== 'object') return null;
  let scale = 1;
  for (const [key, value] of Object.entries(options)) {
    if (value === undefined) continue;
    if (key !== 'args' || !Array.isArray(value)) return null;
    for (const arg of value) {
      const m = String(arg).match(/^--force-device-scale-factor=([0-9.]+)$/);
      if (!m) return null;
      scale = Number(m[1]);
    }
  }
  return scale;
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
      const runtime = rt();
      if (!runtime) {
        const pw = await loadRealPlaywright();
        return pw[name].launch(options);
      }
      const scale = parsePoolScale(options);
      if (scale !== null && runtime.engine === name && runtime.hasPool?.(scale)) {
        return makeBrowserProxy(scale);
      }
      const pw = await loadRealPlaywright();
      const browser = await pw[name].launch(options);
      return runtime.trackDirectBrowser ? runtime.trackDirectBrowser(browser) : browser;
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
