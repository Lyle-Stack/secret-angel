/**
 * A short address forwards only what follows its `?`, so a page is named there:
 * `/j/abc` is `?j=abc`. The front door turns it back into the page.
 */
const PAGES = ["j", "e", "admin"];

/** For a path of `PAGES`, like `/j/abc` or `/admin`. */
export function shortLink(address: string, path: string): string {
  const [, page = "", code = "1"] = path.split("/");
  const url = new URL(address);
  url.searchParams.set(page, code);
  return url.href;
}

/** The page a short link was for, or null. */
export function pageOfShortLink(search: string): string | null {
  const asked = new URLSearchParams(search);
  const page = PAGES.find((each) => asked.get(each));
  if (page === undefined) {
    return null;
  }
  return page === "admin"
    ? "/admin"
    : `/${page}/${encodeURIComponent(asked.get(page) ?? "")}`;
}
