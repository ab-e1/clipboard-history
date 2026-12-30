import GLib from 'gi://GLib';

export function fingerprint(content: string | Uint8Array): string {
  const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : content;

  return GLib.compute_checksum_for_data(GLib.ChecksumType.SHA256, bytes) ?? '';
}
