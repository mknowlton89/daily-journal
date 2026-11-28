import { isValidDateKey, parseEntryDateKey } from "@/lib/dates";

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const UNREADABLE = "[This entry could not be read.]";

export function formatExportDate(dateKey: string) {
  if (!isValidDateKey(dateKey)) return dateKey;
  const date = parseEntryDateKey(dateKey);
  return `${WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function renderJournalText({
  name,
  exportedOn,
  entries,
}: {
  name?: string | null;
  exportedOn: string;
  entries: { entryDate: string; text: string | null }[];
}) {
  const lines = ["Daily journal"];
  const trimmedName = name?.trim();
  if (trimmedName) lines.push(trimmedName);
  lines.push(`Exported ${formatExportDate(exportedOn)}`);
  lines.push("");

  if (entries.length === 0) {
    lines.push("No entries yet.");
    return `${lines.join("\n")}\n`;
  }

  const blocks = entries.map((entry) => {
    const words = entry.text?.trim() ? entry.text.trim() : UNREADABLE;
    return `${formatExportDate(entry.entryDate)}\n\n${words}`;
  });

  return `${lines.join("\n")}\n${blocks.join("\n\n\n")}\n`;
}
