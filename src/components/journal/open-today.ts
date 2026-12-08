import { formatNavDate, shiftDateKey } from "@/lib/dates";

/** A past day can offer today only when today has no writing yet. */
export function shouldOfferToday(
  viewing: string,
  today: string,
  todayHasWriting: boolean
) {
  return viewing < today && !todayHasWriting;
}

export function openTodayCopy(viewing: string, today: string) {
  if (viewing === shiftDateKey(today, -1)) return "Still on yesterday.";
  return `Still on ${formatNavDate(viewing)}.`;
}
