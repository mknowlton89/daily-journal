"use client";

import { useEffect, useState } from "react";
import JournalDay from "@/components/journal/JournalDay";
import { journalShellClass } from "@/components/journal/shell";
import { useClientToday } from "@/components/journal/use-client-today";

export default function Home() {
  const today = useClientToday();
  const [date, setDate] = useState<string | null>(null);

  useEffect(() => {
    if (!today) return;
    setDate((current) => current ?? today);
  }, [today]);

  if (!today || !date) return <div className={journalShellClass} />;
  return (
    <JournalDay
      date={date}
      today={today}
      onOpenToday={() => setDate(today)}
    />
  );
}
