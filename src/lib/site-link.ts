import { shortLink } from "../../shared/links";

/**
 * The address people are sent, for a path like `/admin`. `VITE_LINK_URL` is a
 * short address that forwards here; without it, it is the one open now.
 */
export function siteLink(path: string): string {
  const short = import.meta.env.VITE_LINK_URL;
  return short ? shortLink(short, path) : `${window.location.origin}${path}`;
}
