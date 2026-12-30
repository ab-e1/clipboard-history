import type { History } from './history.ts';
import { textItem } from './item.ts';

/** The parts of the desktop's clipboard that we use. Tests swap in a fake one. */
export interface Clipboard {
  /** Calls onCopy after every copy. Returns a function that stops it. */
  watch(onCopy: () => void): () => void;
  /** Gives null when the copy has no text, such as an image. */
  readText(): Promise<string | null>;
}

export class ClipboardWatcher {
  private readonly clipboard: Clipboard;
  private readonly history: History;
  private stopWatching = () => {};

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
    const text = await this.clipboard.readText();
    if (text === null) return;

    this.history.add(textItem(text));
  }
}
