import assert from 'node:assert/strict';
import { before, after } from 'node:test';
import { test } from './shard.mjs';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
let server, browser, baseUrl, url;
before(async () => {
  server = await preview({ root: fileURLToPath(new URL('../', import.meta.url)), configFile: false, logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
  baseUrl = `http://127.0.0.1:${server.httpServer.address().port}/`;
  url = `${baseUrl}#components`;
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  if (server) await new Promise(resolve => server.httpServer.close(resolve));
});
async function open(mode = 'animate', saved = null, hash = '#components') {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: mode === 'reduce' ? 'reduce' : 'no-preference' });
  page.setDefaultTimeout(5000);
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.addInitScript(({ mode, saved }) => {
    if (saved && window === window.top) localStorage.setItem('kiso-gallery-appearance', JSON.stringify(saved));
    window.railAnimations = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = mode === 'unsupported' ? undefined : function(...args) {
      const rail = this.matches('.catalog-sidebar');
      if (rail && mode === 'reduce') throw Error('Reduced motion must update without a transition');
      const animation = animate.apply(this, args);
      if (rail) window.railAnimations.push(animation);
      return animation;
    };
  }, { mode, saved });
  await page.goto(`${baseUrl}${hash}`);
  return page;
}
async function settled(page) {
  await page.waitForFunction(() => window.railAnimations.every(animation => ["finished", "idle"].includes(animation.playState)));
}

test('The component list animates, accepts interrupted toggles and retains demo values', async () => {
  const page = await open('animate', null, '#components/textarea');
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    const notes = page.getByRole('textbox', { name: 'Operator notes', exact: true });
    await notes.fill('Keep this draft');
    const selector = '.component-gallery .catalog-sidebar-toggle';
    for (let click = 0; click < 2; click++) {
      await page.locator(selector).click();
      await settled(page);
    }
    const initial = await page.locator(selector).getAttribute('aria-expanded');
    await page.evaluate(selector => {
      document.querySelector(selector).click();
      document.querySelector(selector).click();
    }, selector);
    await settled(page);
    assert.equal(await page.locator(selector).getAttribute('aria-expanded'), initial, 'Two rapid clicks return to the initial state');
    assert.equal(await notes.inputValue(), 'Keep this draft');
    const animations = await page.evaluate(() => window.railAnimations.map(animation => ({ name: animation.id, duration: animation.effect.getTiming().duration })));
    for (const name of ['gallery-navigation-in', 'gallery-navigation-out']) {
      assert(animations.some(animation => animation.name === name && animation.duration > 0 && animation.duration <= 250), `${name} runs as a short transition`);
    }
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
});

test('The header and catalog accept pointer input during rail animations', async () => {
  const page = await open();
  try {
    for (const selector of ['.component-gallery .catalog-sidebar-toggle']) {
      const initial = await page.locator(selector).getAttribute('aria-expanded');
      for (let click = 0; click < 2; click++) {
        const box = await page.locator(selector).boundingBox();
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await page.evaluate(() => {
          for (const animation of window.railAnimations) if (animation.playState === 'running') {
            animation.pause();
            animation.currentTime = 80;
          }
        });
        for (const target of ['.component-gallery .catalog-sidebar-toggle', '.component-index li > a']) {
          assert(await page.locator(target).first().evaluate(el => {
            const box = el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(box.right - 4, box.top + box.height / 2));
          }), `${target} must remain clickable during the animation`);
        }
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Animation does not introduce horizontal scrolling');
      }
      assert.equal(await page.locator(selector).getAttribute('aria-expanded'), initial);
      await page.evaluate(() => window.railAnimations.forEach(animation => { if (animation.playState === 'paused') animation.play(); }));
      await settled(page);
      assert.equal(await page.locator('body > [inert]').count(), 0, 'Closing snapshots are removed');
    }
  } finally { await page.close(); }
});

