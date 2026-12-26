import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { before, after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const engines = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engine = process.env.PLAYWRIGHT_BROWSER || 'chromium';
const axeSource = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const server = await createServer({ root: fileURLToPath(new URL('../', import.meta.url)), configFile: false, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
const sizes = [[390, 844], [390, 600], [728, 900], [1000, 900], [1280, 800], [1280, 600], [1440, 900]];
let browser;
let url;
before(async () => {
  await server.listen();
  url = `http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/dialog-scroll.html`;
  browser = await engines[engine].launch();
});
after(async () => { await browser?.close(); await server.close(); });

async function withPage(query, [width, height], run, options = {}) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce', ...options });
  page.setDefaultTimeout(5000);
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  try {
    await page.goto(`${url}?${query}`);
    await page.getByTestId('body').waitFor();
    await page.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
    await settle(page);
    await run(page);
  } finally { await page.close(); }
}
const settle = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
const layout = page => page.getByRole('dialog').evaluate(dialog => {
  const box = element => { const { left, top, right, bottom, width, height } = element.getBoundingClientRect(); return { left, top, right, bottom, width, height }; };
  const [head, body, foot] = ['header', 'body', 'footer'].map(part => dialog.querySelector(`.dialog-${part}`));
  return {
    dialog: box(dialog), head: box(head), body: box(body), foot: box(foot),
    clipped: [head, foot].some(element => element.scrollHeight > element.clientHeight + 1),
    scrollers: [dialog, ...dialog.querySelectorAll('*')].filter(element => /auto|scroll/.test(getComputedStyle(element).overflowY) && element.scrollHeight > element.clientHeight + 1).map(element => element.dataset.testid),
    margin: parseFloat(getComputedStyle(dialog).getPropertyValue('--spacing-lg')), rem: parseFloat(getComputedStyle(document.documentElement).fontSize),
    overscroll: getComputedStyle(body).overscrollBehaviorY, viewport: [innerWidth, innerHeight], page: document.documentElement.scrollWidth - innerWidth,
  };
});
const near = (actual, expected, label) => assert(Math.abs(actual - expected) < 1, `${label}: ${actual}, expected ${expected}`);
const cues = page => page.getByTestId('body').evaluate(body => [body.hasAttribute('data-hidden-above'), body.hasAttribute('data-hidden-below')]);
const scrollTo = async (page, top) => { await page.getByTestId('body').evaluate((body, value) => { body.scrollTop = value; }, top); await settle(page); };

for (const view of ['text', 'scroll', 'form', 'settings']) {
  test(`${view}: only the body scrolls and the dialog stays in the viewport`, async () => {
    await Promise.all(sizes.map(size => withPage(`view=${view}`, size, async page => {
      const label = `${view} ${size.join('x')}`;
      const now = await layout(page);
      assert.deepEqual(now.scrollers, ['body'], label);
      assert.equal(now.overscroll, 'contain');
      assert.equal(now.clipped, false, `${label}: header or footer shrank`);
      assert.equal(now.page, 0, `${label}: page overflow`);
      const limit = now.margin - 0.5;
      assert(now.dialog.left >= limit && now.dialog.top >= limit && now.dialog.right <= size[0] - limit && now.dialog.bottom <= size[1] - limit, `${label}: ${JSON.stringify(now.dialog)}`);
      near(now.body.top, now.head.bottom, `${label} body top`);
      near(now.foot.top, now.body.bottom, `${label} footer top`);
      assert(now.foot.bottom <= now.dialog.bottom + 0.5, `${label}: footer inside`);
      await scrollTo(page, 200);
      const later = await layout(page);
      assert.deepEqual([later.head, later.foot], [now.head, now.foot], `${label}: header and footer stay put`);
    })));
  });
}

test('A dialog that fits has no scrollbar, no cues and no extra tab stop', async () => {
  await Promise.all(['text', 'scroll'].map(view => withPage(`view=${view}&lines=2`, [1280, 800], async page => {
    assert.deepEqual((await layout(page)).scrollers, []);
    assert.deepEqual(await cues(page), [false, false]);
    assert.deepEqual(await page.getByTestId('body').evaluate(body => [body.getAttribute('tabindex'), body.getAttribute('role'), body.offsetWidth - body.clientWidth]), [null, null, 0]);
  })));
});

test('Cues follow the scroll position and content changes', async () => {
  await withPage('view=text', [1280, 600], async page => {
    const edges = () => page.getByRole('dialog').evaluate(dialog => ['.dialog-header', '.dialog-footer'].map(part => getComputedStyle(dialog.querySelector(part)).boxShadow !== 'none'));
    assert.deepEqual([await cues(page), await edges()], [[false, true], [false, true]]);
    await scrollTo(page, 100);
    assert.deepEqual([await cues(page), await edges()], [[true, true], [true, true]]);
    await scrollTo(page, 1e6);
    assert.deepEqual([await cues(page), await edges()], [[true, false], [true, false]]);
    await page.evaluate(() => window.fixture.setCount(1));
    await settle(page);
    assert.deepEqual(await cues(page), [false, false]);
    await page.evaluate(() => window.fixture.setCount(60));
    await settle(page);
    assert.deepEqual(await cues(page), [false, true]);
  });
});

test('The keyboard scrolls a body with nothing to focus, and a link inside takes over the tab stop', async () => {
  await Promise.all(['text', 'drawer'].map(view => withPage(`view=${view}`, [1280, 600], async page => {
    const body = page.getByTestId('body');
    await page.waitForFunction(() => document.activeElement?.dataset.testid === 'body');
    assert.equal(await body.getAttribute('role'), 'group');
    assert.equal(await page.getByRole('group', { name: 'Terms' }).count(), 1);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.tagName), 'BUTTON');
    await page.keyboard.press('Shift+Tab');
    assert.notEqual(await body.evaluate(element => getComputedStyle(element).outlineStyle), 'none', 'visible focus');
    await page.keyboard.press('End');
    await page.waitForFunction(() => { const body = document.querySelector('[data-testid="body"]'); return body.scrollTop > 0 && !body.hasAttribute('data-hidden-below'); });
    if (view === 'drawer') return;
    await page.evaluate(() => window.fixture.setLink(true));
    await settle(page);
    assert.equal(await body.getAttribute('tabindex'), '0', 'focus is not dropped while the body holds it');
    await page.keyboard.press('Tab');
    await settle(page);
    assert.equal(await body.getAttribute('tabindex'), null);
  })));
});

