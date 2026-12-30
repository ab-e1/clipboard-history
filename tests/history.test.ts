import { expect, test } from 'bun:test';

import { History } from '../src/history.ts';

test('starts empty', () => {
  const history = new History();

  expect(history.items()).toEqual([]);
});

test('puts the newest copy first', () => {
  const history = new History();

  history.add('first');
  history.add('second');

  expect(history.items()).toEqual(['second', 'first']);
});

test('moves a repeated copy to the top instead of listing it twice', () => {
  const history = new History();

  history.add('repeated');
  history.add('other');
  history.add('repeated');

  expect(history.items()).toEqual(['repeated', 'other']);
});

test('ignores blank text', () => {
  const history = new History();

  history.add('');
  history.add('  \n\t');

  expect(history.items()).toEqual([]);
});

test('drops the oldest copy when full', () => {
  const history = new History({ maxItems: 2 });

  history.add('oldest');
  history.add('middle');
  history.add('newest');

  expect(history.items()).toEqual(['newest', 'middle']);
});

test('keeps a pinned item above newer copies', () => {
  const history = new History();
  history.add('pinned');

  history.pin('pinned');
  history.add('newer');

  expect(history.items()).toEqual(['pinned', 'newer']);
});

test('never drops a pinned item, even when full', () => {
  const history = new History({ maxItems: 2 });
  history.add('pinned');
  history.pin('pinned');

  history.add('oldest');
  history.add('middle');
  history.add('newest');

  expect(history.items()).toEqual(['pinned', 'newest', 'middle']);
});

test('leaves a pinned item in place when it is copied again', () => {
  const history = new History();
  history.add('pinned');
  history.pin('pinned');

  history.add('pinned');

  expect(history.items()).toEqual(['pinned']);
});

test('ignores pinning something that is not a recent copy', () => {
  const history = new History();
  history.add('copied');

  history.pin('never copied');
  history.pin('copied');
  history.pin('copied');

  expect(history.items()).toEqual(['copied']);
});

test('moves an unpinned item to the top of the recent copies', () => {
  const history = new History();
  history.add('first');
  history.add('second');
  history.pin('first');

  history.unpin('first');
  expect(history.items()).toEqual(['first', 'second']);

  history.add('third');
  expect(history.items()).toEqual(['third', 'first', 'second']);
});

test('ignores unpinning something that is not pinned', () => {
  const history = new History();
  history.add('first');
  history.add('second');

  history.unpin('first');

  expect(history.items()).toEqual(['second', 'first']);
});

test('says whether an item is pinned', () => {
  const history = new History();
  history.add('pinned');
  history.add('recent');
  history.pin('pinned');

  expect(history.isPinned('pinned')).toBe(true);
  expect(history.isPinned('recent')).toBe(false);
});

test('removes a recent copy', () => {
  const history = new History();
  history.add('keep');
  history.add('remove');

  history.remove('remove');

  expect(history.items()).toEqual(['keep']);
});

test('removes a pinned item', () => {
  const history = new History();
  history.add('pinned');
  history.pin('pinned');

  history.remove('pinned');

  expect(history.items()).toEqual([]);
});

test('clears the recent copies but keeps the pinned items', () => {
  const history = new History();
  history.add('pinned');
  history.pin('pinned');
  history.add('first');
  history.add('second');

  history.clearRecent();

  expect(history.items()).toEqual(['pinned']);
});

test('finds items that contain the search text', () => {
  const history = new History();
  history.add('git pull');
  history.add('please update');
  history.add('pull request');

  expect(history.search('pull')).toEqual(['pull request', 'git pull']);
});

test('ignores capitals when searching', () => {
  const history = new History();
  history.add('Hello World');

  expect(history.search('hello')).toEqual(['Hello World']);
  expect(history.search('WORLD')).toEqual(['Hello World']);
});

test('ignores spaces around the search text', () => {
  const history = new History();
  history.add('git');

  expect(history.search(' git ')).toEqual(['git']);
});

test('lists pinned matches first', () => {
  const history = new History();
  history.add('git pull');
  history.pin('git pull');
  history.add('git push');

  expect(history.search('git')).toEqual(['git pull', 'git push']);
});

test('shows everything when the search is empty', () => {
  const history = new History();
  history.add('first');
  history.add('second');

  expect(history.search('')).toEqual(['second', 'first']);
});
