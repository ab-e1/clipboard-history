# Clipboard history: design

Status: waiting for approval. No code until then.

## Why

Get back things copied earlier. The existing GNOME extensions don't work on this
laptop's Fedora version, so we make our own and keep it working ourselves.

## Goals

- Super+V opens a list of recent copies, newest first.
- Type to search, move with the arrow keys, Enter or click to choose.
- Choosing an item closes the list and pastes it into the app that was in use.
- Text and images. Images show a small preview.

## Not in version one

- Saving history to disk. It is gone after a logout or restart.
- A settings page or editable shortcut.
- Syncing with other devices.

## It has failed if

- It slows the desktop down, or crashes it.
- It loses or changes what was copied.
- It breaks on the next Fedora and is hard to fix.

## Constraints

- Fedora 45, GNOME 51 (to confirm on the laptop before installing).
- GNOME extensions run JavaScript, so TypeScript is compiled to it.
- The popup uses GNOME's own widgets (St), not React or Svelte.

## Approaches

1. **One GNOME extension (chosen).** It can watch the clipboard, show the list and paste.
2. **Separate background app.** Ruled out: under Wayland on GNOME, a normal app can't
   easily watch the clipboard or paste into other apps.
3. **Extension plus a Rust helper.** Ruled out: two things to maintain, no useful speed gain.

## Decided together

- TypeScript.
- Paste on select. We may change this after trying it.
- Shortcut: Super+V. GNOME uses it for the notification list, so that shortcut is moved
  to Super+M by hand in Settings. The extension does not change system shortcuts.
- History in memory only.
- Text and images.

## Proposed, open to change

- Keep 100 items. Skip text over 100,000 characters and images over 20 MB.
  Unpinned images share 100 MB; the oldest go first.
- Copying the same thing again moves it to the top.
- Pin, delete, clear unpinned, and pause recording. Pinned items also go at restart.
- A clipboard icon in the top bar.
- Locking the screen keeps the history.
- Skip copies that a password manager marks as secret. Not every app marks them.
- When a copy has both text and a picture, keep the text.
- The chosen item stays on the clipboard, so Ctrl+V works if an app ignores the paste.
- Paste sends Ctrl+V, or Ctrl+Shift+V in known terminal apps.

## Risks to test first

1. Pasting: focus must be back in the app before the keys are sent.
2. Images: copying a large one must not freeze the desktop.
3. Super+V: must work once GNOME's own use of it is moved.

## Parts

- `src/history`: the list, limits, search and pins. No GNOME code, so it has automatic tests.
- `src/extension`: clipboard watching, popup and pasting. Tested in a real GNOME session.
- An install script for this user only, with a way to remove it.

## Done when

- Text and an image can each be copied, found and pasted into a text editor, a browser
  and a terminal (text only there).
- History survives a screen lock and is gone after a restart.
- It installs and uninstalls cleanly.
