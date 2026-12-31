import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import { ClipboardWatcher } from './clipboard-watcher.ts';
import { fingerprint } from './fingerprint.ts';
import { GnomeClipboard } from './gnome-clipboard.ts';
import { HistoryMenu } from './history-menu.ts';
import { History } from './history.ts';
import { Paster } from './paster.ts';

const SHORTCUT = 'open-history'; // Its keys are set in static/schemas.

// GNOME disables extensions while the screen is locked. The history lives
// outside the class so that it is still here after unlocking.
const history = new History();
const clipboard = new GnomeClipboard();
const watcher = new ClipboardWatcher(clipboard, history, fingerprint);

export default class ClipboardHistoryExtension extends Extension {
  private menu: HistoryMenu | null = null;

  enable(): void {
    watcher.start();

    const paster = new Paster();
    this.menu = new HistoryMenu(history, watcher, (item) => {
      clipboard.write(item);
      paster.paste(item);
    });

    Main.wm.addKeybinding(
      SHORTCUT,
      this.getSettings(),
      Meta.KeyBindingFlags.IGNORE_AUTOREPEAT,
      Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW | Shell.ActionMode.POPUP,
      () => this.menu?.toggle(),
    );
  }

  disable(): void {
    Main.wm.removeKeybinding(SHORTCUT);
    this.menu?.destroy();
    this.menu = null;
    watcher.stop();
  }
}