for (const mode of ['reduce', 'unsupported']) test(`Rail toggles respond without animation in ${mode} mode`, async () => {
  const page = await open(mode);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.evaluate(() => { location.hash = '#components/table'; });
    await page.getByRole('button', { name: 'Collapse component list', exact: true }).click();
    await page.locator("#component-navigation[data-collapsed='true']").waitFor();
    await page.getByRole('button', { name: 'Expand component list', exact: true }).click();
    await page.locator('#component-navigation:not([data-collapsed])').waitFor();
    assert.equal(await page.evaluate(() => window.railAnimations.length), 0);
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
});

test('Sidebar collapse and expand preserve geometry and corners mid-animation', async () => {
  const presets = [
    {
      name: 'snes-floating',
      hash: '#components',
      pixel: false,
      saved: { theme: 'light', accent: 'snes', headerVariant: 'floating', appShell: 'inset', backgroundStyle: 'glow', panelFill: 'glass', cornerStyle: 'rounded', cornerSize: 'large' },
    },
    {
      name: 'default',
      hash: '#components',
      pixel: false,
      saved: { theme: 'light', accent: 'violet', headerVariant: 'default', appShell: 'default', backgroundStyle: 'solid', panelFill: 'solid', cornerStyle: 'rounded' },
    },
    {
      name: 'plain',
      hash: '#components',
      pixel: false,
      saved: { theme: 'light', accent: 'violet', headerVariant: 'plain', appShell: 'default', backgroundStyle: 'solid', panelFill: 'solid', cornerStyle: 'rounded' },
    },
    {
      name: 'floating-pixel',
      hash: '#components',
      pixel: true,
      saved: { theme: 'light', accent: 'snes', headerVariant: 'floating', appShell: 'inset', backgroundStyle: 'solid', panelFill: 'solid', cornerStyle: 'pixel', borderStyle: 'solid', frameScope: 'all' },
    },
  ];
  const measure = page => page.evaluate(() => {
    const sidebar = document.querySelector('.component-gallery > .catalog-sidebar');
    const header = sidebar.querySelector(':scope > .catalog-sidebar-header');
    const toggle = sidebar.querySelector('.catalog-sidebar-toggle');
    const sidebarStyle = getComputedStyle(sidebar);
    const headerStyle = getComputedStyle(header);
    const toggleBox = toggle.getBoundingClientRect();
    const toggleIcon = toggle.querySelector('svg').getBoundingClientRect();
    return {
      width: sidebar.getBoundingClientRect().width,
      borderRadius: sidebarStyle.borderRadius,
      clipPath: sidebarStyle.clipPath,
      headerHeight: header.getBoundingClientRect().height,
      headerBorderBottom: headerStyle.borderBottomWidth,
      toggleClickable: toggle.contains(document.elementFromPoint(toggleBox.right - 4, toggleBox.top + toggleBox.height / 2)),
      bodyClones: document.querySelectorAll('body > .catalog-sidebar').length,
      overflow: document.documentElement.scrollWidth - innerWidth,
      toggleTop: toggleIcon.top,
    };
  });

  for (const preset of presets) {
    const page = await open('animate', preset.saved, preset.hash);
    try {
      await page.locator(`.component-gallery > .catalog-sidebar .component-filter`).first().waitFor();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const baseline = await measure(page);
      if (preset.name === 'snes-floating') assert.notEqual(baseline.borderRadius, '0px', `${preset.name}: floating sidebar has rounded corners`);

      for (const phase of ['collapse', 'expand']) {
        const runningCount = await page.evaluate(() => {
          document.querySelector('.component-gallery .catalog-sidebar-toggle').click();
          const running = window.railAnimations.filter(a => a.playState === 'running');
          for (const a of running) a.pause();
          return running.length;
        });
        assert(runningCount >= 1, `${preset.name}/${phase}: runs a sidebar animation`);
        for (const t of [30, 80, 140]) {
          await page.evaluate(ms => {
            for (const a of window.railAnimations) if (a.playState === 'paused') a.currentTime = ms;
          }, t);
          const snap = await measure(page);
          assert.equal(snap.bodyClones, 0, `${preset.name}/${phase}@${t}ms: must not append a style-stripped clone to body`);
          assert.equal(snap.borderRadius, baseline.borderRadius, `${preset.name}/${phase}@${t}ms: border-radius stays constant`);
          assert(Math.abs(snap.headerHeight - baseline.headerHeight) <= 0.5, `${preset.name}/${phase}@${t}ms: header height stays constant`);
          assert.equal(snap.headerBorderBottom, baseline.headerBorderBottom, `${preset.name}/${phase}@${t}ms: header divider stays constant`);
          if (preset.pixel) assert(snap.clipPath.startsWith('polygon('), `${preset.name}/${phase}@${t}ms: pixel corner polygon stays intact`);
          else assert(!snap.clipPath.startsWith('polygon('), `${preset.name}/${phase}@${t}ms: no L-shaped polygon notch`);
          assert(snap.toggleClickable, `${preset.name}/${phase}@${t}ms: toggle stays clickable`);
          assert(snap.overflow <= 0, `${preset.name}/${phase}@${t}ms: no horizontal overflow`);
          assert(Math.abs(snap.toggleTop - baseline.toggleTop) <= 0.5, `${preset.name}/${phase}@${t}ms: toggle icon keeps its height`);
        }
        await page.evaluate(() => {
          for (const a of window.railAnimations) if (a.playState === 'paused') a.play();
        });
        await settled(page);
        const finalSnap = await measure(page);
        assert(Math.abs(finalSnap.toggleTop - baseline.toggleTop) <= 0.5, `${preset.name}/${phase}@settled: toggle icon keeps its height`);
      }

      await page.evaluate(() => {
        document.querySelector('.component-gallery .catalog-sidebar-toggle').click();
        for (const a of window.railAnimations) if (a.playState === 'running') { a.pause(); a.currentTime = 140; }
      });
      const interruptedWidth = (await measure(page)).width;
      await page.evaluate(() => {
        document.querySelector('.component-gallery .catalog-sidebar-toggle').click();
        for (const a of window.railAnimations) if (a.playState === 'running') { a.pause(); a.currentTime = 1; }
      });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
      const reversedState = await page.evaluate(() => {
        const sidebar = document.querySelector('.component-gallery > .catalog-sidebar');
        return {
          motion: sidebar.dataset.panelMotion,
          expandedWidth: sidebar.style.getPropertyValue('--catalog-sidebar-expanded-body-width'),
          labelOpacity: parseFloat(getComputedStyle(sidebar.querySelector('.nav-group > .t-caps')).opacity),
        };
      });
      assert.equal(reversedState.motion, 'expanding', `${preset.name}: cancelled cleanup must not clear replacement data-panel-motion`);
      assert(parseFloat(reversedState.expandedWidth) > 0, `${preset.name}: cancelled cleanup must not clear replacement width var`);
      assert(reversedState.labelOpacity < 0.2, `${preset.name}: reversed expand starts from faded label opacity (${reversedState.labelOpacity})`);
      await page.evaluate(() => {
        for (const a of window.railAnimations) if (a.playState === 'paused') a.currentTime = 80;
      });
      const reversed = await measure(page);
      assert(reversed.width >= interruptedWidth - 1, `${preset.name}: interrupted collapse reverses smoothly from live width`);
      assert.equal(reversed.bodyClones, 0);
      await page.evaluate(() => {
        for (const a of window.railAnimations) if (a.playState === 'paused') a.play();
      });
      await settled(page);
      assert.equal(await page.locator('.component-gallery .catalog-sidebar-toggle').getAttribute('aria-expanded'), 'true');
    } finally { await page.close(); }
  }
});
