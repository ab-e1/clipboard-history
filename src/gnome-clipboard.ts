import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';

import type { Clipboard } from './clipboard-watcher.ts';

// GNOME has a second clipboard for text you only select. We want the Ctrl+C one.
const COPY_CLIPBOARD = St.ClipboardType.CLIPBOARD;
const COPY_SELECTION = Meta.SelectionType.SELECTION_CLIPBOARD;

// Password managers add this type to a copy that should not be saved.
const SECRET_TYPE = 'x-kde-passwordManagerHint';

/** The real clipboard. It only works inside GNOME, so it is not in the unit tests. */
export class GnomeClipboard implements Clipboard {
  watch(onCopy: () => void): () => void {
    const selection = Shell.Global.get().display.get_selection();

    const connection = selection.connect('owner-changed', (_selection, type) => {
      if (type === COPY_SELECTION) onCopy();
    });

    return () => selection.disconnect(connection);
  }

  isSecret(): boolean {
    return St.Clipboard.get_default().get_mimetypes(COPY_CLIPBOARD).includes(SECRET_TYPE);
  }

  readText(): Promise<string | null> {
    return new Promise((resolve) => {
      St.Clipboard.get_default().get_text(COPY_CLIPBOARD, (_clipboard, text) => resolve(text));
    });
  }
}
