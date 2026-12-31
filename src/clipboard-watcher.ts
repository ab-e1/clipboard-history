import type { History } from './history.ts';
import { imageItem, textItem, type Item } from './item.ts';

export type Image = {
  mimeType: string;
  bytes: Uint8Array;
};

/** keptByGnome: GNOME holds the copy itself, for example because its app has closed. */
export type OnCopy = (copy: { keptByGnome: boolean }) => void;

/** The parts of the desktop's clipboard that we use. Tests swap in a fake one. */
export interface Clipboard {
  /** Calls onCopy after every copy. Returns a function that stops it. */
  watch(onCopy: OnCopy): () => void;
  /** Whether the current copy came from a password manager. */
  isSecret(): Promise<boolean>;
  /** Gives null when the copy has no text, such as an image. */
  readText(): Promise<string | null>;
  /** Gives null when the copy has no image. */
  readImage(): Promise<Image | null>;
}

/** Turns text or bytes into a short code. The same content always gives the same code. */
export type Fingerprint = (content: string | Uint8Array) => string;

export class ClipboardWatcher {
  /** While paused, copies are not added to the history. */
  isPaused = false;

  private readonly clipboard: Clipboard;
  private readonly history: History;
  private readonly fingerprint: Fingerprint;
  private stopWatching = () => {};
  private copyCount = 0;
  // Only fingerprints, never the copies themselves.
  private lastSecret = '';
  private lastWhilePaused = '';

  constructor(clipboard: Clipboard, history: History, fingerprint: Fingerprint) {
    this.clipboard = clipboard;
    this.history = history;
    this.fingerprint = fingerprint;
  }

  start(): void {
    this.stopWatching = this.clipboard.watch(({ keptByGnome }) => this.record(keptByGnome));
  }

  stop(): void {
    this.stopWatching();
  }

  private async record(keptByGnome: boolean): Promise<void> {
    this.copyCount += 1;
    const thisCopy = this.copyCount;
    const wasPaused = this.isPaused;
    // Ask both at once, so that both answers are about the same copy.
    const [isSecret, text] = await Promise.all([
      this.clipboard.isSecret(),
      this.clipboard.readText(),
    ]);
    if (isSecret) {
      if (text !== null) this.lastSecret = this.fingerprint(text);
      return;
    }

    const item = text === null ? await this.readImage() : textItem(text);
    // GNOME can answer out of order, so skip this one if something newer was copied.
    if (thisCopy !== this.copyCount) return;
    if (item === null) return;
    if (wasPaused) {
      this.lastWhilePaused = this.fingerprint(item.id);
      return;
    }
    if (keptByGnome && this.fingerprint(item.id) === this.lastWhilePaused) return;
    // When a password manager closes, GNOME offers its last copy again, unmarked.
    if (text !== null && this.fingerprint(text) === this.lastSecret) return;

    this.history.add(item);
  }

  private async readImage(): Promise<Item | null> {
    const image = await this.clipboard.readImage();
    if (image === null || image.bytes.length === 0) return null;

    return imageItem({ ...image, checksum: this.fingerprint(image.bytes) });
  }
}
