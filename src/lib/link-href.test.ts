import { describe, expect, it } from "vitest";
import { isSafeHref } from "@/lib/entry-document";
import { linkLabel, normalizeLinkHref } from "@/lib/link-href";

describe("normalizeLinkHref", () => {
  it("keeps an https url and adds a trailing slash only for a bare host", () => {
    expect(normalizeLinkHref("https://example.com/notes")).toBe("https://example.com/notes");
    expect(normalizeLinkHref("  https://example.com  \n")).toBe("https://example.com/");
  });

  it("turns a bare domain into an https link", () => {
    expect(normalizeLinkHref("example.com/path")).toBe("https://example.com/path");
  });

  it("strips trailing punctuation from a pasted url", () => {
    expect(normalizeLinkHref("https://example.com/notes.")).toBe("https://example.com/notes");
    expect(linkLabel("https://example.com/notes.")).toBe("https://example.com/notes");
  });

  it("accepts mailto and rejects scripts, spaces, and words", () => {
    expect(normalizeLinkHref("mailto:me@example.com")).toBe("mailto:me@example.com");
    expect(normalizeLinkHref("javascript:alert(1)")).toBeNull();
    expect(normalizeLinkHref("https://example.com/a b")).toBeNull();
    expect(normalizeLinkHref("hello")).toBeNull();
  });

  it("only returns hrefs the entry sanitizer will keep", () => {
    const href = normalizeLinkHref("https://example.com/notes");
    expect(href && isSafeHref(href)).toBe(true);
  });
});
