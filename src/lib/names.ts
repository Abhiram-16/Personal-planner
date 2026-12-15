/** "Abhiram Gadapa" → "Abhiram". Null when there is no usable name. */
export function firstName(displayName: string | null | undefined): string | null {
  const first = displayName?.trim().split(/\s+/)[0];
  return first ? first : null;
}
