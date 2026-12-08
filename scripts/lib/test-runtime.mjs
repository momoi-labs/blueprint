import http from 'node:http';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
export const fixturesDistDir = resolve(repoRoot, 'scripts/fixtures/dist');
export const galleryDistDir = resolve(repoRoot, 'apps/kiso-gallery/dist');

const VALID_ENGINES = new Set(['chromium', 'firefox', 'webkit']);

export function resolveBrowserEngine(preferred) {
  const raw = preferred || process.env.PLAYWRIGHT_BROWSER || process.env.BROWSER || 'chromium';
  return VALID_ENGINES.has(raw) ? raw : 'chromium';
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
};

function loadDirIntoMap(dir, map, prefix = '') {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    const key = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) loadDirIntoMap(full, map, key);
    else map.set(key, { body: readFileSync(full), type: MIME[extname(entry.name)] || 'application/octet-stream' });
  }
}

async function closeAllResources(resources) {
  const results = await Promise.allSettled(
    resources
      .filter(Boolean)
      .map(resource => Promise.resolve().then(() => resource.close?.())),
  );
  return results.find(r => r.status === 'rejected')?.reason ?? null;
}

function listenServer(server) {
  return new Promise((resolveListen, rejectListen) => {
    const onError = err => {
      server.off('listening', onListening);
      rejectListen(err);
    };
    const onListening = () => {
      server.off('error', onError);
      resolveListen();
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(0, '127.0.0.1');
  });
}

function closeHttpServer(server) {
  if (!server) return Promise.resolve();
  server.closeAllConnections?.();
  return new Promise((resolveClose, rejectClose) => {
    server.close(err => (err ? rejectClose(err) : resolveClose()));
  });
}

export async function startStaticServer(kind = 'all') {
  const files = new Map();
  const galleryFiles = new Map();

  if (kind === 'fixtures' || kind === 'all') {
    loadDirIntoMap(fixturesDistDir, files, '');
  }
  if (kind === 'gallery' || kind === 'all') {
    loadDirIntoMap(galleryDistDir, galleryFiles, '');
  }

  const serveFromMap = (map, urlPath, res, fallbackToRepo = false) => {
    const hit = map.get(urlPath) || (urlPath === '/' ? map.get('/index.html') : null);
    if (hit) {
      res.writeHead(200, { 'Content-Type': hit.type, 'Cache-Control': 'public, max-age=3600' });
      res.end(hit.body);
      return true;
    }
    if (fallbackToRepo) {
      const candidate = resolve(repoRoot, urlPath.replace(/^\/+/, ''));
      if (candidate.startsWith(repoRoot) && existsSync(candidate) && statSync(candidate).isFile()) {
        let body = readFileSync(candidate);
        const type = MIME[extname(candidate)] || 'application/octet-stream';
        if (urlPath === '/packages/kiso-react/dist/styles.css') {
          body = Buffer.from(
            body.toString('utf8')
              .replace('@import "@momoi-labs/kiso/tokens.css";', '@import "/tokens/build/tokens.css";')
              .replace('@import "@momoi-labs/kiso/ui.css";', '@import "/kiso/ui.css";'),
          );
        }
        map.set(urlPath, { body, type });
        res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=3600' });
        res.end(body);
        return true;
      }
    }
    return false;
  };

  let fixturesServer = null;
  let galleryServer = null;
  let fixturesUrl = null;
  let galleryUrl = null;
  let fixturesPort = null;
  let galleryPort = null;

  try {
    if (kind === 'fixtures' || kind === 'all') {
      fixturesServer = http.createServer((req, res) => {
        const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
        if (!serveFromMap(files, urlPath, res, true)) {
          res.writeHead(404);
          res.end('Not found');
        }
      });
      await listenServer(fixturesServer);
      fixturesPort = fixturesServer.address().port;
      fixturesUrl = `http://127.0.0.1:${fixturesPort}`;
    }

    if (kind === 'gallery' || kind === 'all') {
      galleryServer = http.createServer((req, res) => {
        const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
        if (!serveFromMap(galleryFiles, urlPath, res, false)) {
          res.writeHead(404);
          res.end('Not found');
        }
      });
      await listenServer(galleryServer);
      galleryPort = galleryServer.address().port;
      galleryUrl = `http://127.0.0.1:${galleryPort}/`;
    }
  } catch (err) {
    await Promise.allSettled([
      fixturesServer?.listening ? closeHttpServer(fixturesServer) : Promise.resolve(),
      galleryServer?.listening ? closeHttpServer(galleryServer) : Promise.resolve(),
    ]);
    throw err;
  }

  return {
    fixturesUrl,
    galleryUrl,
    fixturesPort,
    galleryPort,
    close: async () => {
      const results = await Promise.allSettled([
        fixturesServer ? closeHttpServer(fixturesServer) : Promise.resolve(),
        galleryServer ? closeHttpServer(galleryServer) : Promise.resolve(),
      ]);
      const rejected = results.find(r => r.status === 'rejected');
      if (rejected) throw rejected.reason;
    },
  };
}

export async function createSharedRuntime({
  kind = 'all',
  browsers = 8,
  scale2Browsers = 2,
  scale16Browsers = 1,
  vulkan = false,
  engine,
  startServer = startStaticServer,
} = {}) {
  const pw = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
  const engineName = resolveBrowserEngine(engine);
  const browserType = pw[engineName];

  const baseArgs = engineName === 'chromium'
    ? [
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      ...(vulkan ? ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan'] : []),
    ]
    : [];

  const scaleArgs = engineName === 'chromium'
    ? [
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
    ]
    : [];

  const effectiveScale2 = engineName === 'chromium' ? scale2Browsers : 0;
  const effectiveScale16 = engineName === 'chromium' ? scale16Browsers : 0;

  const launchOne = options => Promise.resolve().then(() => browserType.launch(options));
  const serverPromise = Promise.resolve().then(() => startServer(kind));
  const pool1Promises = Array.from({ length: browsers }, () => launchOne(baseArgs.length ? { args: baseArgs } : undefined));
  const pool2Promises = Array.from({ length: effectiveScale2 }, () => launchOne({ args: [...scaleArgs, '--force-device-scale-factor=2'] }));
  const pool16Promises = Array.from({ length: effectiveScale16 }, () => launchOne({ args: [...scaleArgs, '--force-device-scale-factor=1.6'] }));

  const [serverResult, pool1Results, pool2Results, pool16Results] = await Promise.all([
    Promise.allSettled([serverPromise]).then(results => results[0]),
    Promise.allSettled(pool1Promises),
    Promise.allSettled(pool2Promises),
    Promise.allSettled(pool16Promises),
  ]);

  const allResults = [serverResult, ...pool1Results, ...pool2Results, ...pool16Results];
  const firstFailure = allResults.find(r => r.status === 'rejected');
  if (firstFailure) {
    const resources = allResults
      .filter(r => r.status === 'fulfilled')
      .map(r => r.value);
    await closeAllResources(resources);
    throw firstFailure.reason;
  }

  const server = serverResult.value;
  const pool1 = pool1Results.map(r => r.value);
  const pool2 = pool2Results.map(r => r.value);
  const pool16 = pool16Results.map(r => r.value);

  const pools = new Map([
    [1, { list: pool1, next: 0 }],
    [2, { list: pool2, next: 0 }],
    [1.6, { list: pool16, next: 0 }],
  ]);
  const directBrowsers = new Set();

  const hasPool = (scale = 1) => (pools.get(scale)?.list.length ?? 0) > 0;
  const trackDirectBrowser = browser => {
    directBrowsers.add(browser);
    browser.once?.('disconnected', () => directBrowsers.delete(browser));
    return browser;
  };

  const getBrowser = (scale = 1) => {
    const entry = pools.get(scale)?.list.length ? pools.get(scale) : pools.get(1);
    const list = entry.list;
    const start = entry.next % list.length;
    entry.next++;
    let best = list[start];
    let bestLoad = best.contexts().length;
    if (bestLoad === 0) return best;
    for (let i = 1; i < list.length; i++) {
      const candidate = list[(start + i) % list.length];
      const load = candidate.contexts().length;
      if (load < bestLoad) {
        best = candidate;
        bestLoad = load;
        if (bestLoad === 0) break;
      }
    }
    return best;
  };

  const close = async () => {
    const all = [...pool1, ...pool2, ...pool16, ...directBrowsers];
    directBrowsers.clear();
    const firstErr = await closeAllResources([...all, server]);
    if (firstErr) throw firstErr;
  };

  return {
    engine: engineName,
    playwright: pw,
    fixturesUrl: server.fixturesUrl,
    galleryUrl: server.galleryUrl,
    fixturesPort: server.fixturesPort,
    galleryPort: server.galleryPort,
    hasPool,
    trackDirectBrowser,
    getBrowser,
    poolFor: (scale = 1) => (pools.get(scale)?.list ?? pool1),
    close,
  };
}

export async function acquireBrowserRuntime({ kind = 'fixtures', scale = 1, engine } = {}) {
  const shared = globalThis.__KISO_RUNTIME__;
  const engineName = resolveBrowserEngine(engine);
  if (shared && shared.engine === engineName && shared.hasPool?.(scale)) {
    return {
      shared: true,
      engine: shared.engine,
      browser: shared.getBrowser(scale),
      getBrowser: (s = scale) => shared.getBrowser(s),
      poolFor: (s = scale) => shared.poolFor(s),
      fixturesUrl: shared.fixturesUrl,
      galleryUrl: shared.galleryUrl,
      close: async () => {},
    };
  }

  const pw = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
  const browserType = pw[engineName];
  const launchArgs = engineName === 'chromium' && scale !== 1 ? [`--force-device-scale-factor=${scale}`] : [];

  if (kind === 'fixtures' && !existsSync(fixturesDistDir)) {
    const { createServer } = await import('vite');
    const viteServer = await createServer({ root: repoRoot, configFile: false, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
    let browser = null;
    try {
      await viteServer.listen();
      browser = await browserType.launch({ args: launchArgs });
    } catch (err) {
      await closeAllResources([browser, viteServer]);
      throw err;
    }
    const fixturesUrl = `http://127.0.0.1:${viteServer.httpServer.address().port}`;
    return {
      shared: false,
      engine: engineName,
      browser,
      getBrowser: () => browser,
      poolFor: () => [browser],
      fixturesUrl,
      galleryUrl: null,
      close: async () => {
        const firstErr = await closeAllResources([browser, viteServer]);
        if (firstErr) throw firstErr;
      },
    };
  }

  const [serverResult, browserResult] = await Promise.allSettled([
    Promise.resolve().then(() => startStaticServer(kind)),
    Promise.resolve().then(() => browserType.launch({ args: launchArgs })),
  ]);
  const firstFailure = [serverResult, browserResult].find(r => r.status === 'rejected');
  if (firstFailure) {
    const resources = [serverResult, browserResult]
      .filter(r => r.status === 'fulfilled')
      .map(r => r.value);
    await closeAllResources(resources);
    throw firstFailure.reason;
  }
  const server = serverResult.value;
  const browser = browserResult.value;
  return {
    shared: false,
    engine: engineName,
    browser,
    getBrowser: () => browser,
    poolFor: () => [browser],
    fixturesUrl: server.fixturesUrl,
    galleryUrl: server.galleryUrl,
    close: async () => {
      const firstErr = await closeAllResources([browser, server]);
      if (firstErr) throw firstErr;
    },
  };
}
