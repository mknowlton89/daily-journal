"use client";

import { useEffect, useState } from "react";
import { formatEntryDateKey } from "@/lib/dates";

export function useClientToday() {
  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setToday(formatEntryDateKey(new Date()));
    sync();
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", sync);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", sync);
    };
  }, []);

  return today;
}
