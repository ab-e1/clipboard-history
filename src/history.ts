const DEFAULT_MAX_ITEMS = 100;

export class History {
  private readonly maxItems: number;
  private newestFirst: string[] = [];

  constructor({ maxItems = DEFAULT_MAX_ITEMS } = {}) {
    this.maxItems = maxItems;
  }

  add(text: string): void {
    if (text.trim() === '') return;

    const others = this.newestFirst.filter((item) => item !== text);
    this.newestFirst = [text, ...others].slice(0, this.maxItems);
  }

  items(): string[] {
    return [...this.newestFirst];
  }
}
