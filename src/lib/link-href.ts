import { isSafeHref } from "@/lib/entry-document";

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const TRAILING_PUNCTUATION = /[.,;:!?)]+$/u;

export function linkLabel(raw: string) {
  return raw.trim().replace(TRAILING_PUNCTUATION, "");
}

/**
 * Accept a pasted or typed URL and return an href the journal will keep.
 * Bare domains become https links. Anything else, including javascript: URLs, is rejected.
 */
export function normalizeLinkHref(raw: string): string | null {
  const text = linkLabel(raw);
  if (!text || /\s/.test(text)) return null;

  const candidate = SCHEME.test(text) ? text : `https://${text}`;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }

  if (!SCHEME.test(text)) {
    const host = url.hostname;
    if (host !== "localhost" && !host.includes(".")) return null;
  }

  return isSafeHref(url.href) ? url.href : null;
}
