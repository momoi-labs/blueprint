import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '../dist/index.js';

test('Dialog, AlertDialog, and Drawer render cleanly under SSR with stack hooks', () => {
  const dialogHtml = render(
    h(Dialog, { open: false },
      h(DialogTrigger, { asChild: true }, h(Button, null, 'Open')),
      h(DialogContent, null,
        h(DialogHeader, null,
          h(DialogTitle, null, 'Sessions'),
          h(DialogDescription, null, 'Active devices'),
        ),
        h(DialogBody, null, 'Body'),
        h(DialogFooter, null, h(DialogClose, { asChild: true }, h(Button, null, 'Close'))),
      ),
    ),
  );
  assert.match(dialogHtml, /Open/);

  const alertHtml = render(
    h(AlertDialog, { open: false },
      h(AlertDialogTrigger, { asChild: true }, h(Button, null, 'Revoke')),
      h(AlertDialogContent, null,
        h(AlertDialogHeader, null,
          h(AlertDialogTitle, null, 'Revoke session?'),
          h(AlertDialogDescription, null, 'It needs a new pairing link.'),
        ),
        h(AlertDialogFooter, null,
          h(AlertDialogCancel, null, 'Cancel'),
          h(AlertDialogAction, { variant: 'destructive' }, 'Revoke'),
        ),
      ),
    ),
  );
  assert.match(alertHtml, /Revoke/);

  const drawerHtml = render(
    h(Drawer, { open: false },
      h(DrawerTrigger, { asChild: true }, h(Button, null, 'Details')),
      h(DrawerContent, { placement: 'side' },
        h(DrawerHeader, null,
          h(DrawerTitle, null, 'Session details'),
          h(DrawerDescription, null, 'Connection info'),
        ),
        h(DrawerBody, null, 'Details'),
        h(DrawerFooter, null, h(DrawerClose, { asChild: true }, h(Button, null, 'Close'))),
      ),
    ),
  );
  assert.match(drawerHtml, /Details/);
});

test('distributed styles define dialog, drawer, and nested stack transitions with reduced-motion guards', async () => {
  const reactCss = await readFile(new URL('../dist/styles.css', import.meta.url), 'utf8');
  assert.match(reactCss, /\.kiso-react-overlay\[data-nested\]\s*\{[^}]*background:\s*transparent/);
  assert.match(reactCss, /\.kiso-react-dialog\[data-nested-open\]/);
  assert.match(reactCss, /@keyframes kiso-dialog-in/);
  assert.match(reactCss, /@keyframes kiso-dialog-out/);
  assert.match(reactCss, /@keyframes kiso-drawer-in/);
  assert.match(reactCss, /@keyframes kiso-drawer-out/);
  assert.match(reactCss, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.kiso-react-dialog[\s\S]*animation:\s*none/);

  const baseCss = await readFile(new URL('../../../kiso/ui.css', import.meta.url), 'utf8');
  assert.match(baseCss, /\.overlay\[data-nested\]/);
  assert.match(baseCss, /\.dialog\[data-nested-open\]/);
  assert.match(baseCss, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.dialog[\s\S]*animation:\s*none/);
});
