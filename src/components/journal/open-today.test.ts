import { describe, expect, it } from "vitest";
import { openTodayCopy, shouldOfferToday } from "./open-today";

describe("shouldOfferToday", () => {
  it("offers today from a past day when today is still blank", () => {
    expect(shouldOfferToday("2026-12-07", "2026-12-08", false)).toBe(true);
  });

  it("stays quiet once today has writing", () => {
    expect(shouldOfferToday("2026-12-07", "2026-12-08", true)).toBe(false);
  });

  it("stays quiet while already on today", () => {
    expect(shouldOfferToday("2026-12-08", "2026-12-08", false)).toBe(false);
  });
});

describe("openTodayCopy", () => {
  it("names yesterday directly", () => {
    expect(openTodayCopy("2026-12-07", "2026-12-08")).toBe("Still on yesterday.");
  });

  it("names an older day by date", () => {
    expect(openTodayCopy("2026-12-03", "2026-12-08")).toBe("Still on Dec 3.");
  });
});
