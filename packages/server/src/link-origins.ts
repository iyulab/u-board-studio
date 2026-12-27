/**
 * Reads `UBOARD_LINK_ORIGINS`: the origins a link of a board (`open-link`) may open, besides this installation's own paths.
 * Unset or empty means no list: a link its author wrote opens at any `https` origin, and no address that came from the data
 * does. Otherwise the origins are separated by commas or spaces, each an http or https origin — a host and an optional port —
 * with nothing after, and links open there and nowhere else; `none` alone keeps links to this installation. Anything else
 * fails startup.
 */
export function linkOriginsFromEnv(value: string | undefined): string[] | undefined {
  const origins = (value ?? '').split(/[\s,]+/).filter(Boolean);
  if (origins.length === 0) return undefined;
  if (origins.length === 1 && origins[0] === 'none') return [];
  for (const origin of origins) {
    let canonical: string | undefined;
    try {
      const url = new URL(origin);
      if (url.protocol === 'https:' || url.protocol === 'http:') canonical = url.origin;
    } catch {
      // reported below
    }
    if (canonical !== origin) {
      throw new Error(`UBOARD_LINK_ORIGINS must list http or https origins with nothing after the host and port, or "none" alone (got "${origin}")`);
    }
  }
  return origins;
}
