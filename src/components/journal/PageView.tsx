"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { pageViewName } from "@/lib/page-view";

export default function PageView() {
  const pathname = usePathname();
  const page = pageViewName(pathname);

  useEffect(() => {
    if (!page) return;
    void fetch("/api/telemetry/page", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page }),
      keepalive: true,
    });
  }, [page]);

  return null;
}
