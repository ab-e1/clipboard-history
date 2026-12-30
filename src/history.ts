export class History {
  private newestFirst: string[] = [];

  add(text: string): void {
    const others = this.newestFirst.filter((item) => item !== text);
    this.newestFirst = [text, ...others];
  }

  items(): string[] {
    return [...this.newestFirst];
  }
}
