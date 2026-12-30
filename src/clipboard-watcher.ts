import type { History } from './history.ts';
import { textItem } from './item.ts';

/** The parts of the desktop's clipboard that we use. Tests swap in a fake one. */
export interface Clipboard {
  /** Calls onCopy after every copy. Returns a function that stops it. */
  watch(onCopy: () => void): () => void;
  /** Whether the current copy came from a password manager. */
  isSecret(): Promise<boolean>;
  /** Gives null when the copy has no text, such as an image. */
  readText(): Promise<string | null>;
}

/** Turns a text into a short code. The same text always gives the same code. */
export type Fingerprint = (text: string) => string;

export class ClipboardWatcher {
  private readonly clipboard: Clipboard;
  private readonly history: History;
  private readonly fingerprint: Fingerprint;
  private stopWatching = () => {};
  private copyCount = 0;
  private lastSecret = ''; // Only its fingerprint, never the text.

  constructor(clipboard: Clipboard, history: History, fingerprint: Fingerprint) {
    this.clipboard = clipboard;
    this.history = history;
    this.fingerprint = fingerprint;
  }

  start(): void {
    this.stopWatching = this.clipboard.watch(() => this.record());
  }

  stop(): void {
    this.stopWatching();
  }

  private async record(): Promise<void> {
    this.copyCount += 1;
    const thisCopy = this.copyCount;
    // Ask both at once, so that both answers are about the same copy.
    const [isSecret, text] = await Promise.all([
      this.clipboard.isSecret(),
      this.clipboard.readText(),
    ]);
    if (text === null) return;
    if (isSecret) {
      this.lastSecret = this.fingerprint(text);
      return;
    }

    // GNOME can answer out of order, so skip this one if something newer was copied.
    if (thisCopy !== this.copyCount) return;
    // When a password manager closes, GNOME offers its last copy again, unmarked.
    if (this.fingerprint(text) === this.lastSecret) return;

    this.history.add(textItem(text));
  }
}
