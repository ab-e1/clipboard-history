import type GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';

import type { Clipboard } from './clipboard-watcher.ts';
import { isPasswordExtension } from './password-extensions.ts';

// GNOME has a second clipboard for text you only select. We want the Ctrl+C one.
const COPY_CLIPBOARD = St.ClipboardType.CLIPBOARD;
const COPY_SELECTION = Meta.SelectionType.SELECTION_CLIPBOARD;

// Password managers add this type to a copy that should not be saved.
const SECRET_TYPE = 'x-kde-passwordManagerHint';
// Brave, Chrome and other Chromium browsers add the page that a copy came from.
const SOURCE_PAGE_TYPE = 'chromium/x-source-url';

/** The real clipboard. It only works inside GNOME, so it is not in the unit tests. */
export class GnomeClipboard implements Clipboard {
  watch(onCopy: () => void): () => void {
    const selection = Shell.Global.get().display.get_selection();

    const connection = selection.connect('owner-changed', (_selection, type) => {
      if (type === COPY_SELECTION) onCopy();
    });

    return () => selection.disconnect(connection);
  }

  async isSecret(): Promise<boolean> {
    const types = St.Clipboard.get_default().get_mimetypes(COPY_CLIPBOARD);
    if (types.includes(SECRET_TYPE)) return true;
    if (!types.includes(SOURCE_PAGE_TYPE)) return false;

    return isPasswordExtension(await this.readSourcePage());
  }

  readText(): Promise<string | null> {
    return new Promise((resolve) => {
      St.Clipboard.get_default().get_text(COPY_CLIPBOARD, (_clipboard, text) => resolve(text));
    });
  }

  private readSourcePage(): Promise<string> {
    return new Promise((resolve) => {
      St.Clipboard.get_default().get_content(COPY_CLIPBOARD, SOURCE_PAGE_TYPE, (_clipboard, bytes) => {
        // There are no bytes if the browser has just closed.
        resolve(new TextDecoder().decode((bytes as GLib.Bytes | null)?.toArray()));
      });
    });
  }
}
