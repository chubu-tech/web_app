/** Why `raw` is not a usable name, or `null` if it is. */
export function nameError(raw: string): string | null {
  return raw.trim().length === 0 ? "Enter your name." : null;
}
