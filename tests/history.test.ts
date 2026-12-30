import assert from 'node:assert/strict';
import { test } from 'node:test';

import { History } from '../src/history.ts';

test('starts empty', () => {
  const history = new History();

  assert.deepEqual(history.items(), []);
});

test('puts the newest copy first', () => {
  const history = new History();

  history.add('first');
  history.add('second');

  assert.deepEqual(history.items(), ['second', 'first']);
});

test('moves a repeated copy to the top instead of listing it twice', () => {
  const history = new History();

  history.add('repeated');
  history.add('other');
  history.add('repeated');

  assert.deepEqual(history.items(), ['repeated', 'other']);
});

test('ignores blank text', () => {
  const history = new History();

  history.add('');
  history.add('  \n\t');

  assert.deepEqual(history.items(), []);
});

test('drops the oldest copy when full', () => {
  const history = new History({ maxItems: 2 });

  history.add('oldest');
  history.add('middle');
  history.add('newest');

  assert.deepEqual(history.items(), ['newest', 'middle']);
});
