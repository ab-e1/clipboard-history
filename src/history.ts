import type { Item } from './item.ts';

const MEGABYTE = 1024 * 1024;

const DEFAULT_MAX_ITEMS = 100;
const DEFAULT_MAX_IMAGE_SIZE = 20 * MEGABYTE;
const DEFAULT_MAX_IMAGE_MEMORY = 100 * MEGABYTE;

/** Which items to show. */
export type Filter = 'all' | Item['kind'];

/** Both lists keep the newest first, and an item is never in both. */
export class History {
  private readonly maxItems: number;
  private readonly maxImageSize: number;
  private readonly maxImageMemory: number;
  private pinned: Item[] = [];
  private recent: Item[] = [];

  constructor({
    maxItems = DEFAULT_MAX_ITEMS,
    maxImageSize = DEFAULT_MAX_IMAGE_SIZE,
    maxImageMemory = DEFAULT_MAX_IMAGE_MEMORY,
  } = {}) {
    this.maxItems = maxItems;
    this.maxImageSize = maxImageSize;
    this.maxImageMemory = maxImageMemory;
  }

  add(item: Item): void {
    if (isBlank(item)) return;
    if (item.kind === 'image' && item.bytes.length > this.maxImageSize) return;
    if (this.isPinned(item)) return;

    const newestFirst = [item, ...without(item, this.recent)];
    this.recent = limitImageMemory(newestFirst, this.maxImageMemory).slice(0, this.maxItems);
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

  search(query: string, filter: Filter = 'all'): Item[] {
    const wanted = query.trim().toLowerCase();
    const items = this.items().filter((item) => filter === 'all' || item.kind === filter);
    if (wanted === '') return items;

    return items.filter((item) => matches(item, wanted));
  }
}

function isBlank(item: Item): boolean {
  return item.kind === 'text' && item.text.trim() === '';
}

function matches(item: Item, wanted: string): boolean {
  return item.kind === 'text' && item.text.toLowerCase().includes(wanted);
}

/** Expects the newest first, so the oldest images are the ones that no longer fit. */
function limitImageMemory(newestFirst: Item[], maxBytes: number): Item[] {
  let usedBytes = 0;

  // filter builds a new list: true keeps the item, false leaves it out.
  return newestFirst.filter((item) => {
    if (item.kind === 'text') return true;

    usedBytes += item.bytes.length;
    return usedBytes <= maxBytes;
  });
}

function includes(wanted: Item, list: Item[]): boolean {
  return list.some((item) => item.id === wanted.id);
}

function without(unwanted: Item, list: Item[]): Item[] {
  return list.filter((item) => item.id !== unwanted.id);
}
