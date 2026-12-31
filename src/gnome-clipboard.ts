import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';

import type { Clipboard, Image, OnCopy } from './clipboard-watcher.ts';
import type { Item } from './item.ts';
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
  watch(onCopy: OnCopy): () => void {
    const selection = Shell.Global.get().display.get_selection();

    const connection = selection.connect('owner-changed', (_selection, type, source) => {
      if (type !== COPY_SELECTION) return;

      onCopy({ keptByGnome: source instanceof Meta.SelectionSourceMemory });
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

  async readImage(): Promise<Image | null> {
    const types = St.Clipboard.get_default().get_mimetypes(COPY_CLIPBOARD);
    const images = types.filter((type) => type.startsWith('image/'));
    if (images.length === 0) return null;

    // Apps often offer the same picture in several formats. PNG loses no quality.
    const mimeType = images.includes('image/png') ? 'image/png' : images[0]!;
    return { mimeType, bytes: await this.readBytes(mimeType) };
  }

  write(item: Item): void {
    const clipboard = St.Clipboard.get_default();
    if (item.kind === 'text') {
      clipboard.set_text(COPY_CLIPBOARD, item.text);
    } else {
      clipboard.set_content(COPY_CLIPBOARD, item.mimeType, new GLib.Bytes(item.bytes));
    }
  }

  private async readSourcePage(): Promise<string> {
    return new TextDecoder().decode(await this.readBytes(SOURCE_PAGE_TYPE));
  }

  /** Gives no bytes when the app that made the copy has just closed. */
  private readBytes(type: string): Promise<Uint8Array> {
    return new Promise((resolve) => {
      St.Clipboard.get_default().get_content(COPY_CLIPBOARD, type, (_clipboard, bytes) => {
        resolve((bytes as GLib.Bytes | null)?.toArray() ?? new Uint8Array());
      });
    });
  }
}
