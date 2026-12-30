/** The long code is the extension's ID, from its Chrome Web Store address. */
const PASSWORD_EXTENSIONS = [
  'chrome-extension://nngceckbapebfimnlniiiahkandclblb/', // Bitwarden
];

/** Browser extensions cannot mark a copy as secret, so we go by the page it came from. */
export function isPasswordExtension(page: string): boolean {
  return PASSWORD_EXTENSIONS.some((address) => page.startsWith(address));
}
