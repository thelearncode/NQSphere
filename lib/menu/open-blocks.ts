// The blocks of the sidebar a person has open are kept in a cookie, so the menu looks the same on the next visit and
// the server draws it already open (no jump when the page loads). Plain module: the server reads the name, the
// sidebar (client) writes the cookie.
export const OPEN_BLOCKS_COOKIE = "nq_menu_open";

/** Browser only. */
export function saveOpenBlocks(keys: Iterable<string>) {
  document.cookie = `${OPEN_BLOCKS_COOKIE}=${encodeURIComponent([...keys].join(","))}; path=/; max-age=31536000; samesite=lax`;
}

export function parseOpenBlocks(value: string | undefined): string[] | null {
  if (value === undefined) return null;
  return decodeURIComponent(value).split(",").filter(Boolean);
}
