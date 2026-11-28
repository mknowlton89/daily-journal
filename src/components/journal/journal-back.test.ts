import { describe, expect, it } from "vitest";
import {
  noteJournalPath,
  previousJournalPath,
  resetJournalPaths,
} from "@/components/journal/journal-back";

describe("journal back", () => {
  it("returns the page that opened all entries or profile", () => {
    resetJournalPaths();
    noteJournalPath("/day/2026-11-27");
    noteJournalPath("/entries");
    expect(previousJournalPath("/entries")).toBe("/day/2026-11-27");

    noteJournalPath("/profile");
    expect(previousJournalPath("/profile")).toBe("/entries");
  });

  it("falls back to today when the page was opened directly", () => {
    resetJournalPaths();
    noteJournalPath("/profile");
    expect(previousJournalPath("/profile")).toBe("/");
  });

  it("treats a return to the previous page as going back", () => {
    resetJournalPaths();
    noteJournalPath("/day/2026-11-27");
    noteJournalPath("/entries");
    noteJournalPath("/day/2026-11-27");
    expect(previousJournalPath("/day/2026-11-27")).toBe("/");
  });
});
