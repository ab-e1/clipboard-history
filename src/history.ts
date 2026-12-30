const DEFAULT_MAX_ITEMS = 100;

/** Both lists keep the newest first, and a text is never in both. */
export class History {
  private readonly maxItems: number;
  private pinned: string[] = [];
  private recent: string[] = [];

  constructor({ maxItems = DEFAULT_MAX_ITEMS } = {}) {
    this.maxItems = maxItems;
  }

  add(text: string): void {
    if (text.trim() === '') return;
    if (this.isPinned(text)) return;

    this.recent = [text, ...without(text, this.recent)].slice(0, this.maxItems);
  }

  pin(text: string): void {
    if (!this.recent.includes(text)) return;

    this.recent = without(text, this.recent);
    this.pinned = [text, ...this.pinned];
  }

  unpin(text: string): void {
    if (!this.isPinned(text)) return;

    this.pinned = without(text, this.pinned);
    this.add(text);
  }

  remove(text: string): void {
    this.pinned = without(text, this.pinned);
    this.recent = without(text, this.recent);
  }

  clearRecent(): void {
    this.recent = [];
  }

  isPinned(text: string): boolean {
    return this.pinned.includes(text);
  }

  items(): string[] {
    return [...this.pinned, ...this.recent];
  }

  search(query: string): string[] {
    const wanted = query.trim().toLowerCase();
    return this.items().filter((item) => item.toLowerCase().includes(wanted));
  }
}

function without(text: string, list: string[]): string[] {
  return list.filter((item) => item !== text);
}
