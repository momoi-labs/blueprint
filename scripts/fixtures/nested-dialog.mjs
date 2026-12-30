import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as Kiso from '@momoi-labs/kiso-react';

const fields = Array.from({ length: 4 }, (_, index) => h('p', { key: index }, `Route detail ${index + 1}.`));

const child = (kind, name, extra = null) => {
  const Close = kind === 'AlertDialog' ? Kiso.AlertDialogCancel : Kiso[`${kind}Close`];
  return h(Kiso[kind], null,
    h(Kiso[`${kind}Trigger`], { asChild: true }, h(Kiso.Button, null, `Open ${name}`)),
    h(Kiso[`${kind}Content`], null,
      h(Kiso[`${kind}Header`], null,
        h(Kiso[`${kind}Title`], null, name),
        h(Kiso[`${kind}Description`], null, 'Compare the fingerprint before you trust it.'),
      ),
      extra ? h(Kiso.DialogBody, null, extra) : null,
      h(Kiso[`${kind}Footer`], null,
        h(Close, { asChild: true }, h(Kiso.Button, null, `Cancel ${name}`)),
      ),
    ),
  );
};

function SiblingStack() {
  const [parentOpen, setParentOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  return h('div', { className: 'row' },
    h(Kiso.Dialog, { open: parentOpen, onOpenChange: setParentOpen },
      h(Kiso.DialogTrigger, { asChild: true }, h(Kiso.Button, null, 'Open sibling parent')),
      h(Kiso.DialogContent, null,
        h(Kiso.DialogHeader, null,
          h(Kiso.DialogTitle, null, 'Sibling parent'),
          h(Kiso.DialogDescription, null, 'Triggers a sibling confirmation dialog.'),
        ),
        h(Kiso.DialogBody, null,
          h(Kiso.Button, { variant: 'destructive', onClick: () => setConfirmOpen(true) }, 'Open sibling alert'),
        ),
        h(Kiso.DialogFooter, null, h(Kiso.DialogClose, { asChild: true }, h(Kiso.Button, null, 'Close sibling parent'))),
      ),
    ),
    h(Kiso.AlertDialog, { open: confirmOpen, onOpenChange: setConfirmOpen },
      h(Kiso.AlertDialogContent, null,
        h(Kiso.AlertDialogHeader, null,
          h(Kiso.AlertDialogTitle, null, 'Sibling alert'),
          h(Kiso.AlertDialogDescription, null, 'Rendered beside the parent Dialog root.'),
        ),
        h(Kiso.AlertDialogFooter, null,
          h(Kiso.AlertDialogCancel, null, 'Cancel sibling alert'),
        ),
      ),
    ),
  );
}

createRoot(document.getElementById('root')).render(h('main', { className: 'stack' },
  h(Kiso.Dialog, null,
    h(Kiso.DialogTrigger, { asChild: true }, h(Kiso.Button, null, 'Open single dialog')),
    h(Kiso.DialogContent, null,
      h(Kiso.DialogHeader, null,
        h(Kiso.DialogTitle, null, 'Single dialog'),
        h(Kiso.DialogDescription, null, 'A hostname and path, and what they do.'),
      ),
      h(Kiso.DialogFooter, null, h(Kiso.DialogClose, { asChild: true }, h(Kiso.Button, null, 'Cancel single'))),
    ),
  ),
  h(Kiso.Dialog, null,
    h(Kiso.DialogTrigger, { asChild: true }, h(Kiso.Button, null, 'Open parent dialog')),
    h(Kiso.DialogContent, null,
      h(Kiso.DialogHeader, null,
        h(Kiso.DialogTitle, null, 'Parent dialog'),
        h(Kiso.DialogDescription, null, 'A hostname and path, and what they do.'),
      ),
      h(Kiso.DialogBody, null,
        ...fields,
        child('Dialog', 'child dialog', child('AlertDialog', 'grandchild alert')),
        child('AlertDialog', 'child alert'),
      ),
      h(Kiso.DialogFooter, null, h(Kiso.DialogClose, { asChild: true }, h(Kiso.Button, null, 'Cancel parent'))),
    ),
  ),
  h(SiblingStack),
  h(Kiso.Drawer, null,
    h(Kiso.DrawerTrigger, { asChild: true }, h(Kiso.Button, null, 'Open drawer parent')),
    h(Kiso.DrawerContent, { placement: 'side' },
      h(Kiso.DrawerHeader, null,
        h(Kiso.DrawerTitle, null, 'Drawer parent'),
        h(Kiso.DrawerDescription, null, 'Anchored to the viewport edge.'),
      ),
      h(Kiso.DrawerBody, null, child('AlertDialog', 'drawer alert')),
      h(Kiso.DrawerFooter, null, h(Kiso.DrawerClose, { asChild: true }, h(Kiso.Button, null, 'Close drawer'))),
    ),
  ),
));
