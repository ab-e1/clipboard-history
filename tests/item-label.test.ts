import { expect, test } from 'bun:test';

import { imageItem, textItem } from '../src/item.ts';
import { itemLabel } from '../src/item-label.ts';

test('shows short text as it is', () => {
  expect(itemLabel(textItem('git pull'))).toBe('git pull');
});

test('puts text on one line', () => {
  expect(itemLabel(textItem('  first\n\n\tsecond  '))).toBe('first second');
});

test('shortens long text', () => {
  const label = itemLabel(textItem('a'.repeat(200)));

  expect(label).toBe(`${'a'.repeat(60)}…`);
});

test('does not cut an emoji in half', () => {
  const label = itemLabel(textItem('😀'.repeat(61)));

  expect(label).toBe(`${'😀'.repeat(60)}…`);
});

test('names an image and its size', () => {
  const image = imageItem({
    checksum: '1',
    mimeType: 'image/png',
    bytes: new Uint8Array(300 * 1024),
  });

  expect(itemLabel(image)).toBe('Image (300 KB)');
});
