import type { Item } from './item.ts';

const MAX_LENGTH = 60;

/** One short line that stands for an item in the list. */
export function itemLabel(item: Item): string {
  if (item.kind === 'image') {
    return `Image (${Math.ceil(item.bytes.length / 1024)} KB)`;
  }

  const oneLine = item.text.trim().replace(/\s+/g, ' ');
  const characters = [...oneLine]; // Unlike slice on a string, this keeps emoji whole.
  if (characters.length <= MAX_LENGTH) return oneLine;

  return `${characters.slice(0, MAX_LENGTH).join('')}…`;
}
