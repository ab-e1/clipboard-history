import assert from 'node:assert/strict';
import { test } from 'node:test';

import { History } from '../src/history.ts';

test('starts empty', () => {
  const history = new History();

  assert.deepEqual(history.items(), []);
});
