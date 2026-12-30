import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';

import { ClipboardWatcher } from './clipboard-watcher.ts';
import { GnomeClipboard } from './gnome-clipboard.ts';
import { History } from './history.ts';

// GNOME disables extensions while the screen is locked. The history lives
// outside the class so that it is still here after unlocking.
const history = new History();
const watcher = new ClipboardWatcher(new GnomeClipboard(), history);

export default class ClipboardHistoryExtension extends Extension {
  enable(): void {
    watcher.start();
  }

  disable(): void {
    watcher.stop();
  }
}
