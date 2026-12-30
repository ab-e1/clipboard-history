/** Something that was copied. Two items with the same id are the same copy. */
export type Item = {
  id: string;
  text: string;
};

export function textItem(text: string): Item {
  return { id: text, text };
}
