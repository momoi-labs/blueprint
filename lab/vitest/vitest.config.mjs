// Throwaway lab: Kiso component tests in Vitest, on the model of pingdotgg/t3code.
// KISO_TARGET: dist (built package, default), src (package sources), bundle (package prebundled by Vite).
import { fileURLToPath } from 'node:url';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import { Clock, requests } from './clock.mjs';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const target = process.env.KISO_TARGET ?? 'dist';
const pkg = `${repo}packages/kiso-react/`;
const alias = target === 'bundle' ? [] : [
  { find: '@momoi-labs/kiso-react/styles.css', replacement: `${pkg}${target}/styles.css` },
  { find: /^@momoi-labs\/kiso-react$/, replacement: `${pkg}${target}/index.${target === 'src' ? 'ts' : 'js'}` },
];
const { componentContracts } = await import(`${repo}kiso/blocks/react-prototype/component-contracts.ts`);
const browser = contextOptions => ({
  enabled: true, headless: true, screenshotFailures: false, provider: playwright({ contextOptions, actionTimeout: 5000 }),
  instances: [{ browser: 'chromium' }], viewport: { width: 1280, height: 900 },
  commands: {
    // Raw pointer steps, for drags and exact points. The test frame fills the page, so coordinates are the frame's.
    mouse: async ({ page }, steps) => { for (const [action, ...args] of steps) await page.mouse[action](...args); },
    tap: async ({ iframe }, selector) => { await iframe.locator(selector).tap(); },
    emulateMedia: async ({ page }, media) => { await page.emulateMedia(media); },
    // Another tab of the same context: writes storage, so the test frame gets the event.
    secondPage: async ({ context }, url, value) => { const other = await context.newPage(); try { await other.goto(url); await other.evaluate(v => localStorage.setItem('from', v), value); } finally { await other.close(); } },
  },
});
const shared = { setupFiles: ['./setup.js'], testTimeout: 15_000, hookTimeout: 15_000, expect: { poll: { interval: 16, timeout: 5000 } } };
const deps = ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'radix-ui', 'recharts', 'react-is',
  'class-variance-authority', 'clsx', 'aria-hidden', 'lucide-react'];

export default defineConfig({
  cacheDir: process.env.LAB_VITE_CACHE ?? 'node_modules/.vite',
  resolve: { alias, dedupe: ['react', 'react-dom'] },
  server: { fs: { allow: [repo] } },
  plugins: [requests(), componentContracts()],
  define: { 'import.meta.env.VITE_KISO_VERSION': '"lab"' },
  optimizeDeps: { include: target === 'bundle' ? [...deps, '@momoi-labs/kiso-react'] : deps },
  test: {
    reporters: [new Clock()],
    maxWorkers: process.env.LAB_WORKERS ? Number(process.env.LAB_WORKERS) : undefined,
    projects: [
      { extends: true, test: { name: 'unit', environment: 'node', include: ['unit/*.test.js', ...(process.env.LAB_EXTRA ? ['extra/*.test.js'] : [])] } },
      { extends: true, test: { ...shared, name: 'browser', include: ['browser/*.test.js'], browser: browser({}) } },
      { extends: true, test: { ...shared, name: 'phone', include: ['phone/*.test.js'], browser: browser({ hasTouch: true, isMobile: true }) } },
      ...(process.env.LAB_SCALE ? [{ extends: true, test: { ...shared, name: 'scale', isolate: !process.env.LAB_NO_ISOLATE, include: [`${process.env.LAB_SCALE}/*.test.js`], browser: browser({}) } }] : []),
      ...(process.env.LAB_PROBE ? [{ extends: true, test: { ...shared, name: 'probe', include: [`probe/${process.env.LAB_PROBE}.test.js`],
        browser: browser({ hasTouch: true, deviceScaleFactor: 2, permissions: ['clipboard-read', 'clipboard-write'] }) } }] : []),
      ...(process.env.LAB_SWEEP ? [{ extends: true, test: { ...shared, testTimeout: 400_000, name: 'sweep', include: ['sweep/*.test.js'], browser: browser({}) } }] : []),
    ],
  },
});
