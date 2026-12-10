import { createElement as h, StrictMode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { Dialog as RadixDialog, Popover as RadixPopover } from 'radix-ui';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger, Chart, Combobox, DashboardGrid, DashboardPanel, Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Meter, Popover, PopoverContent, PopoverTrigger, ScopeDestination, ScopeSegment, ScopeSwitcher, Toast, ToastClose, ToastProvider, ToastTitle, ToastViewport, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../../packages/kiso-react/dist/index.js';
import '../../packages/kiso-react/dist/styles.css';
const q = new URLSearchParams(location.search);
Object.assign(document.documentElement.dataset, { theme: q.get('theme') || 'dark', accent: 'violet' });
const data = Array.from({ length: 60 }, (_, index) => ({ timestamp: 1000 + index * 1000, values: { a: 20 + (index % 10) * 5, b: 10 + (index % 7) * 3 } }));
const series = [{ key: 'a', label: 'User', slot: 1 }, { key: 'b', label: 'System', slot: 2 }];
if (q.get('mode') === 'hydrate') {
  window.hydrationErrors = [];
  window.ssrTableRowsBeforeHydrate = document.querySelectorAll('.chart-values tbody tr').length;
  hydrateRoot(
    document.getElementById('root'),
    h('main', { className: 'page', style: { maxWidth: 'none' } },
      h(Chart, { label: 'CPU (%)', data, series, min: 0, max: 100, layout: 'compact', legend: 'inline' })),
    { onRecoverableError: err => window.hydrationErrors.push(err?.message || String(err)) },
  );
} else {
  const fixedHeight = q.get('fixedHeight') ? Number(q.get('fixedHeight')) : undefined;
  const localStyle = q.get('localStyle');
  const htmlSplit = q.get('htmlSplit') === '1';
  const propSplit = q.get('propSplit') === '1';
  const dynamic = q.get('dynamic') === '1';
  const strict = q.get('strict') === '1';
  const initialSeriesCount = q.get('seriesCount') ? Number(q.get('seriesCount')) : 3;
  const widthBox = q.get('widthBox') === '1';
  const tall = q.get('tall') === '1';
  const stacked = q.get('stacked') === '1';
  const rtl = q.get('rtl') === '1';
  const aria = q.get('aria') === '1';
  const refs = q.get('refs') === '1';
  const controls = q.get('controls') === '1';
  const wrapped = q.get('wrapped') === '1';
  const layersMode = q.get('layers') === '1';
  const rawParentMode = q.get('rawParent') === '1';
  const stopCaptureMode = q.get('stopCapture') === '1';
  const lateHostMode = q.get('lateHost') === '1';
  const tabInterop = q.get('tabInterop') === '1';
  let portalHost = document.getElementById('portal-root');
  if (!portalHost && (controls || stacked || (layersMode && !lateHostMode))) {
    portalHost = document.createElement('div');
    portalHost.id = 'portal-root';
    document.body.insertBefore(portalHost, document.body.firstChild);
  }
  if (htmlSplit) document.documentElement.dataset.chartLayout = 'split';
  if (rtl) document.documentElement.dir = 'rtl';
  const baseData = dynamic
    ? Array.from({ length: 60 }, (_, index) => ({ timestamp: 1000 + index * 1000, values: { a: 20 + (index % 10) * 5, b: 10 + (index % 7) * 3, c: 5 + (index % 5) * 2 } }))
    : data;
  const allSeries = dynamic
    ? [{ key: 'a', label: 'User', slot: 1 }, { key: 'b', label: 'System', slot: 2 }, { key: 'c', label: 'Idle', slot: 3 }]
    : series;
  const chart = (label, override = {}) => h(Chart, { label, data: baseData, series: allSeries, min: 0, max: 100, syncId: 'fixture',
    ...(localStyle || htmlSplit ? {} : propSplit ? { layout: 'split', legend: 'inline' } : { layout: 'compact', legend: 'inline' }), ...override });
  function ForceRawDemo() {
    const [open, setOpen] = useState(false);
    const inputRef = useRef(null);
    useEffect(() => {
      window.setForceRawOpen = setOpen;
      return () => { if (window.setForceRawOpen === setOpen) delete window.setForceRawOpen; };
    }, []);
    useLayoutEffect(() => {
      if (open && window.forceRawFocusMode === 'layout') inputRef.current?.focus();
    }, [open]);
    useEffect(() => {
      if (open && window.forceRawFocusMode === 'effect') inputRef.current?.focus();
    }, [open]);
    return h(RadixDialog.Root, { modal: false, open, onOpenChange: setOpen },
      h(RadixDialog.Trigger, { type: 'button', 'data-force-raw-trigger': '' }, 'Open force raw'),
      h(RadixDialog.Portal, { container: portalHost, forceMount: true },
        h(RadixDialog.Content, {
          forceMount: true,
          'data-force-raw': '',
          className: 'kiso-react-dialog marked',
          style: { zIndex: 60, display: open ? undefined : 'none' },
          onOpenAutoFocus: e => e.preventDefault(),
          onFocusOutside: e => e.preventDefault(),
          onEscapeKeyDown: e => {
            window.lastForceEscapeTrusted = e.isTrusted;
            if (window.cancelForceEscape && e.isTrusted) e.preventDefault();
          },
          onPointerDownOutside: event => {
            if (!open || event.detail?.originalEvent?.target?.closest?.('[data-force-raw-trigger]')) {
              event.preventDefault();
            }
          },
        },
          h(RadixDialog.Title, null, 'Force raw'),
          h(RadixDialog.Description, null, 'Force raw description'),
          h('input', { type: 'text', 'aria-label': 'Force raw input', ref: inputRef }),
          h('button', { type: 'button', onClick: () => { window.layerCounts.forceRaw++; } }, 'Force raw action'),
          h(RadixDialog.Close, { type: 'button' }, 'Close force raw'))));
  }
  function Fixture() {
    const [layout, setLayout] = useState();
    const [chartState, setChartState] = useState({ seriesCount: initialSeriesCount, showHeadline: true });
    const [showPanel, setShowPanel] = useState(true);
    const [secondOpen, setSecondOpen] = useState(false);
    const [toastOpen, setToastOpen] = useState(true);
    const [lateToastOpen, setLateToastOpen] = useState(false);
    const [lateBgKind, setLateBgKind] = useState(null);
    window.dashboardLayout = layout;
    window.setChartFixtureState = patch => setChartState(prev => ({ ...prev, ...patch }));
    window.openLateToast = () => setLateToastOpen(true);
    window.showLateBgWidgets = kind => setLateBgKind(kind);
    const cpuOverride = {
      ...(fixedHeight ? { height: fixedHeight } : {}),
      ...(dynamic ? {
        series: allSeries.slice(0, chartState.seriesCount),
        headline: chartState.showHeadline ? 'Peak load: 45% across active cores in window.' : undefined,
      } : {}),
    };
    let cpu = chart('CPU (%)', cpuOverride);
    if (widthBox) cpu = h('div', { id: 'width-box', style: { width: 'var(--probe-w, 100%)' } }, cpu);
    if (localStyle === 'inline') cpu = h('div', { style: { '--chart-line': 'curved', '--chart-layout': 'split' } }, cpu);
    if (localStyle === 'class') cpu = h('div', { className: 'custom-chart-theme' }, cpu);
    const scroller = h('div', { 'data-scroller': '', tabIndex: 0, style: { width: 280, height: 90, maxWidth: '100%', overflow: 'auto' } },
      controls && h('div', {
        'data-wheel-cancel': '',
        ref: node => {
          if (!node) return;
          const stop = e => e.preventDefault();
          node.addEventListener('wheel', stop, { passive: false });
          return () => node.removeEventListener('wheel', stop);
        },
        style: { height: 60 },
      }, 'Wheel canceled'),
      h('div', { style: { width: 1000, height: 300 } }, 'Wide'));
    const innerDialog = h(Dialog, { modal: false },
      h(DialogTrigger, null, 'Open inner'),
      h(DialogContent, null,
        h(DialogTitle, null, 'Inner'),
        h(DialogDescription, null, 'Inner description'),
        h('input', { 'aria-label': 'Inner text', defaultValue: 'hello' }),
        h('textarea', { 'aria-label': 'Inner notes', defaultValue: 'line1\nline2' }),
        h('select', { 'aria-label': 'Native pick', defaultValue: 'a' },
          h('option', { value: 'a' }, 'Alpha'),
          h('option', { value: 'b' }, 'Beta')),
        h('div', { 'data-inner-scroller': '', tabIndex: 0, style: { height: 90, overflow: 'auto' } },
          h('div', { style: { height: 500 } }, 'Inner scrollable content')),
        h(DialogClose, null, 'Close inner')));
    const makeControls = (prefix, initialRange, editableRows) => h('div', { 'data-controls': prefix },
      h('label', null, h('input', { 'aria-label': `${prefix} agree`, type: 'checkbox' }), 'Agree'),
      h('label', null, h('input', { 'aria-label': `${prefix} mode A`, type: 'radio', name: `${prefix}-r`, defaultChecked: true }), 'Mode A'),
      h('label', null, h('input', { 'aria-label': `${prefix} mode B`, type: 'radio', name: `${prefix}-r` }), 'Mode B'),
      h('input', { type: 'button', value: `${prefix} native button` }),
      h('input', { 'aria-label': `${prefix} level`, type: 'range', min: '0', max: '100', step: '1', defaultValue: String(initialRange), style: { width: 240 } }),
      h('input', { 'aria-label': `${prefix} text`, type: 'text', defaultValue: 'abc' }),
      h('input', { 'aria-label': `${prefix} date`, type: 'date', defaultValue: '2026-12-10' }),
      h('div', { 'aria-label': `${prefix} editable`, contentEditable: 'true', suppressContentEditableWarning: true, tabIndex: 0 },
        ...Array.from({ length: editableRows }, (_, idx) => h('div', { key: idx }, `Row ${idx}`))));
    const popoverDemo = h(Popover, null,
      h(PopoverTrigger, null, 'Open popover'),
      h(PopoverContent, null, h('div', null, 'Popover body')));
    const stickyPopoverDemo = h(Popover, null,
      h(PopoverTrigger, null, 'Open sticky popover'),
      h(PopoverContent, {
        'data-sticky-popover': '',
        onPointerDownOutside: event => {
          window.stickyPopoverOutsideCalls++;
          const orig = event.detail?.originalEvent;
          if (orig) {
            window.lastStickyOutsideMeta = {
              pointerType: orig.pointerType,
              shiftKey: orig.shiftKey,
              capsLock: typeof orig.getModifierState === 'function' ? orig.getModifierState('CapsLock') : false,
              numLock: typeof orig.getModifierState === 'function' ? orig.getModifierState('NumLock') : false,
              clientX: Math.round(orig.clientX),
              clientY: Math.round(orig.clientY),
              movementX: orig.movementX,
              movementY: orig.movementY,
              button: orig.button,
              pressure: orig.pressure,
              tangentialPressure: orig.tangentialPressure,
              tiltX: orig.tiltX,
              tiltY: orig.tiltY,
              altitudeAngle: orig.altitudeAngle,
              azimuthAngle: orig.azimuthAngle,
              twist: orig.twist,
            };
          }
          if (orig?.pointerType === 'mouse' || orig?.pointerType === 'pen') event.preventDefault();
        },
      }, h('div', null, 'Sticky popover body')));
    const stickyMenuDemo = h(DropdownMenu, { modal: false },
      h(DropdownMenuTrigger, null, 'Open sticky menu'),
      h(DropdownMenuContent, {
        'data-sticky-menu': '',
        onPointerDownOutside: event => {
          window.stickyMenuOutsideCalls++;
          event.preventDefault();
        },
      }, h(DropdownMenuItem, null, 'Keep open')));
    const portaledDialogDemo = h(RadixDialog.Root, null,
      h(RadixDialog.Trigger, { type: 'button' }, 'Open portaled dialog'),
      h(RadixDialog.Portal, { container: portalHost },
        h(RadixDialog.Overlay, { 'data-slot': 'dialog-overlay', className: 'kiso-react-overlay', style: { zIndex: 60 } }),
        h(RadixDialog.Content, {
          'data-slot': 'dialog-content',
          'data-portaled-dialog': '',
          className: 'kiso-react-dialog marked',
          style: { zIndex: 60 },
        },
          h(RadixDialog.Title, { className: 't-h3' }, 'Portaled'),
          h(RadixDialog.Description, { className: 'muted' }, 'Portaled description'),
          h('button', { type: 'button', 'data-portaled-action': '', onClick: () => { window.portaledActionClicks++; } }, 'Run portaled action'),
          controls && h(Popover, null,
            h(PopoverTrigger, { type: 'button' }, 'Open grandchild popover'),
            h(PopoverContent, { 'data-grandchild-popover': '' }, h('div', null, 'Grandchild popover body'))),
          h(RadixDialog.Close, { type: 'button' }, 'Close portaled'))));
    const portaledModelessDemo = h(RadixDialog.Root, { modal: false },
      h(RadixDialog.Trigger, { type: 'button' }, 'Open portaled modeless'),
      h(RadixDialog.Portal, { container: portalHost },
        h(RadixDialog.Content, {
          'data-slot': 'dialog-content',
          'data-portaled-modeless': '',
          className: 'kiso-react-dialog marked',
          style: { zIndex: 60 },
          onOpenAutoFocus: event => event.preventDefault(),
          onCloseAutoFocus: event => event.preventDefault(),
          onFocusOutside: event => event.preventDefault(),
        },
          h(RadixDialog.Title, { className: 't-h3' }, 'Portaled modeless'),
          h(RadixDialog.Description, { className: 'muted' }, 'Portaled modeless description'),
          h(RadixDialog.Close, { type: 'button' }, 'Close portaled modeless'))));
    const alertDialogDemo = h(AlertDialog, null,
      h(AlertDialogTrigger, { type: 'button' }, 'Open alert dialog'),
      h(AlertDialogContent, null,
        h(AlertDialogTitle, null, 'Confirm action'),
        h(AlertDialogDescription, null, 'Alert description'),
        h(AlertDialogCancel, null, 'Cancel alert'),
        h(AlertDialogAction, null, 'Confirm alert')));
    const comboboxDemo = h(Combobox, {
      'aria-label': 'Panel combobox',
      options: [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }, { value: 'g', label: 'Gamma' }],
    });
    const cpuBody = tall
      ? h('div', null, cpu, h('a', { href: '#top' }, 'Jump top'), scroller, controls && makeControls('Tall', 50, 60), controls && popoverDemo, controls && stickyPopoverDemo, controls && stickyMenuDemo, controls && portaledDialogDemo, controls && portaledModelessDemo, controls && alertDialogDemo, controls && comboboxDemo, controls && h('div', { style: { height: 1200 } }, 'Tall panel body'), innerDialog)
      : wrapped ? h('div', { 'data-wrapped-body': '' }, cpu, h('div', { 'data-sibling': '', style: { height: 48 } }, 'Sibling footer'))
        : rtl ? h('div', null, cpu, scroller)
          : cpu;
    const richCompactEditable = h('div', { 'aria-label': 'Compact rich editable', contentEditable: 'true', suppressContentEditableWarning: true, tabIndex: 0 },
      h('div', null, 'Alpha'),
      h('div', null, 'End ', h('span', { contentEditable: false }, 'CHIP')),
      h('div', { hidden: true }, 'Secret'));
    const edgeEditables = h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 } },
      h('div', { 'aria-label': 'Compact visibility editable', contentEditable: 'true', suppressContentEditableWarning: true, tabIndex: 0 },
        h('div', null, 'First row.'),
        h('div', { style: { visibility: 'hidden' } }, h('span', { style: { visibility: 'visible' } }, 'Visible last row.'))),
      h('div', { 'aria-label': 'Compact empty inline editable', contentEditable: 'true', suppressContentEditableWarning: true, tabIndex: 0 },
        'Visible text', h('span', null)),
      h('div', { 'aria-label': 'Compact ws editable', contentEditable: 'true', suppressContentEditableWarning: true, tabIndex: 0 },
        h('p', { style: { margin: 0 } }, 'Alpha'), ' ', h('p', { style: { margin: 0 } }, 'Beta'), ' '),
      h('div', { 'aria-label': 'Compact svg editable', contentEditable: 'true', suppressContentEditableWarning: true, tabIndex: 0 },
        'Icon ', h('svg', { width: 10, height: 10 }, h('path', { d: 'M0 0h10v10z' }))),
      h('div', { 'aria-label': 'Compact island editable', contentEditable: 'true', suppressContentEditableWarning: true, tabIndex: 0 },
        'Start ', h('span', { contentEditable: false }, h('input', { 'aria-label': 'Island input', defaultValue: 'x', style: { width: 60 } })), ' End'),
      h('div', { 'aria-label': 'Compact edge controls editable', contentEditable: 'true', suppressContentEditableWarning: true, tabIndex: 0 },
        'Head ',
        h('select', { 'aria-label': 'Embedded select', defaultValue: 'a' }, h('option', { value: 'a' }, 'Alpha'), h('option', { value: 'b' }, 'Beta')),
        h('textarea', { 'aria-label': 'Embedded textarea', defaultValue: 'area', rows: 1 }),
        h('canvas', { width: 12, height: 12 }, 'Fallback')),
      h('div', { 'aria-label': 'Compact block br editable', contentEditable: 'true', suppressContentEditableWarning: true, tabIndex: 0 },
        h('div', null, 'foo'),
        h('br')));
    const memoryBody = controls ? h('div', null, makeControls('Compact', 30, 3), richCompactEditable, edgeEditables) : chart('Memory (%)');
    const panelRef = refs ? node => {
      if (!node) return;
      window.panelRefEvents = window.panelRefEvents || { mounts: 0, cleanups: 0 };
      window.panelRefEvents.mounts++;
      return () => { window.panelRefEvents.cleanups++; };
    } : undefined;
    if (layersMode) {
      const [st, setSt] = useState({
        m1: false,
        nm1: false,
        globalModal: false,
        globalModeless: false,
        globalPopover: false,
        forceRaw: false,
        keepKiso: false,
        preForceRaw: false,
        lateHostOpen: false,
      });
      const [lateHostEl, setLateHostEl] = useState(null);
      const patch = (key, val) => setSt(prev => ({ ...prev, [key]: val }));
      window.setLayerFlag = patch;
      window.attachLatePortalHost = () => {
        let host = document.getElementById('late-portal-host');
        if (!host) {
          host = document.createElement('div');
          host.id = 'late-portal-host';
          const bg = document.createElement('button');
          bg.type = 'button';
          bg.textContent = 'Late host bg';
          host.append(bg);
          document.body.append(host);
          setLateHostEl(host);
        }
        return host;
      };
      window.layerCounts = window.layerCounts ?? {
        dragCaptures: 0,
        portaledAction: 0,
        forceRaw: 0,
        preForceRaw: 0,
        lateHostAction: 0,
        globalModal: 0,
        globalModeless: 0,
        globalPopover: 0,
        keepKiso: 0,
      };
      const confirmModal = h(AlertDialog, null,
        h(AlertDialogTrigger, { type: 'button' }, 'Open confirm'),
        h(AlertDialogContent, { 'data-confirm-modal': '', style: { zIndex: 80 } },
          h(AlertDialogTitle, null, 'Confirm action'),
          h(AlertDialogDescription, null, 'Confirm description'),
          h(AlertDialogCancel, null, 'Cancel confirm'),
          h(AlertDialogAction, null, 'Do confirm')));
      const portaledLayer = h(RadixDialog.Root, null,
        h(RadixDialog.Trigger, { type: 'button' }, 'Open portaled child'),
        h(RadixDialog.Portal, { container: portalHost ?? undefined },
          h(RadixDialog.Overlay, { className: 'kiso-react-overlay', style: { zIndex: 60 } }),
          h(RadixDialog.Content, { className: 'kiso-react-dialog marked', style: { zIndex: 60 } },
            h(RadixDialog.Title, null, 'Raw child'),
            h(RadixDialog.Description, null, 'Raw child description'),
            h('button', { type: 'button', onClick: () => { window.layerCounts.portaledAction++; } }, 'Raw action'),
            confirmModal,
            h(RadixDialog.Close, { type: 'button' }, 'Close raw child'))));
      const bodyPop = h(Popover, null,
        h(PopoverTrigger, { type: 'button' }, 'Open body popover'),
        h(PopoverContent, { 'data-body-pop': '', 'aria-label': 'Body popover' },
          h('div', null, 'Body popover'),
          confirmModal));
      const scrollerBox = name => h('div', { 'data-layer-scroller': name, style: { height: 70, overflow: 'auto' } }, h('div', { style: { height: 400 } }, 'tall'));
      const gridNode = h(DashboardGrid, { 'aria-label': 'Metrics' },
        h(DashboardPanel, { id: 'cpu', title: 'CPU (%)', size: 12, expandable: true },
          h('div', null, portaledLayer, bodyPop, !lateHostMode && h(ForceRawDemo), h('div', { style: { height: 300 } }, 'spacer'))));
      let tree = gridNode;
      if (rawParentMode) {
        tree = h(RadixDialog.Root, null,
          h(RadixDialog.Trigger, { type: 'button' }, 'Open raw parent'),
          h(RadixDialog.Portal, { container: portalHost },
            h(RadixDialog.Overlay, { className: 'kiso-react-overlay' }),
            h(RadixDialog.Content, { className: 'kiso-react-dialog marked' },
              h(RadixDialog.Title, null, 'Parent'),
              h(RadixDialog.Description, null, 'Parent description'),
              gridNode,
              h(RadixDialog.Close, { type: 'button' }, 'Close parent'))));
      }
      return h('main', {
        'data-panel-ready': '',
        className: 'page',
        style: { maxWidth: 'none' },
        onDragExitCapture: event => {
          window.layerCounts.dragCaptures++;
          if (stopCaptureMode) event.stopPropagation();
        },
      },
      h('style', null, '@keyframes kisoKeep { from { opacity: 1; } to { opacity: 0.99; } } .kiso-keep-closed[data-state="closed"] { animation: kisoKeep 60s; pointer-events: none; visibility: hidden; }'),
      h('button', { type: 'button', onClick: () => patch('m1', true) }, 'Open M1'),
      h('button', { type: 'button', onClick: () => patch('nm1', true) }, 'Open NM1'),
      h('button', { type: 'button', onClick: () => patch('keepKiso', true) }, 'Open keep Kiso'),
      tree,
      h(Dialog, { open: st.m1, onOpenChange: v => patch('m1', v) },
        h(DialogContent, null,
          h(DialogTitle, null, 'M1 modal'),
          h(DialogDescription, null, 'Lower modal'),
          h(DialogClose, { type: 'button' }, 'Close M1'))),
      h(Dialog, { modal: false, open: st.nm1, onOpenChange: v => patch('nm1', v) },
        h(DialogContent, { onOpenAutoFocus: e => e.preventDefault(), onFocusOutside: e => e.preventDefault() },
          h(DialogTitle, null, 'NM1 non-modal'),
          h(DialogDescription, null, 'Lower non-modal'),
          h(DialogClose, { type: 'button' }, 'Close NM1'))),
      h(Dialog, { modal: false, open: st.keepKiso, onOpenChange: v => patch('keepKiso', v) },
        h(DialogContent, { className: 'kiso-keep-closed', style: { zIndex: 70 }, onOpenAutoFocus: e => e.preventDefault(), onCloseAutoFocus: e => e.preventDefault() },
          h(DialogTitle, null, 'Keep Kiso'),
          h(DialogDescription, null, 'Reopened Kiso dialog'),
          h('button', { type: 'button', onClick: () => { window.layerCounts.keepKiso++; } }, 'Keep Kiso action'),
          h(DialogClose, { type: 'button' }, 'Close keep Kiso'))),
      h(RadixDialog.Root, { open: st.globalModal, onOpenChange: v => patch('globalModal', v) },
        h(RadixDialog.Portal, null,
          h(RadixDialog.Overlay, { className: 'kiso-react-overlay', style: { zIndex: 70 } }),
          h(RadixDialog.Content, { className: 'kiso-react-dialog marked', style: { zIndex: 70 } },
            h(RadixDialog.Title, null, 'Global raw modal'),
            h(RadixDialog.Description, null, 'Global modal description'),
            h('button', { type: 'button', onClick: () => { window.layerCounts.globalModal++; } }, 'Global modal action'),
            scrollerBox('globalModal'),
            h(RadixDialog.Close, { type: 'button' }, 'Close global modal')))),
      h(RadixDialog.Root, { modal: false, open: st.globalModeless, onOpenChange: v => patch('globalModeless', v) },
        h(RadixDialog.Portal, null,
          h(RadixDialog.Content, { className: 'kiso-react-dialog marked', style: { zIndex: 70 }, onOpenAutoFocus: e => e.preventDefault() },
            h(RadixDialog.Title, null, 'Global raw modeless'),
            h(RadixDialog.Description, null, 'Global modeless description'),
            h('button', { type: 'button', onClick: () => { window.layerCounts.globalModeless++; } }, 'Global modeless action'),
            scrollerBox('globalModeless'),
            h(RadixDialog.Close, { type: 'button' }, 'Close global modeless')))),
      h(RadixPopover.Root, { open: st.globalPopover, onOpenChange: v => patch('globalPopover', v) },
        h(RadixPopover.Anchor, { style: { position: 'fixed', top: 180, left: 260 } }),
        h(RadixPopover.Portal, null,
          h(RadixPopover.Content, { 'aria-label': 'Global raw popover', style: { background: '#222', color: '#fff', padding: 12, zIndex: 70 }, onOpenAutoFocus: e => e.preventDefault() },
            h('button', { type: 'button', onClick: () => { window.layerCounts.globalPopover++; } }, 'Global popover action'),
            scrollerBox('globalPopover')))),
      !lateHostMode && h(RadixDialog.Root, { modal: false, open: st.preForceRaw, onOpenChange: v => patch('preForceRaw', v) },
        h(RadixDialog.Portal, { container: portalHost ?? undefined, forceMount: true },
          h(RadixDialog.Content, {
            forceMount: true,
            'data-pre-force-raw': '',
            className: 'kiso-react-dialog marked',
            style: { zIndex: 60, display: st.preForceRaw ? undefined : 'none' },
            onOpenAutoFocus: e => e.preventDefault(),
            onFocusOutside: e => e.preventDefault(),
            onPointerDownOutside: event => {
              if (!st.preForceRaw || event.detail?.originalEvent?.target?.closest?.('[data-pre-force-raw]')) {
                event.preventDefault();
              }
            },
          },
            h(RadixDialog.Title, null, 'Pre force raw'),
            h(RadixDialog.Description, null, 'Pre force description'),
            h('button', { type: 'button', onClick: () => { window.layerCounts.preForceRaw++; } }, 'Pre force action'),
            h(RadixDialog.Close, { type: 'button' }, 'Close pre force raw')))),
      lateHostMode && lateHostEl && h(RadixDialog.Root, { modal: false, open: st.lateHostOpen, onOpenChange: v => patch('lateHostOpen', v) },
        h(RadixDialog.Portal, { container: lateHostEl },
          h(RadixDialog.Content, {
            'data-late-host-dlg': '',
            className: 'kiso-react-dialog marked',
            style: { zIndex: 60 },
            onOpenAutoFocus: e => e.preventDefault(),
            onFocusOutside: e => e.preventDefault(),
          },
            h(RadixDialog.Title, null, 'Late host modeless'),
            h(RadixDialog.Description, null, 'Late host description'),
            h('button', { type: 'button', onClick: () => { window.layerCounts.lateHostAction++; } }, 'Late host action'),
            h(RadixDialog.Close, { type: 'button' }, 'Close late host')))));
    }
    if (tabInterop) {
      const [org, setOrg] = useState('acme');
      const [project, setProject] = useState('checkout');
      const [showPanelTextarea, setShowPanelTextarea] = useState(false);
      const [showStaticMenubar, setShowStaticMenubar] = useState(false);
      const [showTrailingRadios, setShowTrailingRadios] = useState(false);
      const [singleSiblingOpen, setSingleSiblingOpen] = useState(false);
      const [rawSingleOpen, setRawSingleOpen] = useState(false);
      const [singleAreaDialogOpen, setSingleAreaDialogOpen] = useState(false);
      window.setShowPanelTextarea = setShowPanelTextarea;
      window.setShowStaticMenubar = setShowStaticMenubar;
      window.setShowTrailingRadios = setShowTrailingRadios;
      window.setSingleSiblingOpen = setSingleSiblingOpen;
      window.setRawSingleOpen = setRawSingleOpen;
      window.setSingleAreaDialogOpen = setSingleAreaDialogOpen;
      return h('main', { 'data-panel-ready': '', className: 'page', style: { maxWidth: 'none' } },
        h(DashboardGrid, { 'aria-label': 'Metrics' },
          h(DashboardPanel, { id: 'cpu', title: 'CPU (%)', size: 12, expandable: true },
            h('div', null,
              h(TooltipProvider, { delayDuration: 0 },
                h(Tooltip, null,
                  h(TooltipTrigger, { asChild: true }, h('button', { type: 'button' }, 'Panel tooltip trigger')),
                  h(TooltipContent, { 'aria-label': 'Panel info tooltip' }, 'Real open tooltip content'))),
              h(ScopeSwitcher, { 'aria-label': 'Workspace scope' },
                h(ScopeSegment, {
                  level: 'Organization',
                  value: org,
                  options: [{ value: 'acme', label: 'Acme' }, { value: 'umbrella', label: 'Umbrella' }],
                  onValueChange: setOrg,
                  destinations: h(ScopeDestination, { href: '#org-settings' }, 'Org settings'),
                }),
                h(ScopeSegment, {
                  level: 'Project',
                  value: project,
                  options: [{ value: 'checkout', label: 'Checkout' }, { value: 'billing', label: 'Billing' }],
                  onValueChange: setProject,
                  destinations: h(ScopeDestination, { href: '#project-settings' }, 'Project settings'),
                })),
              h('button', { id: 'after-scope-btn', type: 'button' }, 'After scope'),
              h(AlertDialog, null,
                h(AlertDialogTrigger, { type: 'button' }, 'Open interop alert'),
                h(AlertDialogContent, { style: { zIndex: 80 } },
                  h(AlertDialogTitle, null, 'Interop alert'),
                  h(AlertDialogDescription, null, 'Alert textarea test'),
                  h(AlertDialogCancel, null, 'Cancel interop alert'),
                  h('textarea', {
                    'aria-label': 'Alert custom tab textarea',
                    rows: 1,
                    onKeyDown: e => {
                      if (e.key === 'Tab') {
                        if (window.__cancelAlertTab) e.preventDefault();
                        if (window.__stopAlertTab) e.stopPropagation();
                      }
                    },
                  }))),
              h(Popover, null,
                h(PopoverTrigger, { type: 'button' }, 'Open interop popover'),
                h(PopoverContent, { 'data-interop-popover': '', 'aria-label': 'Interop popover' },
                  h('button', { type: 'button' }, 'Interop pop first'),
                  h('button', { type: 'button' }, 'Interop pop last'))),
              h(Popover, null,
                h(PopoverTrigger, { type: 'button' }, 'Open sticky interop popover'),
                h(PopoverContent, {
                  'data-sticky-interop-popover': '',
                  'aria-label': 'Sticky interop popover',
                  onFocusOutside: e => e.preventDefault(),
                },
                  h('button', { type: 'button' }, 'Sticky pop first'),
                  h('button', {
                    type: 'button',
                    onKeyDown: e => {
                      if (e.key === 'Tab' && window.__cancelStickyPopTab) e.preventDefault();
                    },
                  }, 'Sticky pop last'))),
              h(Popover, null,
                h(PopoverTrigger, { type: 'button' }, 'Open single textarea popover'),
                h(PopoverContent, {
                  'data-single-area-popover': '',
                  'aria-label': 'Single textarea popover',
                  onFocusOutside: e => e.preventDefault(),
                },
                  h('textarea', {
                    'aria-label': 'Single popover textarea',
                    rows: 1,
                    onKeyDown: e => {
                      if (e.key === 'Tab' && window.__cancelSingleAreaPopTab) e.preventDefault();
                    },
                  }))),
              showPanelTextarea && h('textarea', {
                'aria-label': 'Panel custom tab textarea',
                rows: 1,
                onKeyDown: e => {
                  if (e.key === 'Tab') {
                    if (window.__cancelPanelTab) e.preventDefault();
                    if (window.__stopPanelTab) e.stopPropagation();
                  }
                },
              }),
              showStaticMenubar && h('div', { role: 'menubar', 'aria-label': 'Static panel actions' },
                h('button', { type: 'button', role: 'menuitem' }, 'Static menu action')),
              showTrailingRadios && h('fieldset', { 'data-trailing-radios': '' },
                h('legend', null, 'Trailing mode'),
                h('input', { type: 'radio', name: 'trailing-mode', value: 'a', defaultChecked: true, 'aria-label': 'Trailing radio A' }),
                h('input', { type: 'radio', name: 'trailing-mode', value: 'b', 'aria-label': 'Trailing radio B' }))))),
        h(Dialog, { modal: false, open: singleSiblingOpen, onOpenChange: setSingleSiblingOpen },
          h(DialogContent, {
            'data-single-sibling': '',
            style: { zIndex: 70 },
            onOpenAutoFocus: e => e.preventDefault(),
            onFocusOutside: e => e.preventDefault(),
          },
            h(DialogTitle, null, 'Single sibling'),
            h(DialogDescription, null, 'One button sibling'),
            h('button', {
              type: 'button',
              onKeyDown: e => {
                if (e.key === 'Tab') {
                  if (window.__cancelSingleDialogTab) e.preventDefault();
                  if (window.__stopSingleDialogTab) e.stopPropagation();
                }
              },
            }, 'Single sibling action'))),
        h(RadixDialog.Root, { modal: false, open: rawSingleOpen, onOpenChange: setRawSingleOpen },
          h(RadixDialog.Portal, null,
            h(RadixDialog.Content, {
              'data-raw-single-sibling': '',
              className: 'kiso-react-dialog marked',
              style: { zIndex: 70 },
              onOpenAutoFocus: e => e.preventDefault(),
              onFocusOutside: e => e.preventDefault(),
            },
              h(RadixDialog.Title, null, 'Raw single sibling'),
              h(RadixDialog.Description, null, 'Raw one button sibling'),
              h('button', {
                type: 'button',
                onKeyDown: e => {
                  if (e.key === 'Tab' && window.__cancelRawSingleTab) e.preventDefault();
                },
              }, 'Raw single action')))),
        h(Dialog, { modal: false, open: singleAreaDialogOpen, onOpenChange: setSingleAreaDialogOpen },
          h(DialogContent, {
            'data-single-area-dialog': '',
            style: { zIndex: 70 },
            onOpenAutoFocus: e => e.preventDefault(),
            onFocusOutside: e => e.preventDefault(),
          },
            h(DialogTitle, null, 'Single textarea dialog'),
            h(DialogDescription, null, 'One textarea sibling'),
            h('textarea', {
              'aria-label': 'Single dialog textarea',
              rows: 1,
              onKeyDown: e => {
                if (e.key === 'Tab' && window.__cancelSingleAreaDialogTab) e.preventDefault();
              },
            }))));
    }
    if (stacked) {
      return h('main', { 'data-panel-ready': '', className: 'page', style: { maxWidth: 'none' } },
        h(Dialog, null,
          h(DialogTrigger, null, 'Open parent'),
          h(DialogContent, null,
            h(DialogTitle, null, 'Parent'),
            h(DialogDescription, null, 'Parent description'),
            h(DashboardGrid, { 'aria-label': 'Metrics' },
              h(DashboardPanel, { id: 'cpu', title: 'CPU (%)', size: 12, expandable: true },
                h('div', null,
                  h('button', null, 'Panel action'),
                  portaledDialogDemo,
                  h('div', { style: { height: 1200 } }, 'Stacked body spacer')))),
            h(DialogClose, null, 'Close parent'))));
    }
    if (controls) {
      window.highZClicks = window.highZClicks ?? 0;
      window.highZPointerDowns = window.highZPointerDowns ?? 0;
      window.stickyPopoverOutsideCalls = window.stickyPopoverOutsideCalls ?? 0;
      window.stickyMenuOutsideCalls = window.stickyMenuOutsideCalls ?? 0;
      window.portaledActionClicks = window.portaledActionClicks ?? 0;
      window.highZLinkEvents = window.highZLinkEvents ?? { pointerdown: 0, click: 0, auxclick: 0, contextmenu: 0 };
      window.lateBgEvents = window.lateBgEvents ?? {
        listbox: { pointerdown: 0, click: 0 },
        menu: { pointerdown: 0, click: 0 },
        fakeDialog: { pointerdown: 0, click: 0 },
        autoButton: { pointerdown: 0, click: 0 },
      };
    }
    const pageContent = h('main', { id: 'top', className: 'page', style: { maxWidth: 'none' } },
      localStyle === 'class' && h('style', null, '.custom-chart-theme { --chart-line: stepped; --chart-fill: dots; --chart-layout: compact; --chart-legend: inline; }'),
      tall && h('div', { style: { height: 400 } }, 'Above fold spacer'),
      controls && h('button', {
        type: 'button',
        style: { position: 'fixed', top: 12, left: 64, zIndex: 100 },
        onPointerDown: () => { window.highZPointerDowns++; },
        onClick: () => { window.highZClicks++; },
      }, 'High z outside'),
      controls && h('a', {
        href: '#high-z-link-target',
        target: '_blank',
        rel: 'noreferrer',
        style: { position: 'fixed', top: 12, left: 220, zIndex: 100 },
        onPointerDown: () => { window.highZLinkEvents.pointerdown++; },
        onClick: () => { window.highZLinkEvents.click++; },
        onAuxClick: () => { window.highZLinkEvents.auxclick++; },
        onContextMenu: () => { window.highZLinkEvents.contextmenu++; },
      }, 'High z link'),
      controls && lateBgKind === 'listbox' && h('div', {
        role: 'listbox',
        'data-state': 'open',
        'aria-label': 'Late background results',
        style: { position: 'fixed', top: 12, left: 400, zIndex: 100, background: 'white', color: 'black', padding: 4 },
      }, h('div', {
        role: 'option',
        'aria-selected': 'false',
        'data-bg-listbox-item': '',
        onPointerDown: () => { window.lateBgEvents.listbox.pointerdown++; },
        onClick: () => { window.lateBgEvents.listbox.click++; },
      }, 'Late results')),
      controls && lateBgKind === 'menu' && h('div', {
        role: 'menu',
        'data-state': 'open',
        'aria-label': 'Late background menu',
        style: { position: 'fixed', top: 12, left: 540, zIndex: 100, background: 'white', color: 'black', padding: 4 },
      }, h('div', {
        role: 'menuitem',
        'data-bg-menu-item': '',
        onPointerDown: () => { window.lateBgEvents.menu.pointerdown++; },
        onClick: () => { window.lateBgEvents.menu.click++; },
      }, 'Late menu item')),
      controls && lateBgKind === 'fake-dialog' && h('button', {
        type: 'button',
        role: 'dialog',
        'data-state': 'open',
        'data-fake-bg-dialog': '',
        style: { position: 'fixed', top: 12, left: 680, zIndex: 100, pointerEvents: 'auto' },
        onPointerDown: () => { window.lateBgEvents.fakeDialog.pointerdown++; },
        onClick: () => { window.lateBgEvents.fakeDialog.click++; },
      }, 'Fake bg dialog'),
      controls && lateBgKind === 'auto-button' && h('button', {
        type: 'button',
        'data-state': 'open',
        'data-auto-bg-button': '',
        style: { position: 'fixed', top: 12, left: 680, zIndex: 100, pointerEvents: 'auto' },
        onPointerDown: () => { window.lateBgEvents.autoButton.pointerdown++; },
        onClick: () => { window.lateBgEvents.autoButton.click++; },
      }, 'Auto bg button'),
      h('input', { 'aria-label': 'Filter' }),
      h('button', { type: 'button' }, 'Outside'),
      aria && h('button', { onClick: () => setSecondOpen(true) }, 'Open second'),
      (aria || refs) && h('button', { onClick: () => setShowPanel(false) }, 'Unmount panel'),
      showPanel && h(DashboardGrid, { 'aria-label': 'Metrics', onLayoutChange: setLayout },
        h(DashboardPanel, { id: 'cpu', title: 'CPU (%)', size: 8, min: 4, expandable: true, ref: panelRef }, cpuBody),
        h(DashboardPanel, { id: 'memory', title: 'Memory (%)', size: 4, min: 3, expandable: true }, memoryBody),
        h(DashboardPanel, { id: 'connections', title: 'Connections', size: 12, newRow: true }, h(Meter, { label: 'Connections', value: 64, max: 100 }))),
      aria && h(Dialog, { open: secondOpen, onOpenChange: setSecondOpen },
        h(DialogContent, null,
          h(DialogTitle, null, 'Second'),
          h(DialogDescription, null, 'Second description'),
          h(DialogClose, null, 'Close second'))),
      tall && h('div', { style: { height: 2000 } }, 'Tall spacer'));
    return controls
      ? h(ToastProvider, null,
          pageContent,
          h(Toast, { open: toastOpen, onOpenChange: setToastOpen, duration: 60000 },
            h(ToastTitle, null, 'Live alert'),
            h(ToastClose, null, 'Dismiss toast')),
          h(Toast, { open: lateToastOpen, onOpenChange: setLateToastOpen, duration: 60000 },
            h(ToastTitle, null, 'Late alert'),
            h(ToastClose, null, 'Dismiss late toast')),
          h(ToastViewport, null))
      : pageContent;
  }
  const app = h(Fixture);
  createRoot(document.getElementById('root')).render(strict ? h(StrictMode, null, app) : app);
}