test('The settings dialog keeps its documented size while a filter empties it', async () => {
  await Promise.all(sizes.map(([width, height]) => withPage('view=settings', [width, height], async page => {
    const { dialog, margin, rem } = await layout(page);
    near(dialog.width, Math.min(56 * rem, width - 2 * margin), `width at ${width}`);
    near(dialog.height, Math.min(80 * rem, 0.85 * height, height - 2 * margin), `height at ${height}`);
    await page.getByRole('searchbox', { name: 'Filter settings' }).fill('nothing');
    await settle(page);
    assert.deepEqual((await layout(page)).dialog, dialog);
  })));
});

test('The section title lines up with its first row, stays while rows scroll, and stacks as a heading', async () => {
  await withPage('view=settings', [1280, 600], async page => {
    const top = selector => page.locator(selector).first().evaluate(element => element.getBoundingClientRect().top);
    near(await top('.settings-section-title'), await top('.settings-row-title'), 'aligned at rest');
    const { body } = await layout(page);
    await scrollTo(page, 90);
    const stuck = await top('.settings-section-title');
    assert(stuck >= body.top && stuck < body.top + 24, `sticky title at ${stuck}, body at ${body.top}`);
    assert(await top('.settings-row-title') < body.top, 'the rows moved');
  });
  await withPage('view=settings', [390, 844], async page => {
    const [title, row, position] = await page.locator('.settings-section').first().evaluate(section => [
      parseFloat(getComputedStyle(section.querySelector('.settings-section-title')).fontSize),
      parseFloat(getComputedStyle(section.querySelector('.settings-row-title')).fontSize),
      getComputedStyle(section.querySelector('.settings-section-aside')).position,
    ]);
    assert(title > row, `${title} over ${row}`);
    assert.equal(position, 'static');
  });
  await withPage('view=settings&style=aresta', [1280, 600], async page => {
    assert.equal(await page.locator('.settings-section-aside').first().evaluate(element => getComputedStyle(element).position), 'static');
  });
});

