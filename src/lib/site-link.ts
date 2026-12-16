/**
 * The address people are sent, for a path like `/admin`. `VITE_LINK_URL` is a
 * short address that forwards here with the path kept; without it, it is the
 * address that is open now.
 */
export function siteLink(path: string): string {
  const base = import.meta.env.VITE_LINK_URL || window.location.origin;
  return `${base.replace(/\/+$/u, "")}${path}`;
}
