import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';

import type { Item } from './item.ts';
import { pasteShortcut } from './paste-shortcut.ts';

const KEYS = {
  'Ctrl+V': [Clutter.KEY_Control_L, Clutter.KEY_v],
  'Ctrl+Shift+V': [Clutter.KEY_Control_L, Clutter.KEY_Shift_L, Clutter.KEY_v],
};

/** Pastes by pressing the shortcut on a keyboard that only exists in software. */
export class Paster {
  private readonly keyboard = createKeyboard();

  /** The item must already be on the clipboard. */
  paste(item: Item): void {
    const app = Shell.Global.get().display.focus_window?.get_wm_class() ?? null;
    const keys = KEYS[pasteShortcut(item, app)];

    for (const key of keys) this.send(key, Clutter.KeyState.PRESSED);
    for (const key of keys.toReversed()) this.send(key, Clutter.KeyState.RELEASED);
  }

  private send(key: number, state: Clutter.KeyState): void {
    this.keyboard.notify_keyval(GLib.get_monotonic_time(), key, state);
  }
}

function createKeyboard(): Clutter.VirtualInputDevice {
  const seat = Shell.Global.get().stage.get_context().get_backend().get_default_seat();
  return seat.create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE);
}