test('Unframed rows are divided by a hairline and restoring a default does not move them', async () => {
  await withPage('view=settings', [1280, 800], async page => {
    const heights = () => page.locator('.settings-row').evaluateAll(rows => rows.map(row => [row.getBoundingClientRect().top, row.getBoundingClientRect().height]));
    assert.deepEqual(await page.locator('.settings-section-body').first().evaluate(body => [...body.children].map(row => getComputedStyle(row).borderTopWidth)), ['0px', '1px', '1px']);
    assert.equal(await page.locator('.settings-section-meta').count(), 0);
    const start = await heights();
    await page.getByRole('button', { name: 'Restore Access option 1' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: /^Restore/ }).first().waitFor({ state: 'detached' });
    assert.deepEqual(await heights(), start);
  });
});

test('Restore has a 44px touch target that leaves the controls around it alone', async () => {
  await withPage('view=settings', [390, 844], async page => {
    const button = page.getByRole('button', { name: 'Restore Access option 1' });
    const target = await button.evaluate(element => {
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element, '::before');
      const x = box.x + box.width / 2;
      const hits = Array.from({ length: 60 }, (_, index) => box.bottom + 10 - index).filter(y => document.elementFromPoint(x, y) === element);
      return { width: parseFloat(style.width), height: hits.length, line: box.height };
    });
    assert(target.width >= 44 && target.height >= 43, JSON.stringify(target));
    assert(target.line < 24, 'the text keeps its line');
    await button.tap();
    await button.waitFor({ state: 'detached' });
  }, { hasTouch: true, isMobile: engine !== 'firefox' });
});

test('The filter bar gives the search its own row on a phone', async () => {
  const bar = page => page.locator('.settings-filter-bar').evaluate(element => { const [a, b] = [...element.children].map(child => child.getBoundingClientRect()); return { bar: element.clientWidth, first: a.width, second: b.width, wraps: b.top >= a.bottom }; });
  await withPage('view=settings', [390, 844], async page => {
    const phone = await bar(page);
    assert.equal(phone.wraps, true);
    near(phone.first, phone.bar, 'search'); near(phone.second, phone.bar, 'filters');
  });
  await withPage('view=settings', [1280, 800], async page => assert.equal((await bar(page)).wraps, false));
});

const overflowing = page => page.getByRole('dialog').evaluate(dialog => [dialog, ...dialog.querySelectorAll('*')]
  .filter(element => element.dataset.slot && /auto|scroll/.test(getComputedStyle(element).overflowY + getComputedStyle(element).overflowX))
  .map(element => ({ slot: element.dataset.slot, x: element.scrollWidth - element.clientWidth, y: element.scrollHeight - element.clientHeight }))
  .filter(({ x, y }) => x > 0 || y > 0));
const landscape = [[812, 375], [667, 320]];

test('A dialog that fits a phone on its side has no scroll', async () => {
  await Promise.all(['text', 'scroll', 'form', 'text&title=only'].flatMap(view => [{}, { hasTouch: true, isMobile: engine !== 'firefox' }].map(options =>
    withPage(`view=${view}&lines=1`, [812, 800], async page => {
      for (const [width, height] of [...landscape, [320, 256]]) {
        const label = `${view} ${width}x${height}`;
        await page.setViewportSize({ width, height: 800 });
        await settle(page);
        const tall = await layout(page);
        await page.setViewportSize({ width, height });
        await settle(page);
        assert.deepEqual(await overflowing(page), [], label);
        near((await layout(page)).dialog.height, tall.dialog.height, `${label}: same height as on a tall screen`);
      }
    }, options))));
});

test('The settings dialog keeps its height and scrolls only the body on a phone on its side', async () => {
  await Promise.all(landscape.map(([width, height]) => withPage('view=settings', [width, height], async page => {
    const label = `${width}x${height}`;
    const { dialog, body, margin, rem, clipped } = await layout(page);
    near(dialog.height, Math.min(80 * rem, 0.85 * height, height - 2 * margin), `${label} height`);
    near(dialog.width, Math.min(56 * rem, width - 2 * margin), `${label} width`);
    assert.deepEqual((await overflowing(page)).map(({ slot, x }) => [slot, x]), [['dialog-body', 0]], label);
    assert.equal(clipped, false, label);
    assert(body.height >= 3 * rem, `${label}: body ${body.height}`);
    await page.getByRole('searchbox', { name: 'Filter settings' }).fill('nothing');
    await settle(page);
    assert.deepEqual((await layout(page)).dialog, dialog);
  })));
});

