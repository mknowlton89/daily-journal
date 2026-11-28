export const PAGE_VIEWS = [
  "home",
  "day",
  "entries",
  "profile",
  "login",
  "signup",
] as const;

export type PageView = (typeof PAGE_VIEWS)[number];

const PAGE_VIEW_SET = new Set<string>(PAGE_VIEWS);

export function isPageView(value: unknown): value is PageView {
  return typeof value === "string" && PAGE_VIEW_SET.has(value);
}

/** Page type only. Calendar dates stay out of the event. */
export function pageViewName(pathname: string): PageView | null {
  if (pathname === "/") return "home";
  if (pathname === "/entries" || pathname.startsWith("/entries/")) return "entries";
  if (pathname === "/profile" || pathname.startsWith("/profile/")) return "profile";
  if (pathname === "/login") return "login";
  if (pathname === "/sign-up") return "signup";
  if (pathname.startsWith("/day/")) return "day";
  return null;
}
