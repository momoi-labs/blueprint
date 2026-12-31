// Playwright with the Google Chrome that ships in the runner image.
import pw from '../node_modules/playwright/index.mjs';
const real = pw.chromium;
export const chromium = new Proxy(real, {
  get(target, prop) {
    if (prop === 'launch') return options => {
      const v = process.env.LAB_V ?? '';
      const extra = v.includes('nogpu') ? ['--disable-gpu', '--disable-software-rasterizer'] : [];
      return target.launch({ ...(v.includes('shell') ? {} : { channel: 'chrome' }), ...options, args: [...(options?.args ?? []), ...extra] });
    };
    const value = target[prop];
    return typeof value === 'function' ? value.bind(target) : value;
  },
});
export const { firefox, webkit, devices } = pw;
export default { chromium, firefox, webkit, devices };
