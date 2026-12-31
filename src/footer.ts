import St from 'gi://St';

/** The two options at the bottom of the popup. */
export class Footer {
  readonly actor = new St.BoxLayout({ style_class: 'clipboard-history-footer' });
  private readonly pause = createButton('');

  constructor(onTogglePause: () => void, onClear: () => void) {
    this.pause.connect('clicked', onTogglePause);
    const clear = createButton('Clear all');
    clear.connect('clicked', onClear);

    this.actor.add_child(this.pause);
    this.actor.add_child(new St.Widget({ x_expand: true })); // Keeps the two apart.
    this.actor.add_child(clear);
    this.showPaused(false);
  }

  showPaused(isPaused: boolean): void {
    this.pause.set_label(isPaused ? 'Paused. Click to resume' : 'Pause');
    if (isPaused) this.pause.add_style_class_name('paused');
    else this.pause.remove_style_class_name('paused');
  }
}

function createButton(label: string): St.Button {
  return new St.Button({ label, style_class: 'clipboard-history-footer-button', can_focus: true });
}
