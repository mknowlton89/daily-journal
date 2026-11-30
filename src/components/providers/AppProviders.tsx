"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { SessionProvider } from "next-auth/react";
import AccountTheme from "@/components/journal/AccountTheme";
import { BillingBanner, BillingProvider } from "@/components/journal/billing";
import PageView from "@/components/journal/PageView";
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
        <BillingProvider>
          <JournalPathHistory />
          <PageView />
          <AccountTheme />
          <ProtectedPage>
            <BillingBanner />
            {children}
          </ProtectedPage>
        </BillingProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
