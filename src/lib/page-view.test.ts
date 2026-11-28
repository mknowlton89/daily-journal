import { describe, expect, it } from "vitest";
import { pageViewName } from "@/lib/page-view";

describe("pageViewName", () => {
  it("uses a page type and drops the calendar date", () => {
    expect(pageViewName("/")).toBe("home");
    expect(pageViewName("/day/2026-11-27")).toBe("day");
    expect(pageViewName("/entries")).toBe("entries");
    expect(pageViewName("/profile")).toBe("profile");
    expect(pageViewName("/login")).toBe("login");
    expect(pageViewName("/sign-up")).toBe("signup");
    expect(pageViewName("/api/auth/entries")).toBeNull();
  });
});
