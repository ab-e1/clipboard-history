import St from 'gi://St';
import { ensureActorVisibleInScrollView } from 'resource:///org/gnome/shell/misc/animationUtils.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import { createRow } from './history-row.ts';
import type { History } from './history.ts';
import type { Item } from './item.ts';

/** The icon in the top bar and the list that opens below it. */
export class HistoryMenu {
  private readonly history: History;
  private readonly onChoose: (item: Item) => void;
  private readonly button = new PanelMenu.Button(0.5, 'Clipboard History');
  private readonly menu = this.button.menu as PopupMenu.PopupMenu;
  private readonly list = new PopupMenu.PopupMenuSection();
  private rows: PopupMenu.PopupMenuItem[] = [];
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
    this.rows = items.map((item, index) => this.addRow(item, index));
  }

  private addRow(item: Item, index: number): PopupMenu.PopupMenuItem {
    const row = createRow(item, this.history.isPinned(item), {
      choose: () => {
        this.menu.close(); // First, so that the app is in front again.
        this.onChoose(item);
      },
      togglePin: () => {
        if (this.history.isPinned(item)) this.history.unpin(item);
        else this.history.pin(item);
        this.refresh(index);
      },
      remove: () => {
        this.history.remove(item);
        this.refresh(index);
      },
    });
    row.connect('key-focus-in', () => ensureActorVisibleInScrollView(this.scrollView, row));
    this.list.addMenuItem(row);
    return row;
  }

  /** Shows the changed list, with the selection still in the same place. */
  private refresh(selected: number): void {
    this.showItems();
    this.rows[Math.min(selected, this.rows.length - 1)]?.grab_key_focus();
  }

  private addScrollableList(): void {
    this.scrollView.set_child(this.list.actor as St.BoxLayout);

    // A menu only accepts menu parts, so the scroll view goes inside one.
    const section = new PopupMenu.PopupMenuSection();
    section.actor.add_child(this.scrollView);
    this.menu.addMenuItem(section);
  }
}
