import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const engines = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engine = process.env.PLAYWRIGHT_BROWSER || 'chromium';
const server = await createServer({ root: fileURLToPath(new URL('../', import.meta.url)), configFile: false, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
let browser;
let url;
before(async () => {
  await server.listen();
  url = `http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/nested-dialog.html`;
  browser = await engines[engine].launch();
  console.log(`${engine} ${browser.version()}; distributed CSS; fallback fonts`);
});
after(async () => { await browser?.close(); await server.close(); });

const settled = page => page.evaluate(() => Promise.all(
  document.getAnimations()
    .filter(a => a.timeline instanceof DocumentTimeline && a.effect?.getComputedTiming().iterations !== Infinity)
    .map(a => a.finished.catch(() => {})),
));
const recession = locator => locator.evaluate(el => {
  const style = getComputedStyle(el);
  return { opacity: parseFloat(style.opacity), brightness: Number(/^brightness\(([\d.]+)\)$/.exec(style.filter)?.[1]) };
});
const assertDimmedOpaque = ({ opacity, brightness }, label) => {
  assert.equal(opacity, 1, `${label} stays opaque`);
  assert(brightness < 0.95, `${label} dims with brightness (${brightness})`);
};

for (const colorScheme of ['light', 'dark']) for (const width of [390, 1440]) {
  for (const [kind, role, name] of [['Dialog', 'dialog', 'child dialog'], ['AlertDialog', 'alertdialog', 'child alert']]) {
    test(`a ${kind} opened from a Dialog covers it and recedes the parent at ${width}/${colorScheme}`, async () => {
      const page = await browser.newPage({ viewport: { width, height: 844 }, colorScheme });
      page.setDefaultTimeout(5000);
      await page.route('https://fonts.googleapis.com/**', route => route.abort());
      try {
        await page.goto(url);
        await page.getByRole('button', { name: 'Open parent dialog' }).click();
        const parent = page.getByRole('dialog', { name: 'Parent dialog', includeHidden: true });
        await parent.waitFor();
        await settled(page);
        const parentBefore = await parent.boundingBox();
        await parent.getByRole('button', { name: `Open ${name}` }).click();
        const child = page.getByRole(role, { name });
        await child.waitFor();
        await settled(page);
        const hit = await page.evaluate(childName => {
          const paint = document.head.appendChild(document.createElement('style'));
          paint.textContent = '.kiso-react-dialog, .kiso-react-overlay { pointer-events: auto !important; }';
          const [parent, child] = [...document.querySelectorAll('.kiso-react-dialog')];
          const overlays = document.querySelectorAll('.kiso-react-overlay');
          const p = parent.getBoundingClientRect();
          const c = child.getBoundingClientRect();
          const x = p.left + 8;
          const y = p.top + 8;
          const top = document.elementFromPoint(x, y);
          const parentStyle = getComputedStyle(parent);
          const childStyle = getComputedStyle(child);
          const childOverlayStyle = getComputedStyle(overlays[overlays.length - 1]);
          const result = {
            childName: child.getAttribute('aria-labelledby') && document.getElementById(child.getAttribute('aria-labelledby'))?.textContent === childName,
            outsideChild: x < c.left || x > c.right || y < c.top || y > c.bottom,
            insideParent: y < p.bottom,
            hitsChildOverlay: top === overlays[overlays.length - 1],
            childOnTop: child.contains(document.elementFromPoint(c.left + c.width / 2, c.top + 8)),
            parentNestedOpen: parent.hasAttribute('data-nested-open'),
            parentOpaque: parseFloat(parentStyle.opacity) === 1,
            parentDimmed: Number(/^brightness\(([\d.]+)\)$/.exec(parentStyle.filter)?.[1]) < 0.95,
            childNested: child.hasAttribute('data-nested'),
            childOverlayNested: overlays[overlays.length - 1].hasAttribute('data-nested'),
            childOverlayTransparent: childOverlayStyle.backgroundColor === 'rgba(0, 0, 0, 0)',
            zOrder: Number(childStyle.zIndex) > Number(childOverlayStyle.zIndex) && Number(childOverlayStyle.zIndex) > Number(parentStyle.zIndex),
          };
          paint.remove();
          return result;
        }, name);
        assert.deepEqual(hit, {
          childName: true,
          outsideChild: true,
          insideParent: true,
          hitsChildOverlay: true,
          childOnTop: true,
          parentNestedOpen: true,
          parentOpaque: true,
          parentDimmed: true,
          childNested: true,
          childOverlayNested: true,
          childOverlayTransparent: true,
          zOrder: true,
        });
        const parentReceded = await parent.boundingBox();
        assert(parentReceded.width < parentBefore.width - 4, `parent scales down (${parentReceded.width} < ${parentBefore.width})`);
        assert(parentReceded.y < parentBefore.y - 4, `parent lifts upward (${parentReceded.y} < ${parentBefore.y})`);
        assert(await child.evaluate(element => element.contains(document.activeElement)), 'focus is in the child');
        await page.keyboard.press('Escape');
        await child.waitFor({ state: 'hidden' });
        await settled(page);
        assert(await parent.isVisible(), 'Escape closes only the child');
        const parentRestored = await parent.boundingBox();
        assert.equal(await parent.evaluate(el => el.hasAttribute('data-nested-open')), false);
        assert(Math.abs(parentRestored.width - parentBefore.width) < 1, 'parent restores full width');
        assert(Math.abs(parentRestored.y - parentBefore.y) < 1, 'parent restores resting position');
        assert(await parent.evaluate(element => new Promise(resolve => {
          const end = performance.now() + 2000;
          const ok = () => element.contains(document.activeElement) || performance.now() > end ? resolve(element.contains(document.activeElement)) : requestAnimationFrame(ok);
          ok();
        })), 'focus returns to the parent');
        await page.keyboard.press('Escape');
        await parent.waitFor({ state: 'hidden' });
      } finally { await page.close(); }
    });
  }
}

test('Sibling-rendered dialogs, 3-level stacks, Drawer parents, and reduced-motion behave cleanly', async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 844 } });
  page.setDefaultTimeout(5000);
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  try {
    await page.goto(url);

    await page.getByRole('button', { name: 'Open sibling parent' }).click();
    const sibParent = page.getByRole('dialog', { name: 'Sibling parent', includeHidden: true });
    await sibParent.waitFor();
    await settled(page);
    await sibParent.getByRole('button', { name: 'Open sibling alert' }).click();
    const sibAlert = page.getByRole('alertdialog', { name: 'Sibling alert' });
    await sibAlert.waitFor();
    await settled(page);
    assert.equal(await sibParent.evaluate(el => el.hasAttribute('data-nested-open')), true);
    assert.equal(await sibAlert.evaluate(el => el.hasAttribute('data-nested')), true);
    await page.keyboard.press('Escape');
    await sibAlert.waitFor({ state: 'hidden' });
    await settled(page);
    assert.equal(await sibParent.evaluate(el => el.hasAttribute('data-nested-open')), false);
    await page.keyboard.press('Escape');
    await sibParent.waitFor({ state: 'hidden' });

    await page.getByRole('button', { name: 'Open parent dialog' }).click();
    const parent = page.getByRole('dialog', { name: 'Parent dialog', includeHidden: true });
    await parent.waitFor();
    await settled(page);
    await parent.getByRole('button', { name: 'Open child dialog' }).click();
    const childDlg = page.getByRole('dialog', { name: 'child dialog', includeHidden: true });
    await childDlg.waitFor();
    await settled(page);
    await childDlg.getByRole('button', { name: 'Open grandchild alert' }).click();
    const grand = page.getByRole('alertdialog', { name: 'grandchild alert' });
    await grand.waitFor();
    await settled(page);
    const depths = await page.evaluate(() => [...document.querySelectorAll('.kiso-react-dialog')].map(el => ({
      depth: el.style.getPropertyValue('--kiso-dialog-depth'),
      nestedOpen: el.hasAttribute('data-nested-open'),
      zIndex: Number(getComputedStyle(el).zIndex),
      width: el.getBoundingClientRect().width,
    })));
    assert.equal(depths.length, 3);
    assert.equal(depths[0].depth, '2');
    assert.equal(depths[1].depth, '1');
    assert.equal(depths[2].depth, '');
    assert(depths[0].zIndex < depths[1].zIndex && depths[1].zIndex < depths[2].zIndex, 'strictly increasing z-index');
    assert(depths[0].width < depths[1].width, 'deeper parent scales smaller than immediate parent');
    const [grandparentLook, parentLook] = [await recession(parent), await recession(childDlg)];
    assertDimmedOpaque(grandparentLook, 'depth-2 parent');
    assertDimmedOpaque(parentLook, 'depth-1 parent');
    assert(grandparentLook.brightness < parentLook.brightness, 'deeper parent dims more');
    await page.keyboard.press('Escape');
    await grand.waitFor({ state: 'hidden' });
    await settled(page);
    assert.equal(await parent.evaluate(el => el.style.getPropertyValue('--kiso-dialog-depth')), '1');
    assert.equal(await childDlg.evaluate(el => el.hasAttribute('data-nested-open')), false);
    await page.keyboard.press('Escape');
    await childDlg.waitFor({ state: 'hidden' });
    await page.keyboard.press('Escape');
    await parent.waitFor({ state: 'hidden' });

    await page.getByRole('button', { name: 'Open drawer parent' }).click();
    const drawer = page.getByRole('dialog', { name: 'Drawer parent', includeHidden: true });
    await drawer.waitFor();
    await settled(page);
    const drawerBefore = await drawer.boundingBox();
    await drawer.getByRole('button', { name: 'Open drawer alert' }).click();
    const drawerAlert = page.getByRole('alertdialog', { name: 'drawer alert' });
    await drawerAlert.waitFor();
    await settled(page);
    const drawerAfter = await drawer.boundingBox();
    assert.equal(await drawer.evaluate(el => el.hasAttribute('data-nested-open')), true);
    assertDimmedOpaque(await recession(drawer), 'drawer parent');
    assert(Math.abs(drawerAfter.x - drawerBefore.x) < 0.5 && Math.abs(drawerAfter.y - drawerBefore.y) < 0.5, 'drawer stays anchored to viewport edge');
    assert.equal(await page.evaluate(() => {
      const overlays = document.querySelectorAll('.kiso-react-overlay');
      return getComputedStyle(overlays[overlays.length - 1]).backgroundColor;
    }), 'rgba(0, 0, 0, 0)', 'nested overlay over drawer does not double-darken');
    await page.keyboard.press('Escape');
    await drawerAlert.waitFor({ state: 'hidden' });
    await page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'hidden' });
  } finally { await page.close(); }

  const reduced = await browser.newPage({ viewport: { width: 1280, height: 844 }, reducedMotion: 'reduce' });
  reduced.setDefaultTimeout(5000);
  await reduced.route('https://fonts.googleapis.com/**', route => route.abort());
  try {
    await reduced.goto(url);
    await reduced.getByRole('button', { name: 'Open parent dialog' }).click();
    const parent = reduced.getByRole('dialog', { name: 'Parent dialog', includeHidden: true });
    await parent.waitFor();
    assert.deepEqual(await parent.evaluate(el => {
      const s = getComputedStyle(el);
      const ov = getComputedStyle(document.querySelector('.kiso-react-overlay'));
      return { dialogAnim: s.animationName, dialogTrans: s.transitionProperty, overlayAnim: ov.animationName };
    }), { dialogAnim: 'none', dialogTrans: 'none', overlayAnim: 'none' });
    await parent.getByRole('button', { name: 'Open child alert' }).click();
    const child = reduced.getByRole('alertdialog', { name: 'child alert' });
    await child.waitFor();
    assert.equal(await parent.evaluate(el => el.hasAttribute('data-nested-open')), true);
    assertDimmedOpaque(await recession(parent), 'reduced-motion parent');
    await reduced.keyboard.press('Escape');
    await child.waitFor({ state: 'hidden' });
    await reduced.keyboard.press('Escape');
    await parent.waitFor({ state: 'hidden' });
  } finally { await reduced.close(); }
});

test('A closing AlertDialog ignores repeated clicks and keys on its action during exit', async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 844 } });
  page.setDefaultTimeout(5000);
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  try {
    await page.goto(url);
    const alert = page.getByRole('alertdialog', { name: 'Counted alert' });
    const action = alert.getByRole('button', { name: 'Confirm counted alert' });

    await page.getByRole('button', { name: 'Open counted alert' }).click();
    await alert.waitFor();
    await settled(page);
    const box = await action.boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.click(x, y);
    await page.mouse.click(x, y);
    assert.equal(await alert.evaluate(el => el.getAttribute('data-state')), 'closed');
    await alert.waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => window.actionCount), 1);

    await page.getByRole('button', { name: 'Open counted alert' }).click();
    await alert.waitFor();
    await settled(page);
    await action.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.keyboard.press(' ');
    await alert.waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => window.actionCount), 2);
  } finally { await page.close(); }
});
