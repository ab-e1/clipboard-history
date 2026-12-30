import { expect, test } from 'bun:test';

import { ClipboardWatcher, type Clipboard } from '../src/clipboard-watcher.ts';
import { History } from '../src/history.ts';
import { textItem } from '../src/item.ts';

/** Stands in for the real clipboard, so a test can "copy" something itself. */
class FakeClipboard implements Clipboard {
  private text: string | null = null;
  private secret = false;
  private onCopy = () => {};
  private nextAnswer = Promise.resolve();
  private nextSecretCheck = Promise.resolve();

  watch(onCopy: () => void) {
    this.onCopy = onCopy;
    return () => {
      this.onCopy = () => {};
    };
  }

  async isSecret() {
    const secret = this.secret;
    const answer = this.nextSecretCheck;
    this.nextSecretCheck = Promise.resolve();

    await answer;
    return secret;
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

  /** The same, for the next isSecret. */
  holdNextSecretCheck() {
    const { promise, resolve } = Promise.withResolvers<void>();
    this.nextSecretCheck = promise;

    return async () => {
      resolve();
      await Bun.sleep(0);
    };
  }

  async copy(text: string | null, { secret = false } = {}) {
    this.text = text;
    this.secret = secret;
    this.onCopy();
    await Bun.sleep(0); // Lets the watcher finish reading.
  }

  copySecret(text: string) {
    return this.copy(text, { secret: true });
  }
}

function createWatcher(clipboard: Clipboard, history: History) {
  const fingerprint = (text: string) => String(Bun.hash(text));
  return new ClipboardWatcher(clipboard, history, fingerprint);
}

test('adds copied text to the history', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  createWatcher(clipboard, history).start();

  await clipboard.copy('first');
  await clipboard.copy('second');

  expect(history.items()).toEqual([textItem('second'), textItem('first')]);
});

test('ignores a copy that has no text', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  createWatcher(clipboard, history).start();

  await clipboard.copy(null);

  expect(history.items()).toEqual([]);
});

test('stops adding copies once it is stopped', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  const watcher = createWatcher(clipboard, history);
  watcher.start();
  await clipboard.copy('before');

  watcher.stop();
  await clipboard.copy('after');

  expect(history.items()).toEqual([textItem('before')]);
});

test('ignores a late answer about an older copy', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  createWatcher(clipboard, history).start();
  const answerNow = clipboard.holdNextAnswer();

  await clipboard.copy('older');
  await clipboard.copy('newer');
  await answerNow();

  expect(history.items()).toEqual([textItem('newer')]);
});

test('ignores a copy that is marked as secret', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  createWatcher(clipboard, history).start();

  await clipboard.copySecret('password');

  expect(history.items()).toEqual([]);
});

test('ignores a late answer when a secret was copied in the meantime', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  createWatcher(clipboard, history).start();
  const answerNow = clipboard.holdNextAnswer();

  await clipboard.copy('older');
  await clipboard.copySecret('password');
  await answerNow();

  expect(history.items()).toEqual([]);
});

test('ignores a secret that comes back without its mark', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  createWatcher(clipboard, history).start();

  await clipboard.copySecret('password');
  await clipboard.copy('password');
  await clipboard.copy('something else');

  expect(history.items()).toEqual([textItem('something else')]);
});

test('does not keep the text of a secret', async () => {
  const clipboard = new FakeClipboard();
  const watcher = createWatcher(clipboard, new History());
  watcher.start();

  await clipboard.copySecret('password');
  await clipboard.copy('something else');

  expect(Bun.inspect(watcher)).not.toContain('password');
});

test('keeps a normal copy made while it is still checking for a secret', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  createWatcher(clipboard, history).start();
  const answerNow = clipboard.holdNextSecretCheck();

  await clipboard.copySecret('password');
  await clipboard.copy('normal');
  await answerNow();
  await clipboard.copy('password');

  expect(history.items()).toEqual([textItem('normal')]);
});
