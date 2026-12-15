import type { ReactNode } from "react";
import {
  dayRelation,
  formatLongDate,
  formatSavedTime,
} from "@/lib/dates";
import { journalGoldClass, journalMutedClass } from "./shell";

export default function DayHeading({
  date,
  today,
  savedAt,
  actions,
  tight = false,
}: {
  date: string;
  today: string;
  savedAt: number | null;
  actions?: ReactNode;
  tight?: boolean;
}) {
  const relation = dayRelation(date, today);

  return (
    <header className={tight ? "pb-8 pt-6" : "pb-8 pt-14"}>
      {relation !== "other" && (
        <p
          className={`${journalGoldClass} text-[11px] font-medium tracking-[0.2em]`}
        >
          {relation === "today" ? "TODAY" : "YESTERDAY"}
        </p>
      )}
      <h1 className="font-journal mt-2 text-4xl leading-tight sm:text-5xl">
        {formatLongDate(date)}
      </h1>
      <p className={`${journalMutedClass} mt-2 flex items-center gap-1 text-sm`}>
        <span>
          {date.slice(0, 4)}
          {savedAt ? ` · Saved ${formatSavedTime(savedAt)}` : ""}
        </span>
        {actions}
      </p>
    </header>
  );
}
