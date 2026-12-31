import Clutter from 'gi://Clutter';
import St from 'gi://St';
import { ensureActorVisibleInScrollView } from 'resource:///org/gnome/shell/misc/animationUtils.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import type { ClipboardWatcher } from './clipboard-watcher.ts';
import { Footer } from './footer.ts';
import { createRow } from './history-row.ts';
import type { History } from './history.ts';
import type { Item } from './item.ts';
import { SearchBar } from './search-bar.ts';

/** Makes the first row look selected while the search box has the keyboard. */
const SELECTED = 'clipboard-history-selected';

/**
 * The icon in the top bar and the popup that opens below it.
 *
 * The search box has the keyboard when the popup opens. While it does, the first
 * row is the selected one, so Enter pastes it without leaving the search box.
 */
export class HistoryMenu {
  private readonly history: History;
  private readonly watcher: ClipboardWatcher;
  private readonly onChoose: (item: Item) => void;
  private readonly icon = new St.Icon({ style_class: 'system-status-icon' });
  private readonly button = new PanelMenu.Button(0.5, 'Clipboard History');
  private readonly menu = this.button.menu as PopupMenu.PopupMenu;
  private readonly searchBar = new SearchBar(() => this.showFromTop());
  private readonly list = new PopupMenu.PopupMenuSection();
  private readonly scrollView = new St.ScrollView({ style_class: 'clipboard-history-list' });
  private readonly footer = new Footer(() => this.togglePause(), () => this.clear());
  private items: Item[] = [];
  private rows: PopupMenu.PopupMenuItem[] = [];

  /** Calls onChoose once the popup has closed. */
  constructor(history: History, watcher: ClipboardWatcher, onChoose: (item: Item) => void) {
    this.history = history;
    this.watcher = watcher;
    this.onChoose = onChoose;
    this.button.add_child(this.icon);
    this.showPaused();
    this.addContent();

    const { input } = this.searchBar;
    input.connect('activate', () => this.choose(0));
    input.connect('key-press-event', (_input, event) => this.handleSearchKey(event));
    input.connect('key-focus-in', () => this.rows[0]?.add_style_class_name(SELECTED));
    input.connect('key-focus-out', () => this.rows[0]?.remove_style_class_name(SELECTED));

    Main.panel.addToStatusArea('clipboard-history', this.button);
    // The top bar moves the keyboard when a popup opens. Connecting after it was
    // added there makes us run second, so the search box keeps the keyboard.
    this.menu.connect('open-state-changed', (_menu, isOpen) => {
      if (isOpen) this.searchBar.reset();
      return undefined;
    });
  }

  toggle(): void {
    this.menu.toggle();
  }

  destroy(): void {
    this.button.destroy();
  }

  private showFromTop(): void {
    this.showItems();
    this.select(0);
    this.scrollView.vadjustment.set_value(0);
  }

  private showItems(): void {
    this.list.removeAll();

    this.items = this.history.search(this.searchBar.query, this.searchBar.filter);
    this.rows = this.items.map((item, index) => this.addRow(item, index));
    if (this.items.length === 0) {
      const message = this.history.items().length === 0 ? 'Nothing copied yet' : 'Nothing found';
      this.list.addMenuItem(new PopupMenu.PopupMenuItem(message, { reactive: false }));
    }
  }

  private addRow(item: Item, index: number): PopupMenu.PopupMenuItem {
    const row = createRow(item, this.history.isPinned(item), {
      choose: () => this.choose(index),
      togglePin: () => this.togglePin(index),
      remove: () => this.remove(index),
    });
    row.connect('key-press-event', (_row, event) => this.handleRowKey(event, index));
    row.connect('key-focus-in', () => ensureActorVisibleInScrollView(this.scrollView, row));
    this.list.addMenuItem(row);
    return row;
  }

  private select(index: number): void {
    const row = this.rows[Math.min(index, this.rows.length - 1)];
    if (row === undefined || row === this.rows[0]) {
      this.searchBar.focus();
      row?.add_style_class_name(SELECTED); // It may have had the keyboard already.
    } else {
      row.grab_key_focus();
    }
  }

  private choose(index: number): void {
    const item = this.items[index];
    if (item === undefined) return;

    this.menu.close(); // First, so that the app is in front again.
    this.onChoose(item);
  }

  private togglePin(index: number): void {
    const item = this.items[index];
    if (item === undefined) return;

    if (this.history.isPinned(item)) this.history.unpin(item);
    else this.history.pin(item);
    this.showItems();
    this.select(index);
  }

  private remove(index: number): void {
    const item = this.items[index];
    if (item === undefined) return;

    this.history.remove(item);
    this.showItems();
    this.select(index);
  }

  private togglePause(): void {
    this.watcher.isPaused = !this.watcher.isPaused;
    this.showPaused();
  }

  private showPaused(): void {
    const { isPaused } = this.watcher;
    this.icon.icon_name = isPaused ? 'media-playback-pause-symbolic' : 'edit-paste-symbolic';
    this.footer.showPaused(isPaused);
  }

  /** Pinned items stay. */
  private clear(): void {
    this.history.clearRecent();
    this.searchBar.reset();
  }

  private handleSearchKey(event: Clutter.Event): boolean {
    const key = event.get_key_symbol();
    if (key === Clutter.KEY_Down) {
      this.select(1);
      return Clutter.EVENT_STOP;
    }
    // With something typed, Delete belongs to the search text.
    if (key === Clutter.KEY_Delete && this.searchBar.query !== '') return Clutter.EVENT_PROPAGATE;

    return this.handleKey(event, 0);
  }

  private handleRowKey(event: Clutter.Event, index: number): boolean {
    if (this.handleKey(event, index)) return Clutter.EVENT_STOP;

    const character = event.get_key_unicode();
    const isPrintable = character > ' ' && character !== '\x7f';
    if (!isPrintable || isCtrlHeld(event)) return Clutter.EVENT_PROPAGATE;

    this.searchBar.type(character);
    return Clutter.EVENT_STOP;
  }

  /** The keys that work both in the search box and on a row. */
  private handleKey(event: Clutter.Event, index: number): boolean {
    switch (event.get_key_symbol()) {
      case Clutter.KEY_Tab:
        this.searchBar.switchTab(1);
        return Clutter.EVENT_STOP;
      case Clutter.KEY_ISO_Left_Tab: // Shift+Tab
        this.searchBar.switchTab(-1);
        return Clutter.EVENT_STOP;
      case Clutter.KEY_Delete:
        this.remove(index);
        return Clutter.EVENT_STOP;
      case Clutter.KEY_p:
        if (!isCtrlHeld(event)) return Clutter.EVENT_PROPAGATE;
        this.togglePin(index);
        return Clutter.EVENT_STOP;
      default:
        return Clutter.EVENT_PROPAGATE;
    }
  }

  private addContent(): void {
    this.scrollView.set_child(this.list.actor as St.BoxLayout);

    // A menu only accepts menu parts, so our own parts go inside one.
    const section = new PopupMenu.PopupMenuSection();
    section.actor.add_child(this.searchBar.actor);
    section.actor.add_child(this.scrollView);
    section.actor.add_child(this.footer.actor);
    this.menu.addMenuItem(section);
  }
}

function isCtrlHeld(event: Clutter.Event): boolean {
  return (event.get_state() & Clutter.ModifierType.CONTROL_MASK) !== 0;
}
