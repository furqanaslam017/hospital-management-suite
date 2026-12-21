import React, { useState } from 'react';
import { Command, CommandList, CommandItem, CommandShortcut } from '@/components/ui/command';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

export const Guidelines = (_: { isUrdu: boolean }) => {
  type Shortcut = { id: string; action: string; keys: string[]; module: string; desc: string };

  const [shortcuts] = useState<Shortcut[]>([
    { id: 'pos_focus_search', keys: ['/'], action: 'POS: Focus search', module: 'pos', desc: 'Search medicine in POS quickly.' },
    { id: 'pos_checkout', keys: ['Ctrl', 'Enter'], action: 'POS: Process payment', module: 'pos', desc: 'Process the current cart payment.' },
    { id: 'pos_clear', keys: ['Ctrl', 'Shift', 'C'], action: 'POS: Clear cart', module: 'pos', desc: 'Clear all items from the cart.' },
    { id: 'pos_nav_up', keys: ['Arrow Up'], action: 'POS: Select previous cart item', module: 'pos', desc: 'Move selection up in cart list.' },
    { id: 'pos_nav_down', keys: ['Arrow Down'], action: 'POS: Select next cart item', module: 'pos', desc: 'Move selection down in cart list.' },
    { id: 'pos_inc', keys: ['+'], action: 'POS: Increase selected item qty', module: 'pos', desc: 'Increase quantity of selected cart item.' },
    { id: 'pos_dec', keys: ['-'], action: 'POS: Decrease selected item qty', module: 'pos', desc: 'Decrease quantity of selected cart item.' },
    { id: 'pos_remove', keys: ['Delete'], action: 'POS: Remove selected item', module: 'pos', desc: 'Remove the highlighted cart item.' },
    { id: 'inv_focus_search', keys: ['/', 'Shift', 'F'], action: 'Inventory: Focus search', module: 'inventory', desc: 'Quickly focus the inventory search bar.' },
  ]);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Guidelines &amp; Shortcuts</CardTitle>
        <CardDescription>Keyboard navigation reference across POS and Inventory workflows.</CardDescription>
      </CardHeader>
      <CardContent>
        <h4 className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">Keyboard Shortcuts</h4>
        <Command className="border border-border rounded-md">
          <CommandList>
            {shortcuts.map((sc) => (
              <CommandItem key={sc.id} className="flex justify-between items-center py-2.5 px-3">
                <div>
                  <div className="text-sm font-medium text-foreground">{sc.action}</div>
                  <div className="text-xs text-muted-foreground">{sc.desc}</div>
                </div>
                <CommandShortcut>{sc.keys.join(' + ')}</CommandShortcut>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </CardContent>
    </Card>
  );
};
