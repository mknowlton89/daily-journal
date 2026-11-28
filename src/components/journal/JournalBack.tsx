"use client";

import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { previousJournalPath } from "./journal-back";
import { journalMutedClass } from "./shell";

export default function JournalBack() {
  const router = useRouter();
  const pathname = usePathname();

  function goBack() {
    router.push(previousJournalPath(pathname));
  }

  return (
    <button
      type="button"
      onClick={goBack}
      className={`${journalMutedClass} flex items-center gap-1 text-sm hover:text-[#1c1916] dark:hover:text-[#f3efe6]`}
    >
      <ChevronLeft className="size-4" />
      Back
    </button>
  );
}
