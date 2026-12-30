import Clutter from 'gi://Clutter';
import St from 'gi://St';
import { ensureActorVisibleInScrollView } from 'resource:///org/gnome/shell/misc/animationUtils.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import type { History } from './history.ts';
import type { Item } from './item.ts';
import { itemLabel } from './item-label.ts';
import { createThumbnail } from './thumbnail.ts';

/** The icon in the top bar and the list that opens below it. */
export class HistoryMenu {
  private readonly history: History;
  private readonly onChoose: (item: Item) => void;
  private readonly button = new PanelMenu.Button(0.5, 'Clipboard History');
  private readonly menu = this.button.menu as PopupMenu.PopupMenu;
  private readonly list = new PopupMenu.PopupMenuSection();
  private readonly scrollView = new St.ScrollView({ style_class: 'clipboard-history-list' });

  /** Calls onChoose once the popup has closed. */
  constructor(history: History, onChoose: (item: Item) => void) {
    this.history = history;
    this.onChoose = onChoose;
    this.button.add_child(
      new St.Icon({ icon_name: 'edit-paste-symbolic', style_class: 'system-status-icon' }),
    );
    this.addScrollableList();
    this.menu.connect('open-state-changed', (_menu, isOpen) => {
      if (isOpen) this.showItems();
      return undefined;
    });
    Main.panel.addToStatusArea('clipboard-history', this.button);
  }

  toggle(): void {
    this.menu.toggle();
    // Select the first row, so the arrow keys work straight away.
    if (this.menu.isOpen) this.menu.actor.navigate_focus(null, St.DirectionType.TAB_FORWARD, false);
  }

  destroy(): void {
    this.button.destroy();
  }

  private showItems(): void {
    this.list.removeAll();

    const items = this.history.items();
    if (items.length === 0) {
      this.list.addMenuItem(new PopupMenu.PopupMenuItem('Nothing copied yet', { reactive: false }));
    }
    for (const item of items) {
      const row = new PopupMenu.PopupMenuItem(itemLabel(item));
      if (item.kind === 'image') row.insert_child_below(createThumbnail(item), row.label);
      row.connect('activate', () => {
        this.menu.close(); // First, so that the app is in front again.
        this.onChoose(item);
      });
      row.connect('key-focus-in', () => ensureActorVisibleInScrollView(this.scrollView, row));
      ignorePointerUntilItMoves(row);
      this.list.addMenuItem(row);
    }
  }

  private addScrollableList(): void {
    this.scrollView.set_child(this.list.actor as St.BoxLayout);

    // A menu only accepts menu parts, so the scroll view goes inside one.
    const section = new PopupMenu.PopupMenuSection();
    section.actor.add_child(this.scrollView);
    this.menu.addMenuItem(section);
  }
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
