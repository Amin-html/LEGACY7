/** Слаг с кириллицей приходит из адреса закодированным. */
export function decodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}