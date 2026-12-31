import { expect, test } from 'bun:test';

import { History } from '../src/history.ts';
import { imageItem, textItem as text } from '../src/item.ts';

function image(checksum: string, size = 1) {
  return imageItem({ checksum, mimeType: 'image/png', bytes: new Uint8Array(size) });
}

test('starts empty', () => {
  const history = new History();

  expect(history.items()).toEqual([]);
});

test('puts the newest copy first', () => {
  const history = new History();

  history.add(text('first'));
  history.add(text('second'));

  expect(history.items()).toEqual([text('second'), text('first')]);
});

test('moves a repeated copy to the top instead of listing it twice', () => {
  const history = new History();

  history.add(text('repeated'));
  history.add(text('other'));
  history.add(text('repeated'));

  expect(history.items()).toEqual([text('repeated'), text('other')]);
});

test('ignores blank text', () => {
  const history = new History();

  history.add(text(''));
  history.add(text('  \n\t'));

  expect(history.items()).toEqual([]);
});

test('drops the oldest copy when full', () => {
  const history = new History({ maxItems: 2 });

  history.add(text('oldest'));
  history.add(text('middle'));
  history.add(text('newest'));

  expect(history.items()).toEqual([text('newest'), text('middle')]);
});

test('keeps a pinned item above newer copies', () => {
  const history = new History();
  history.add(text('pinned'));

  history.pin(text('pinned'));
  history.add(text('newer'));

  expect(history.items()).toEqual([text('pinned'), text('newer')]);
});

test('never drops a pinned item, even when full', () => {
  const history = new History({ maxItems: 2 });
  history.add(text('pinned'));
  history.pin(text('pinned'));

  history.add(text('oldest'));
  history.add(text('middle'));
  history.add(text('newest'));

  expect(history.items()).toEqual([text('pinned'), text('newest'), text('middle')]);
});

test('leaves a pinned item in place when it is copied again', () => {
  const history = new History();
  history.add(text('pinned'));
  history.pin(text('pinned'));

  history.add(text('pinned'));

  expect(history.items()).toEqual([text('pinned')]);
});

test('ignores pinning something that is not a recent copy', () => {
  const history = new History();
  history.add(text('copied'));

  history.pin(text('never copied'));
  history.pin(text('copied'));
  history.pin(text('copied'));

  expect(history.items()).toEqual([text('copied')]);
});

test('moves an unpinned item to the top of the recent copies', () => {
  const history = new History();
  history.add(text('first'));
  history.add(text('second'));
  history.pin(text('first'));

  history.unpin(text('first'));
  expect(history.items()).toEqual([text('first'), text('second')]);

  history.add(text('third'));
  expect(history.items()).toEqual([text('third'), text('first'), text('second')]);
});

test('ignores unpinning something that is not pinned', () => {
  const history = new History();
  history.add(text('first'));
  history.add(text('second'));

  history.unpin(text('first'));

  expect(history.items()).toEqual([text('second'), text('first')]);
});

test('says whether an item is pinned', () => {
  const history = new History();
  history.add(text('pinned'));
  history.add(text('recent'));
  history.pin(text('pinned'));

  expect(history.isPinned(text('pinned'))).toBe(true);
  expect(history.isPinned(text('recent'))).toBe(false);
});

test('removes a recent copy', () => {
  const history = new History();
  history.add(text('keep'));
  history.add(text('remove'));

  history.remove(text('remove'));

  expect(history.items()).toEqual([text('keep')]);
});

test('removes a pinned item', () => {
  const history = new History();
  history.add(text('pinned'));
  history.pin(text('pinned'));

  history.remove(text('pinned'));

  expect(history.items()).toEqual([]);
});

test('clears the recent copies but keeps the pinned items', () => {
  const history = new History();
  history.add(text('pinned'));
  history.pin(text('pinned'));
  history.add(text('first'));
  history.add(text('second'));

  history.clearRecent();

  expect(history.items()).toEqual([text('pinned')]);
});

test('finds items that contain the search text', () => {
  const history = new History();
  history.add(text('git pull'));
  history.add(text('please update'));
  history.add(text('pull request'));

  expect(history.search('pull')).toEqual([text('pull request'), text('git pull')]);
});

test('ignores capitals when searching', () => {
  const history = new History();
  history.add(text('Hello World'));

  expect(history.search('hello')).toEqual([text('Hello World')]);
  expect(history.search('WORLD')).toEqual([text('Hello World')]);
});

test('ignores spaces around the search text', () => {
  const history = new History();
  history.add(text('git'));

  expect(history.search(' git ')).toEqual([text('git')]);
});

test('lists pinned matches first', () => {
  const history = new History();
  history.add(text('git pull'));
  history.pin(text('git pull'));
  history.add(text('git push'));

  expect(history.search('git')).toEqual([text('git pull'), text('git push')]);
});

test('shows everything when the search is empty', () => {
  const history = new History();
  history.add(text('first'));
  history.add(text('second'));

  expect(history.search('')).toEqual([text('second'), text('first')]);
});

test('keeps text and images in the order they were copied', () => {
  const history = new History();
  const screenshot = image('screenshot');

  history.add(text('before'));
  history.add(screenshot);
  history.add(text('after'));

  expect(history.items()).toEqual([text('after'), screenshot, text('before')]);
});

test('lists the same image once, even when it is copied again', () => {
  const history = new History();

  history.add(image('same'));
  history.add(text('other'));
  history.add(image('same'));

  expect(history.items()).toEqual([image('same'), text('other')]);
});

test('shows images only when the search is empty', () => {
  const history = new History();
  history.add(text('image notes'));
  history.add(image('screenshot'));

  expect(history.search('')).toEqual([image('screenshot'), text('image notes')]);
  expect(history.search('image')).toEqual([text('image notes')]);
});

test('drops the oldest images when they use too much memory', () => {
  const history = new History({ maxImageMemory: 10 });

  history.add(image('oldest', 4));
  history.add(text('text stays'));
  history.add(image('middle', 4));
  history.add(image('newest', 4));

  expect(history.items()).toEqual([image('newest', 4), image('middle', 4), text('text stays')]);
});

test('ignores an image that is too large on its own', () => {
  const history = new History({ maxImageSize: 5, maxImageMemory: 10 });
  history.add(image('fits', 5));

  history.add(image('too large', 6));

  expect(history.items()).toEqual([image('fits', 5)]);
});

test('keeps a pinned image when other images use up the memory', () => {
  const history = new History({ maxImageMemory: 5 });
  history.add(image('pinned', 5));
  history.pin(image('pinned', 5));

  history.add(image('newest', 5));

  expect(history.items()).toEqual([image('pinned', 5), image('newest', 5)]);
});

test('can show only text or only images', () => {
  const history = new History();
  history.add(text('note'));
  history.add(image('screenshot'));

  expect(history.search('', 'text')).toEqual([text('note')]);
  expect(history.search('', 'image')).toEqual([image('screenshot')]);
  expect(history.search('', 'all')).toEqual([image('screenshot'), text('note')]);
});

test('searches within the chosen kind', () => {
  const history = new History();
  history.add(text('git pull'));
  history.add(text('note'));
  history.add(image('screenshot'));

  expect(history.search('git', 'text')).toEqual([text('git pull')]);
  expect(history.search('git', 'image')).toEqual([]);
});
