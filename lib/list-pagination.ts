/** Default page size for list endpoints and tables. */
export const DEFAULT_LIST_PAGE_SIZE = 30;

/** Clamp page size between 1 and max. */
export function clampPageSize(raw: string | null, max = 100): number {
  const n = parseInt(raw || String(DEFAULT_LIST_PAGE_SIZE), 10);
  if (Number.isNaN(n) || n < 1) return DEFAULT_LIST_PAGE_SIZE;
  return Math.min(n, max);
}

/** Parse PostgREST `Content-Range: 0-29/500` → total rows. */
export function parseContentRangeTotal(header: string | null): number | null {
  if (!header) return null;
  const m = header.trim().match(/\/(\d+)\s*$/);
  if (!m) return null;
  return parseInt(m[1], 10);
}

/** Escape `*` in user search for PostgREST `ilike` patterns (uses * as wildcard). */
export function ilikePattern(term: string): string {
  const t = term.trim().replace(/\*/g, "\\*");
  return `*${t}*`;
}
