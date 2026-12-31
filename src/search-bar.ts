import Clutter from 'gi://Clutter';
import St from 'gi://St';

import type { Filter } from './history.ts';

const TABS: { filter: Filter; name: string }[] = [
  { filter: 'all', name: 'All' },
  { filter: 'text', name: 'Text' },
  { filter: 'image', name: 'Images' },
];

/** The search box and the tabs below it. */
export class SearchBar {
  readonly actor = new St.Widget({
    style_class: 'clipboard-history-search',
    layout_manager: new Clutter.BoxLayout({ orientation: Clutter.Orientation.VERTICAL }),
  });
  readonly input: Clutter.Text;
  private readonly entry = new St.Entry({ hint_text: 'Search', can_focus: true, x_expand: true });
  private readonly tabs: St.Button[];
  private readonly onChange: () => void;
  private selectedTab = 0;

  /** Calls onChange when the search text or the tab changes. */
  constructor(onChange: () => void) {
    this.onChange = onChange;
    this.input = this.entry.clutter_text as Clutter.Text;
    this.input.connect('text-changed', onChange);
    this.actor.add_child(this.entry);

    const tabRow = new St.BoxLayout({ style_class: 'clipboard-history-tabs' });
    this.tabs = TABS.map(({ name }, index) => {
      const tab = new St.Button({ label: name, style_class: 'clipboard-history-tab', x_expand: true });
      tab.connect('clicked', () => this.selectTab(index));
      tabRow.add_child(tab);
      return tab;
    });
    this.actor.add_child(tabRow);
    this.markSelectedTab();
  }

  get query(): string {
    return this.entry.get_text();
  }

  get filter(): Filter {
    return TABS[this.selectedTab]!.filter;
  }

  focus(): void {
    this.entry.grab_key_focus();
  }

  /** Goes back to an empty search in the first tab. */
  reset(): void {
    this.entry.set_text('');
    this.selectTab(0);
  }

  /** Use 1 for the next tab and -1 for the previous one. */
  switchTab(step: number): void {
    this.selectTab((this.selectedTab + step + TABS.length) % TABS.length);
  }

  /** Types into the search box, for a key that was pressed elsewhere in the popup. */
  type(character: string): void {
    this.focus();
    this.entry.set_text(this.query + character);
  }

  private selectTab(index: number): void {
    this.selectedTab = index;
    this.markSelectedTab();
    this.onChange();
  }

  private markSelectedTab(): void {
    this.tabs.forEach((tab, index) => {
      if (index === this.selectedTab) tab.add_style_class_name('selected');
      else tab.remove_style_class_name('selected');
    });
  }
}
