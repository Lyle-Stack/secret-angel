import { describe, expect, test } from "vitest";

import { pageOfShortLink, shortLink } from "./links";

describe("short links", () => {
  test.each([
    ["/j/Ab-_9", "https://go.example.com/angel?j=Ab-_9"],
    ["/e/xyz", "https://go.example.com/angel?e=xyz"],
    ["/admin", "https://go.example.com/angel?admin=1"],
  ])("%s survives the way there and back", (path, link) => {
    expect(shortLink("https://go.example.com/angel", path)).toBe(link);
    expect(pageOfShortLink(new URL(link).search)).toBe(path);
  });

  test("what the address already asks for is kept", () => {
    const link = shortLink("https://go.example.com/angel?from=line", "/j/abc");
    expect(link).toBe("https://go.example.com/angel?from=line&j=abc");
    expect(pageOfShortLink(new URL(link).search)).toBe("/j/abc");
  });

  test("anything else stays at the front door", () => {
    expect(pageOfShortLink("")).toBeNull();
    expect(pageOfShortLink("?j=")).toBeNull();
    expect(pageOfShortLink("?fbclid=abc")).toBeNull();
  });

  test("a code cannot lead to another page or site", () => {
    expect(pageOfShortLink("?j=../admin")).toBe("/j/..%2Fadmin");
    expect(pageOfShortLink("?j=//evil.example")).toBe("/j/%2F%2Fevil.example");
  });
});
