import { expect, test } from 'bun:test';

import { isPasswordExtension } from '../src/password-extensions.ts';

test("recognises Bitwarden's browser extension", () => {
  const popup = 'chrome-extension://nngceckbapebfimnlniiiahkandclblb/popup/index.html';

  expect(isPasswordExtension(popup)).toBe(true);
});

test('does not mistake other pages for a password extension', () => {
  expect(isPasswordExtension('https://example.com/')).toBe(false);
  expect(isPasswordExtension('chrome-extension://someotherextension/page.html')).toBe(false);
  expect(isPasswordExtension('https://example.com/nngceckbapebfimnlniiiahkandclblb')).toBe(false);
});
