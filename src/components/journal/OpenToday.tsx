import { ChevronRight } from "lucide-react";
import { openTodayCopy } from "./open-today";

export default function OpenToday({
  viewing,
  today,
  onOpen,
}: {
  viewing: string;
  today: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="mt-8 flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl bg-[#c4a46a] px-4 py-3 text-left text-[#1c1916]"
    >
      <span className="text-sm">{openTodayCopy(viewing, today)}</span>
      <span className="inline-flex min-h-11 shrink-0 items-center gap-0.5 text-sm font-medium">
        Open today
        <ChevronRight className="size-4" aria-hidden />
      </span>
    </button>
  );
}