test('Every control stays in reach when the header and footer leave no room for the body', async () => {
  await Promise.all(['text', 'scroll', 'form', 'settings'].flatMap(view => [[320, 256], [320, 200]].map(size => withPage(`view=${view}`, size, async page => {
    const label = `${view} ${size.join('x')}`;
    const { dialog, body, rem } = await layout(page);
    assert(dialog.top >= 0 && dialog.bottom <= size[1], `${label}: ${JSON.stringify(dialog)}`);
    assert(body.height >= 3 * rem - 0.5, `${label}: body ${body.height}`);
    assert.deepEqual((await overflowing(page)).filter(({ slot, x }) => x > 0 || slot === 'dialog-content'), [], label);
    const controls = page.getByRole('dialog').locator('button, input');
    for (let index = 0; index < await controls.count(); index++) {
      const reached = await controls.nth(index).evaluate(element => {
        document.activeElement.blur();
        element.focus();
        const box = element.getBoundingClientRect();
        const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return element === hit || element.contains(hit);
      });
      assert(reached, `${label}: control ${index} is covered`);
    }
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await page.getByRole('dialog').waitFor({ state: 'detached' });
  }))));
});

const nestings = [{}, ...['form', 'dialog-scroll'].flatMap(wrapper => ['', 'header', 'header,footer'].map(outside => ({ wrapper, outside })))];
const heights = page => page.getByRole('dialog').evaluate(dialog => {
  const read = part => { const element = dialog.querySelector(`.dialog-${part}`); return element && { height: element.getBoundingClientRect().height, cut: element.scrollHeight - element.clientHeight }; };
  const last = dialog.querySelector('.dialog-footer') ?? dialog.querySelector('.dialog-body');
  return { head: read('header'), body: read('body'), foot: read('footer'), over: last.getBoundingClientRect().bottom - dialog.getBoundingClientRect().bottom, rem: parseFloat(getComputedStyle(document.documentElement).fontSize) };
});

for (const css of ['', '&product']) {
  test(`On a short screen the body gives way before the header, and the header before the footer${css && ', with product rules on the form'}`, async () => {
    await Promise.all(['', '&sized', '&nofooter', '&sized&nofooter'].map(content => withPage(`view=user${content}${css}`, [390, 480], async page => {
      for (const nesting of nestings) {
        await page.evaluate(value => window.fixture.setNesting(value), nesting);
        for (const [width, height] of [[390, 480], [667, 320], [568, 320], [320, 320], [320, 256], [320, 200]]) {
          await page.setViewportSize({ width, height });
          await settle(page);
          const label = `${JSON.stringify(nesting)}${content} ${width}x${height}`;
          const { head, body, foot, over, rem } = await heights(page);
          assert(over <= 0.5, `${label}: content passes the dialog by ${over}`);
          assert(body.height >= 3 * rem - 0.5, `${label}: body ${body.height}`);
          if (body.height > 3 * rem + 0.5) assert(head.cut <= 1, `${label}: header hides ${head.cut}px while the body has ${body.height}`);
          if (head.height > 2.25 * rem + 0.5) assert(!foot || foot.cut <= 1, `${label}: footer hides ${foot?.cut}px while the header has ${head.height}`);
        }
      }
    })));
  });
}

test('A hidden wrapper stays hidden and leaves no cue', async () => {
  await Promise.all(['', '&sized', '&product'].flatMap(content => [[390, 480], [390, 600]].map(size => withPage(`view=user${content}`, size, async page => {
    const state = () => page.getByRole('dialog').evaluate(dialog => ({
      display: getComputedStyle(dialog.querySelector('form')).display,
      shown: [...dialog.querySelectorAll('form input')].filter(input => input.checkVisibility()).length,
    }));
    for (const outside of ['', 'header', 'header,footer']) {
      const label = `${outside}${content} ${size.join('x')}`;
      const nesting = { wrapper: 'dialog-scroll', outside };
      await page.evaluate(value => window.fixture.setNesting(value), nesting);
      await settle(page);
      await scrollTo(page, 100);
      assert.deepEqual(await state(), { display: size[1] <= 480 ? 'contents' : 'flex', shown: 6 }, label);
      await page.evaluate(value => window.fixture.setNesting(value), { ...nesting, hidden: true });
      await settle(page);
      assert.deepEqual(await state(), { display: 'none', shown: 0 }, `${label} hidden`);
      assert.equal(await page.getByRole('textbox').count(), 0, `${label} hidden`);
      assert((await painted(page)).every(part => !part.shadow), `${label} hidden: cue`);
    }
  }))));
});

