import { expect, test } from 'bun:test';

import { imageItem, textItem } from '../src/item.ts';
import { pasteShortcut } from '../src/paste-shortcut.ts';

const text = textItem('hello');
const image = imageItem({ checksum: '1', mimeType: 'image/png', bytes: new Uint8Array(1) });

test('pastes with Ctrl+V in a normal app', () => {
  expect(pasteShortcut(text, 'brave-browser')).toBe('Ctrl+V');
});

test('pastes text with Ctrl+Shift+V in a terminal', () => {
  expect(pasteShortcut(text, 'org.gnome.Ptyxis')).toBe('Ctrl+Shift+V');
  expect(pasteShortcut(text, 'kitty')).toBe('Ctrl+Shift+V');
});

test('recognises a terminal however its name is capitalised', () => {
  expect(pasteShortcut(text, 'Alacritty')).toBe('Ctrl+Shift+V');
});

test('pastes an image with Ctrl+V, even in a terminal', () => {
  expect(pasteShortcut(image, 'org.gnome.Ptyxis')).toBe('Ctrl+V');
});

test('pastes with Ctrl+V when the app is unknown', () => {
  expect(pasteShortcut(text, null)).toBe('Ctrl+V');
});
