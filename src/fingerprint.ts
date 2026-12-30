import GLib from 'gi://GLib';

export function fingerprint(text: string): string {
  return GLib.compute_checksum_for_string(GLib.ChecksumType.SHA256, text, -1) ?? '';
}
