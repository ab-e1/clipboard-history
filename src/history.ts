export class History {
  private newestFirst: string[] = [];

  add(text: string): void {
    this.newestFirst = [text, ...this.newestFirst];
  }

  items(): string[] {
    return [...this.newestFirst];
  }
}
