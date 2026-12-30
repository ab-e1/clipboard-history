import Clutter from 'gi://Clutter';
import St from 'gi://St';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import type { Item } from './item.ts';
import { itemLabel } from './item-label.ts';
import { createThumbnail } from './thumbnail.ts';

export type RowActions = {
  choose: () => void;
  togglePin: () => void;
  remove: () => void;
};

/** One item in the list, with its preview and its pin and remove buttons. */
export function createRow(item: Item, isPinned: boolean, actions: RowActions): PopupMenu.PopupMenuItem {
  const row = new PopupMenu.PopupMenuItem(itemLabel(item));
  row.label.x_expand = true; // Pushes the buttons to the right.
  if (item.kind === 'image') row.insert_child_below(createThumbnail(item), row.label);

  const pin = createButton('view-pin-symbolic', isPinned ? 'Unpin' : 'Pin', actions.togglePin);
  if (isPinned) pin.add_style_class_name('pinned');
  row.add_child(pin);
  row.add_child(createButton('user-trash-symbolic', 'Remove', actions.remove));

  row.connect('activate', actions.choose);
  row.connect('key-press-event', (_row, event) => handleKey(event, actions));
  ignorePointerUntilItMoves(row);
  return row;
}

function createButton(iconName: string, name: string, onClick: () => void): St.Button {
  const button = new St.Button({
    style_class: 'clipboard-history-button',
    child: new St.Icon({ icon_name: iconName, icon_size: 16 }),
    accessible_name: name,
    y_align: Clutter.ActorAlign.CENTER,
  });
  button.connect('clicked', onClick);
  return button;
}

function handleKey(event: Clutter.Event, actions: RowActions): boolean {
  const key = event.get_key_symbol();
  const isCtrlHeld = (event.get_state() & Clutter.ModifierType.CONTROL_MASK) !== 0;

  if (key === Clutter.KEY_Delete) {
    actions.remove();
    return Clutter.EVENT_STOP;
  }
  if (key === Clutter.KEY_p && isCtrlHeld) {
    actions.togglePin();
    return Clutter.EVENT_STOP;
  }
  return Clutter.EVENT_PROPAGATE;
}

/** Without this, a pointer resting where the list opens would select the row below it. */
function ignorePointerUntilItMoves(row: PopupMenu.PopupMenuItem): void {
  row.track_hover = false;
  row.connect('motion-event', () => {
    row.track_hover = true;
    row.sync_hover();
    return Clutter.EVENT_PROPAGATE;
  });
}
