/**
 * A short piece of `text` around the first match of `query` (case ignored),
 * with an ellipsis where it was cut. The start of the text if there's no match.
 */
export function snippet(text: string, query: string, length = 90): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= length) return flat;
  const at = Math.max(0, flat.toLowerCase().indexOf(query.trim().toLowerCase()));
  const start = Math.max(0, Math.min(at - Math.floor(length / 3), flat.length - length));
  const piece = flat.slice(start, start + length).trim();
  return `${start > 0 ? "…" : ""}${piece}${start + length < flat.length ? "…" : ""}`;
}

/** Escapes LIKE wildcards so the user's text is matched as typed. */
export function likePattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}
