import { expect, test } from 'bun:test';

import { ClipboardWatcher, type Clipboard } from '../src/clipboard-watcher.ts';
import { History } from '../src/history.ts';
import { textItem } from '../src/item.ts';

/** Stands in for the real clipboard, so a test can "copy" something itself. */
class FakeClipboard implements Clipboard {
  private text: string | null = null;
  private onCopy = () => {};
  private nextAnswer = Promise.resolve();

  watch(onCopy: () => void) {
    this.onCopy = onCopy;
    return () => {
      this.onCopy = () => {};
    };
  }

  async readText() {
    const text = this.text;
    const answer = this.nextAnswer;
    this.nextAnswer = Promise.resolve();

    await answer;
    return text;
  }

  /** Makes the next readText wait. Returns a function that lets it answer. */
  holdNextAnswer() {
    const { promise, resolve } = Promise.withResolvers<void>();
    this.nextAnswer = promise;

    return async () => {
      resolve();
      await Bun.sleep(0);
    };
  }

  async copy(text: string | null) {
    this.text = text;
    this.onCopy();
    await Bun.sleep(0); // Lets the watcher finish reading.
  }
}

test('adds copied text to the history', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  new ClipboardWatcher(clipboard, history).start();

  await clipboard.copy('first');
  await clipboard.copy('second');

  expect(history.items()).toEqual([textItem('second'), textItem('first')]);
});

test('ignores a copy that has no text', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  new ClipboardWatcher(clipboard, history).start();

  await clipboard.copy(null);

  expect(history.items()).toEqual([]);
});

test('stops adding copies once it is stopped', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  const watcher = new ClipboardWatcher(clipboard, history);
  watcher.start();
  await clipboard.copy('before');

  watcher.stop();
  await clipboard.copy('after');

  expect(history.items()).toEqual([textItem('before')]);
});

test('ignores a late answer about an older copy', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  new ClipboardWatcher(clipboard, history).start();
  const answerNow = clipboard.holdNextAnswer();

  await clipboard.copy('older');
  await clipboard.copy('newer');
  await answerNow();

  expect(history.items()).toEqual([textItem('newer')]);
});
