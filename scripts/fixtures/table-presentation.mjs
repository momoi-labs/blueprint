import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Table, TableFrame, TableHeader, TableBody, TableRow, TableHead, TableCell, Button, RadioGroup, RadioGroupItem, Input } from '../../packages/kiso-react/dist/index.js';
import '../../packages/kiso-react/dist/styles.css';
const params = new URLSearchParams(location.search);
Object.assign(document.documentElement.dataset, {
  theme: params.get('theme') || 'light',
  borderStyle: params.get('border') || 'round',
  cornerMarks: params.get('marks') || 'brackets',
  ...(params.get('visualStyle') ? { visualStyle: params.get('visualStyle') } : {}),
  ...(params.get('accent') ? { accent: params.get('accent') } : {}),
  ...(params.get('neutral') ? { neutral: params.get('neutral') } : {}),
  ...(params.get('technicalText') ? { technicalText: params.get('technicalText') } : {}),
});
function Fixture() {
  const [expanded, setExpanded] = useState(false);
  const [selectedRow, setSelectedRow] = useState(params.has('selectEven') ? 1 : -1);
  const [filter, setFilter] = useState('all');
  const [seg, setSeg] = useState('running');
  const sortable = params.has('sortable');
  const head = (label, numeric) => sortable
    ? h('button', { type: 'button', className: 'th-sort' },
      h('span', { className: 'th-sort-label' }, label),
      h('svg', { className: 'icon th-sort-icon', width: 12, height: 12, viewBox: '0 0 12 12', 'aria-hidden': 'true' },
        h('path', { d: 'M3 4l3-3 3 3M3 8l3 3 3-3', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 })))
    : label;
  return h('main', { className: 'page' },
    params.has('filters') && h('div', { className: 'list-filters', id: 'toolbar-filters' },
      h('div', { className: 'input-group' }, h(Input, { id: 'search-input', type: 'search', placeholder: 'Filter workloads' })),
      h(RadioGroup, { id: 'seg-md', label: 'Status filter', variant: 'segmented', value: filter, onValueChange: setFilter },
        h(RadioGroupItem, { value: 'all', label: 'All' }),
        h(RadioGroupItem, { value: 'running', label: 'Running' }),
        h(RadioGroupItem, { value: 'failed', label: 'Failed' }),
      ),
      h('div', { className: 'segmented', id: 'seg-plain', role: 'tablist' },
        h('button', { type: 'button', role: 'tab', 'aria-selected': seg === 'running', onClick: () => setSeg('running') }, 'Running'),
        h('button', { type: 'button', role: 'tab', 'aria-selected': seg === 'stopped', onClick: () => setSeg('stopped') }, 'Stopped'),
      ),
      h(RadioGroup, { id: 'seg-xl', label: 'Large filter', variant: 'segmented', controlSize: 'xl', value: filter, onValueChange: setFilter },
        h(RadioGroupItem, { value: 'all', label: 'All' }),
        h(RadioGroupItem, { value: 'running', label: 'Running' }),
      ),
    ),
    ...['comfortable', 'compact', 'spacious'].map(density => h(TableFrame, {
      key: density, id: density, 'data-fill': 'false', frame: params.has('frameless') ? 'none' : 'default',
    },
      h(Table, { density, className: 'comparison-table', header: params.has('plain') ? 'plain' : 'tinted', 'aria-label': density },
        h(TableHeader, null, h(TableRow, null,
          h(TableHead, null, head('Parameter', false)),
          h(TableHead, { className: 'num', 'data-selected': params.has('selected') || undefined }, head('CPU', true)),
        )),
        h(TableBody, null,
          h(TableRow, { 'aria-selected': selectedRow === 0 ? 'true' : undefined, onClick: () => setSelectedRow(0) },
            h(TableCell, null, 'shared_buffers'), h(TableCell, { className: 'num' }, '512 MB')),
          h(TableRow, { 'aria-selected': selectedRow === 1 ? 'true' : undefined, onClick: () => setSelectedRow(1) },
            h(TableCell, null, h(Button, { size: 'sm', 'aria-expanded': expanded, 'aria-controls': `${density}-detail`, onClick: () => setExpanded(!expanded) }, 'work_mem')),
            h(TableCell, { className: 'num' }, '4 MB')),
          h(TableRow, { className: 'table-detail', id: `${density}-detail`, hidden: !expanded }, h(TableCell, { colSpan: 2 }, h('p', null, 'Memory per operation.'), h('a', { href: '#details' }, 'Read documentation'))),
        ),
      ),
      params.has('footer') && h('div', { className: 'table-footer' }, h('span', null, '2 workloads')),
    )),
  );
}
createRoot(document.getElementById('root')).render(h(Fixture));
