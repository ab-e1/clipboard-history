import { expect, test } from 'bun:test';

import { ClipboardWatcher, type Clipboard, type Image, type OnCopy } from '../src/clipboard-watcher.ts';
import { History } from '../src/history.ts';
import { imageItem, textItem } from '../src/item.ts';

/** Stands in for the real clipboard, so a test can "copy" something itself. */
class FakeClipboard implements Clipboard {
  private text: string | null = null;
  private image: Image | null = null;
  private secret = false;
  private onCopy: OnCopy = () => {};
  private nextAnswer = Promise.resolve();
  private nextSecretCheck = Promise.resolve();

  watch(onCopy: OnCopy) {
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

  async readImage() {
    return this.image;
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

  async copy(text: string | null, { secret = false, image = null as Image | null } = {}) {
    this.text = text;
    this.image = image;
    this.secret = secret;
    this.onCopy({ keptByGnome: false });
    await Bun.sleep(0); // Lets the watcher finish reading.
  }

  /** GNOME then keeps the last copy, by copying it once more itself. */
  async closeApp() {
    this.onCopy({ keptByGnome: true });
    await Bun.sleep(0);
  }

  copySecret(text: string) {
    return this.copy(text, { secret: true });
  }
}

function createWatcher(clipboard: Clipboard, history: History) {
  return new ClipboardWatcher(clipboard, history, fingerprint);
}

function fingerprint(content: string | Uint8Array) {
  return String(Bun.hash(content));
}

function screenshot(...bytes: number[]): Image {
  return { mimeType: 'image/png', bytes: new Uint8Array(bytes) };
}

function screenshotItem(...bytes: number[]) {
  const image = screenshot(...bytes);
  return imageItem({ ...image, checksum: fingerprint(image.bytes) });
}

test('adds copied text to the history', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  createWatcher(clipboard, history).start();

  await clipboard.copy('first');
  await clipboard.copy('second');

  expect(history.items()).toEqual([textItem('second'), textItem('first')]);
});

test('ignores a copy that is neither text nor an image', async () => {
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

test('adds every copied image to the history', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  createWatcher(clipboard, history).start();

  await clipboard.copy(null, { image: screenshot(1) });
  await clipboard.copy(null, { image: screenshot(2) });
  await clipboard.copy('text');

  expect(history.items()).toEqual([textItem('text'), screenshotItem(2), screenshotItem(1)]);
});

test('ignores an image that arrived empty', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  createWatcher(clipboard, history).start();

  await clipboard.copy(null, { image: screenshot() });

  expect(history.items()).toEqual([]);
});

test('keeps the text when a copy has both text and a picture of it', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  createWatcher(clipboard, history).start();

  await clipboard.copy('spreadsheet cell', { image: screenshot(1) });

  expect(history.items()).toEqual([textItem('spreadsheet cell')]);
});

test('ignores an image that is marked as secret', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  createWatcher(clipboard, history).start();

  await clipboard.copy(null, { image: screenshot(1), secret: true });

  expect(history.items()).toEqual([]);
});

test('ignores copies made while paused', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  const watcher = createWatcher(clipboard, history);
  watcher.start();
  await clipboard.copy('before');

  watcher.isPaused = true;
  await clipboard.copy('private');
  await clipboard.copy(null, { image: screenshot(1) });
  watcher.isPaused = false;
  await clipboard.copy('after');

  expect(history.items()).toEqual([textItem('after'), textItem('before')]);
});

test('ignores a copy made while paused, even if its answer comes later', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  const watcher = createWatcher(clipboard, history);
  watcher.start();
  const answerNow = clipboard.holdNextAnswer();

  watcher.isPaused = true;
  await clipboard.copy('private');
  watcher.isPaused = false;
  await answerNow();

  expect(history.items()).toEqual([]);
});

test('ignores a paused copy that GNOME offers again after the pause', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  const watcher = createWatcher(clipboard, history);
  watcher.start();

  watcher.isPaused = true;
  await clipboard.copy('private');
  watcher.isPaused = false;
  await clipboard.closeApp();

  expect(history.items()).toEqual([]);
});

test('adds a paused copy when it is copied again on purpose', async () => {
  const clipboard = new FakeClipboard();
  const history = new History();
  const watcher = createWatcher(clipboard, history);
  watcher.start();

  watcher.isPaused = true;
  await clipboard.copy('same text');
  watcher.isPaused = false;
  await clipboard.copy('same text');

  expect(history.items()).toEqual([textItem('same text')]);
});
