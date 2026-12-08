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

  if (kind === 'fixtures' || kind === 'all') {
    fixturesServer = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      if (!serveFromMap(files, urlPath, res, true)) {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    await new Promise(resolve => fixturesServer.listen(0, '127.0.0.1', resolve));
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
    await new Promise(resolve => galleryServer.listen(0, '127.0.0.1', resolve));
    galleryPort = galleryServer.address().port;
    galleryUrl = `http://127.0.0.1:${galleryPort}/`;
  }

  return {
    fixturesUrl,
    galleryUrl,
    fixturesPort,
    galleryPort,
    close: async () => {
      const closers = [];
      if (fixturesServer) {
        fixturesServer.closeAllConnections?.();
        closers.push(new Promise(r => fixturesServer.close(r)));
      }
      if (galleryServer) {
        galleryServer.closeAllConnections?.();
        closers.push(new Promise(r => galleryServer.close(r)));
      }
      await Promise.all(closers);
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

  let server = null;
  const launched = [];
  const trackLaunch = promise => promise.then(browser => {
    launched.push(browser);
    return browser;
  });

  let pool1, pool2, pool16;
  try {
    [server, pool1, pool2, pool16] = await Promise.all([
      startStaticServer(kind),
      Promise.all(Array.from({ length: browsers }, () => trackLaunch(browserType.launch(baseArgs.length ? { args: baseArgs } : undefined)))),
      Promise.all(Array.from({ length: effectiveScale2 }, () => trackLaunch(browserType.launch({ args: [...scaleArgs, '--force-device-scale-factor=2'] })))),
      Promise.all(Array.from({ length: effectiveScale16 }, () => trackLaunch(browserType.launch({ args: [...scaleArgs, '--force-device-scale-factor=1.6'] })))),
    ]);
  } catch (err) {
    await Promise.all([
      ...launched.map(b => b.close().catch(() => {})),
      server?.close?.().catch(() => {}),
    ]);
    throw err;
  }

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
    await Promise.all([...all.map(b => b.close().catch(() => {})), server.close()]);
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
    await viteServer.listen();
    const browser = await browserType.launch({ args: launchArgs });
    const fixturesUrl = `http://127.0.0.1:${viteServer.httpServer.address().port}`;
    return {
      shared: false,
      engine: engineName,
      browser,
      getBrowser: () => browser,
      poolFor: () => [browser],
      fixturesUrl,
      galleryUrl: null,
      close: async () => { await browser.close(); await viteServer.close(); },
    };
  }

  const [server, browser] = await Promise.all([
    startStaticServer(kind),
    browserType.launch({ args: launchArgs }),
  ]);
  return {
    shared: false,
    engine: engineName,
    browser,
    getBrowser: () => browser,
    poolFor: () => [browser],
    fixturesUrl: server.fixturesUrl,
    galleryUrl: server.galleryUrl,
    close: async () => { await browser.close(); await server.close(); },
  };
}
