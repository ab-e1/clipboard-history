import type { Item } from './item.ts';

const DEFAULT_MAX_ITEMS = 100;

/** Both lists keep the newest first, and an item is never in both. */
export class History {
  private readonly maxItems: number;
  private pinned: Item[] = [];
  private recent: Item[] = [];

  constructor({ maxItems = DEFAULT_MAX_ITEMS } = {}) {
    this.maxItems = maxItems;
  }

  add(item: Item): void {
    if (isBlank(item)) return;
    if (this.isPinned(item)) return;

    this.recent = [item, ...without(item, this.recent)].slice(0, this.maxItems);
  }

  pin(item: Item): void {
    if (!includes(item, this.recent)) return;

    this.recent = without(item, this.recent);
    this.pinned = [item, ...this.pinned];
  }

  unpin(item: Item): void {
    if (!this.isPinned(item)) return;

    this.pinned = without(item, this.pinned);
    this.add(item);
  }

  remove(item: Item): void {
    this.pinned = without(item, this.pinned);
    this.recent = without(item, this.recent);
  }

  clearRecent(): void {
    this.recent = [];
  }

  isPinned(item: Item): boolean {
    return includes(item, this.pinned);
  }

  items(): Item[] {
    return [...this.pinned, ...this.recent];
  }

  search(query: string): Item[] {
    const wanted = query.trim().toLowerCase();
    if (wanted === '') return this.items();

    return this.items().filter((item) => matches(item, wanted));
  }
}

function isBlank(item: Item): boolean {
  return item.kind === 'text' && item.text.trim() === '';
}

function matches(item: Item, wanted: string): boolean {
  return item.kind === 'text' && item.text.toLowerCase().includes(wanted);
}

function includes(wanted: Item, list: Item[]): boolean {
  return list.some((item) => item.id === wanted.id);
}

function without(unwanted: Item, list: Item[]): Item[] {
  return list.filter((item) => item.id !== unwanted.id);
}
