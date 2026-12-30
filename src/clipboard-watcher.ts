import type { History } from './history.ts';
import { textItem } from './item.ts';

/** The parts of the desktop's clipboard that we use. Tests swap in a fake one. */
export interface Clipboard {
  /** Calls onCopy after every copy. Returns a function that stops it. */
  watch(onCopy: () => void): () => void;
  /** Whether a password manager asked for the current copy not to be saved. */
  isSecret(): boolean;
  /** Gives null when the copy has no text, such as an image. */
  readText(): Promise<string | null>;
}

export class ClipboardWatcher {
  private readonly clipboard: Clipboard;
  private readonly history: History;
  private stopWatching = () => {};
  private copyCount = 0;
  private lastSecret: string | null = null;

  constructor(clipboard: Clipboard, history: History) {
    this.clipboard = clipboard;
    this.history = history;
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
    const isSecret = this.clipboard.isSecret();

    const text = await this.clipboard.readText();
    if (isSecret) {
      this.lastSecret = text;
      return;
    }

    // GNOME can answer out of order, so skip this one if something newer was copied.
    if (thisCopy !== this.copyCount) return;
    if (text === null) return;
    // When a password manager closes, GNOME offers its last copy again, unmarked.
    if (text === this.lastSecret) return;

    this.history.add(textItem(text));
  }
}
