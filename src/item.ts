/** Something that was copied. Two items with the same id are the same copy. */
export type Item = TextItem | ImageItem;

export type TextItem = {
  kind: 'text';
  id: string;
  text: string;
};

export type ImageItem = {
  kind: 'image';
  id: string;
  mimeType: string;
  bytes: Uint8Array;
};

type CopiedImage = {
  checksum: string;
  mimeType: string;
  bytes: Uint8Array;
};

export function textItem(text: string): TextItem {
  return { kind: 'text', id: `text:${text}`, text };
}

/** The checksum stands in for the image, so we never compare millions of bytes. */
export function imageItem({ checksum, mimeType, bytes }: CopiedImage): ImageItem {
  return { kind: 'image', id: `image:${checksum}`, mimeType, bytes };
}
