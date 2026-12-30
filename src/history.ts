const DEFAULT_MAX_ITEMS = 100;

export class History {
  private readonly maxItems: number;
  private recent: string[] = [];

  constructor({ maxItems = DEFAULT_MAX_ITEMS } = {}) {
    this.maxItems = maxItems;
  }

  add(text: string): void {
    if (text.trim() === '') return;

    this.recent = [text, ...without(text, this.recent)].slice(0, this.maxItems);
  }

  items(): string[] {
    return [...this.recent];
  }
}

function without(text: string, list: string[]): string[] {
  return list.filter((item) => item !== text);
}
