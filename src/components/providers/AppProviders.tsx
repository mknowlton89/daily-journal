"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { SessionProvider } from "next-auth/react";
import AccountTheme from "@/components/journal/AccountTheme";
import { noteJournalPath } from "@/components/journal/journal-back";
import { Provider as ThemeProvider } from "@/components/providers/ThemeProvider";
import ProtectedPage from "@/components/ui/ProtectedPage";

function JournalPathHistory() {
  const pathname = usePathname();
  useEffect(() => {
    noteJournalPath(pathname);
  }, [pathname]);
  return null;
}

export default function AppProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider>
      <SessionProvider>
        <JournalPathHistory />
        <AccountTheme />
        <ProtectedPage>{children}</ProtectedPage>
      </SessionProvider>
    </ThemeProvider>
  );
}
