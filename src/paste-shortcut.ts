import type { Item } from './item.ts';

export type PasteShortcut = 'Ctrl+V' | 'Ctrl+Shift+V';

/** The names these apps give their windows, in lowercase. */
const TERMINALS = [
  'org.gnome.ptyxis', // Fedora's own terminal
  'org.gnome.console',
  'gnome-terminal-server',
  'org.kde.konsole',
  'com.mitchellh.ghostty',
  'org.wezfurlong.wezterm',
  'alacritty',
  'kitty',
  'foot',
];

/** In a terminal, Ctrl+V does not paste text. */
export function pasteShortcut(item: Item, app: string | null): PasteShortcut {
  const isTerminal = app !== null && TERMINALS.includes(app.toLowerCase());
  // Terminals only paste text. For an image, Ctrl+V lets the program inside take it.
  return isTerminal && item.kind === 'text' ? 'Ctrl+Shift+V' : 'Ctrl+V';
}
