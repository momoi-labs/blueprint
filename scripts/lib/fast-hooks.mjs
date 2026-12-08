// Installs Node 24 synchronous module hooks so browser and gallery test files
// share the run's fresh static server and Chromium pool in-process with zero
// per-file boilerplate changes.
import { registerHooks } from 'node:module';

const testApiUrl = new URL('./test-api.mjs', import.meta.url).href;
const viteShimUrl = new URL('./vite-shim.mjs', import.meta.url).href;
const pwShimUrl = new URL('./playwright-shim.mjs', import.meta.url).href;
const shardHelperUrl = new URL('../../apps/kiso-gallery/tests/shard.mjs', import.meta.url).href;
const libDir = new URL('./', import.meta.url).href;

let installed = false;

export function installFastHooks() {
  if (installed) return;
  installed = true;
  registerHooks({
    resolve(specifier, context, nextResolve) {
      const parent = context.parentURL || '';
      if (!parent.startsWith(libDir)) {
        if (specifier === 'node:test') {
          return { url: testApiUrl, shortCircuit: true };
        }
        if (specifier === 'vite') {
          return { url: viteShimUrl, shortCircuit: true };
        }
        if (specifier === 'playwright' || (process.env.PLAYWRIGHT_MODULE && specifier === process.env.PLAYWRIGHT_MODULE)) {
          return { url: pwShimUrl, shortCircuit: true };
        }
      }
      if (specifier === 'vite?real') {
        return nextResolve('vite', context);
      }
      const resolved = nextResolve(specifier, context);
      const collector = globalThis.__KISO_COLLECTOR__;
      if (collector && resolved.url === shardHelperUrl) {
        return { ...resolved, url: `${shardHelperUrl}?suite=${collector.id}` };
      }
      return resolved;
    },
  });
}
