import { describe, expect, it } from "vitest";
import { renderJournalText } from "@/lib/journal-export";

describe("journal export", () => {
  it("writes a plain-text journal, oldest day first", () => {
    const text = renderJournalText({
      name: "Ada Lovelace",
      exportedOn: "2026-11-28",
      entries: [
        { entryDate: "2026-11-27", text: "Yesterday was quiet." },
        { entryDate: "2026-11-28", text: null },
      ],
    });

    expect(text).toBe(
      [
        "Daily journal",
        "Ada Lovelace",
        "Exported Saturday, November 28, 2026",
        "",
        "Friday, November 27, 2026",
        "",
        "Yesterday was quiet.",
        "",
        "",
        "Saturday, November 28, 2026",
        "",
        "[This entry could not be read.]",
        "",
      ].join("\n")
    );
  });

  it("says when there is nothing to export", () => {
    expect(
      renderJournalText({ name: "  ", exportedOn: "2026-11-28", entries: [] })
    ).toBe("Daily journal\nExported Saturday, November 28, 2026\n\nNo entries yet.\n");
  });
});
