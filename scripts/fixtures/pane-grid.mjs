import { StrictMode, createElement as h, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { PaneGrid, GridPane, Button } from '../../packages/kiso-react/dist/index.js';
import { usePaneLayout } from '../../kiso/blocks/react-prototype/src/use-pane-layout.ts';
import '../../packages/kiso-react/dist/styles.css';
const params = new URLSearchParams(location.search);
Object.assign(document.documentElement.dataset, { theme: params.get('theme') || 'dark', cornerStyle: 'pixel', cornerMarks: 'brackets' });
if (params.has('rtl')) document.documentElement.dir = 'rtl';
const defaultPanes = params.has("masonry") ? [
  ["url", "Public URL", 3, 6], ["listener", "Listener", 2, 6],
  ["packages", "Packages", 3, 6], ["start", "Start command", 4, 12, true],
] : [
  ['url', 'Public URL', 3, 6], ['listener', 'Listener', 2, 4], ['start', 'Start command', 4, 12, true],
  ['packages', 'Packages', 3, 6, true], ['variables', 'Variables', 3, 6], ['health', 'Health', 2, 3, true], ['routes', 'Routes', 2, 3],
];
function Fixture() {
  const persisted = usePaneLayout('kiso-pane-fixture-layout');
  const [localLayout, setLocalLayout] = useState();
  const usePersist = params.has('persist');
  const layout = usePersist ? persisted.layout : localLayout;
  const onLayoutChange = usePersist ? persisted.onLayoutChange : setLocalLayout;
  const [opts, setOpts] = useState({
    flow: params.has('masonry') ? 'masonry' : 'rows',
    overflow: params.get('overflow') || undefined,
    debug: params.has('debug'),
    hidden: params.has('hidden'),
    static: params.has('static'),
    panes: defaultPanes,
    paneKeys: {},
    paneStyles: {},
    paneContentHeight: undefined,
    paneBodyHeights: {},
  });
  window.paneLayout = layout;
  window.persistApi = persisted;
  window.setPaneGridState = patch => setOpts(prev => ({ ...prev, ...patch }));
  window.flushPaneGridState = patch => flushSync(() => setOpts(prev => ({ ...prev, ...patch })));
  const grid = h(PaneGrid, {
    title: params.has('flex') ? undefined : 'Summary',
    'aria-label': 'Summary',
    layout: usePersist ? layout : undefined,
    onLayoutChange,
    flow: opts.flow,
    overflow: opts.overflow,
    fill: params.has('fill'),
    pack: params.has('pack'),
    debug: opts.debug,
    hidden: opts.hidden,
    static: opts.static,
  }, ...opts.panes.map(([id, title, min, size, newRow]) => {
    const bodyHeight = opts.paneBodyHeights?.[id] ?? opts.paneContentHeight ?? (params.has('masonry') ? (id === 'url' ? 360 : 80) : undefined);
    return h(GridPane, {
      key: opts.paneKeys?.[id] ?? id, id, title, min, size, newRow,
      style: opts.paneStyles?.[id],
      actions: id === 'start' ? h(Button, { size: 'sm', variant: 'ghost', onClick: () => { window.copied = true; } }, 'Copy') : undefined,
    }, h('p', { style: bodyHeight != null ? { height: bodyHeight } : undefined }, `${title} content`));
  }));
  const tree = params.has('flex') ? h('div', { style: { display: 'flex' } }, grid) : h('main', { className: 'page', style: { maxWidth: 'none' } }, grid);
  return usePersist ? h(StrictMode, null, tree) : tree;
}
createRoot(document.getElementById('root')).render(h(Fixture));