const painted = page => page.getByRole('dialog').evaluate(dialog => [...dialog.querySelectorAll('.dialog-header, .dialog-footer')].map(element => {
  const style = getComputedStyle(element);
  const header = element.matches('.dialog-header');
  return {
    part: header ? 'header' : 'footer', shadow: style.boxShadow !== 'none', paint: style.boxShadow, layer: style.zIndex,
    edge: header ? [style.borderBottomWidth, style.borderBottomColor] : [style.borderTopWidth, style.borderTopColor],
  };
}));
const shadows = async page => (await painted(page)).map(({ part, shadow }) => [part, shadow]);

for (const content of ['', '&product', '&sized']) {
  test(`The cues are the same wherever the wrapper starts and ends${content && `, with ${content.slice(1)}`}`, async () => {
    await Promise.all([[390, 480], [390, 540], [1280, 500]].map(size => withPage(`view=user${content}`, size, async page => {
      const read = async nesting => {
        await page.evaluate(value => window.fixture.setNesting(value), nesting);
        await settle(page);
        const states = [];
        for (const top of [0, 20, 1e6]) {
          await scrollTo(page, top);
          states.push({ hidden: await cues(page), parts: await painted(page) });
        }
        return states;
      };
      const direct = await read({});
      assert.deepEqual(direct.map(({ hidden }) => hidden), [[false, true], [true, true], [true, false]], size.join('x'));
      for (const { hidden, parts } of direct) assert.deepEqual(parts.map(({ shadow }) => shadow), hidden, size.join('x'));
      for (const wrapper of ['form', 'dialog-scroll']) for (const outside of ['', 'header', 'footer', 'header,footer']) {
        assert.deepEqual(await read({ wrapper, outside }), direct, `${wrapper} ${outside} ${size.join('x')}`);
      }
    })));
  });
}

test('Only the header and footer that touch the scrolling body show a cue', async () => {
  await Promise.all(['', '&sized'].flatMap(content => [[390, 480], [390, 600]].map(size => withPage(`view=user${content}`, size, async page => {
    for (const wrapper of [undefined, 'form', 'dialog-scroll']) for (const shape of ['nested', 'apart', 'both', 'token']) {
      if (!wrapper && ['both', 'token'].includes(shape)) continue;
      const label = `${wrapper} ${shape}${content} ${size.join('x')}`;
      await page.evaluate(value => window.fixture.setNesting(value), { wrapper, shape, outside: 'header,footer' });
      await settle(page);
      await scrollTo(page, 20);
      assert.deepEqual(await cues(page), [true, true], label);
      assert.deepEqual(await shadows(page), shape === 'both'
        ? [['header', false], ['header', true], ['footer', true], ['footer', false]]
        : [['header', shape === 'token'], ['footer', shape === 'token']], label);
    }
  }))));
});

test('In forced colors the header edge shows in every nesting', async () => {
  await Promise.all([[390, 480], [390, 600]].map(size => withPage('view=user', size, async page => {
    for (const nesting of [{}, ...['form', 'dialog-scroll'].flatMap(wrapper => ['', 'header', 'footer', 'header,footer'].map(outside => ({ wrapper, outside })))]) {
      const label = `${JSON.stringify(nesting)} ${size.join('x')}`;
      await page.evaluate(value => window.fixture.setNesting(value), nesting);
      await settle(page);
      const width = async () => (await painted(page))[0].edge[0];
      await scrollTo(page, 0);
      assert.equal(await width(), '0px', label);
      await scrollTo(page, 100);
      assert.equal(await width(), '1px', label);
    }
  }, { forcedColors: 'active' })));
});

test('A form dialog on a short phone shows its whole header and footer', async () => {
  await withPage('view=user&wrapper=form&product', [390, 480], async page => {
    const { head, body, foot } = await heights(page);
    const lines = await page.getByText('Create the account').evaluate(element => Math.round(element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight)));
    assert.equal(lines, 2);
    assert.deepEqual([head.cut <= 1, foot.cut <= 1, body.cut > 1], [true, true, true], JSON.stringify({ head, body, foot }));
  });
});

test('Crossing into a short screen keeps focus, typed text and the scroll position', async () => {
  await withPage('view=user&wrapper=form', [390, 500], async page => {
    const notes = page.getByRole('textbox', { name: 'Notes' });
    await notes.fill('555');
    const before = await page.getByTestId('body').evaluate(body => body.scrollTop);
    assert(before > 0);
    await page.setViewportSize({ width: 390, height: 440 });
    await settle(page);
    assert.equal(await notes.evaluate(element => element === document.activeElement), true);
    assert.equal(await notes.inputValue(), '555');
    assert(await page.getByTestId('body').evaluate(body => body.scrollTop) >= before - 1);
  });
});

test('Every control in the header shows its whole focus outline when the header scrolls', async () => {
  await Promise.all([[320, 320], [320, 256], [320, 200], [568, 320], [667, 320]].map(size => withPage('view=settings', size, async page => {
    const step = async key => {
      await page.keyboard.press(key);
      await settle(page);
      const { name, cut } = await page.evaluate(() => {
        const element = document.activeElement;
        const style = getComputedStyle(element);
        const ring = style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
        const box = element.getBoundingClientRect();
        const header = element.closest('.dialog-header').getBoundingClientRect();
        return { name: element.textContent || element.getAttribute('aria-label'), cut: Math.max(header.top - box.top, box.bottom - header.bottom) + ring };
      });
      assert(cut <= 0.5, `${size.join('x')} ${key} ${name}: ${cut}px cut`);
      return name;
    };
    await page.getByRole('searchbox', { name: 'Filter settings' }).focus();
    assert.deepEqual([await step('Tab'), await step('Tab'), await step('Shift+Tab'), await step('Shift+Tab')], ['All', 'Changed', 'All', 'Filter settings']);
  })));
});

test('Changing or restoring a setting keeps the row height on a phone', async () => {
  await Promise.all([320, 360, 390].flatMap(width => [undefined, 'aresta'].map(style => withPage(`view=settings${style ? `&style=${style}` : ''}`, [width, 800], async page => {
    const heights = () => page.locator('.settings-row').evaluateAll(rows => rows.map(row => row.getBoundingClientRect().height));
    const changed = await heights();
    await page.getByRole('button', { name: 'Restore Access option 1' }).click();
    await page.getByRole('button', { name: /^Restore/ }).first().waitFor({ state: 'detached' });
    assert.equal(await page.getByText('Changed here').first().isVisible(), false);
    assert.deepEqual(await heights(), changed, `${width} ${style}`);
  }))));
});

test('The stacked title is larger than a row title at every width in aresta', async () => {
  await Promise.all([390, 1280].map(width => withPage('view=settings&style=aresta', [width, 800], async page => {
    const [title, row] = await page.locator('.settings-section').first().evaluate(section => ['.settings-section-title', '.settings-row-title'].map(part => parseFloat(getComputedStyle(section.querySelector(part)).fontSize)));
    assert(title > row, `${width}: ${title} over ${row}`);
  })));
});

test('A control the browser cannot focus does not take the tab stop from the body', async () => {
  const tabStop = page => page.getByTestId('body').getAttribute('tabindex');
  const leave = page => page.getByRole('button', { name: 'Close', exact: true }).focus();
  await withPage('view=text&button=is-hidden', [1280, 600], async page => {
    assert.equal(await tabStop(page), '0', 'hidden button');
    await leave(page);
    await page.evaluate(() => document.querySelector('.is-hidden').classList.remove('is-hidden'));
    await settle(page);
    assert.equal(await tabStop(page), null, 'class change shows it');
    await page.getByRole('button', { name: 'Copy' }).evaluate(button => { button.style.visibility = 'hidden'; });
    await settle(page);
    assert.equal(await tabStop(page), '0', 'style change hides it');
  });
  await withPage('view=text&button=follows', [1280, 600], async page => {
    assert.equal(await tabStop(page), null, 'visible button');
    await page.getByRole('dialog').evaluate(dialog => { dialog.dataset.quiet = ''; });
    await settle(page);
    assert.equal(await tabStop(page), '0', 'an attribute on the dialog hides it');
  });
  await withPage('view=text', [1280, 600], async page => {
    await leave(page);
    await page.evaluate(() => window.fixture.setButton('fades'));
    await page.waitForFunction(() => !document.querySelector('[data-testid="body"]').hasAttribute('tabindex'));
  }, { reducedMotion: 'no-preference' });
});

test('No axe violations in either theme', async () => {
  await Promise.all(['light', 'dark'].flatMap(theme => ['text', 'settings'].flatMap(view => [390, 1280].map(width => withPage(`view=${view}&theme=${theme}`, [width, 800], async page => {
    await page.addScriptTag({ content: axeSource });
    const violations = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`));
    assert.deepEqual(violations, [], `${view} ${width} ${theme}`);
  })))));
});
