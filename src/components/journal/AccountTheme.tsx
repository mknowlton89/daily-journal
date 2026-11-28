"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useTheme } from "next-themes";

export default function AccountTheme() {
  const { data, status } = useSession();
  const { setTheme } = useTheme();
  const theme = data?.user?.theme;

  useEffect(() => {
    if (status !== "authenticated" || !theme) return;
    setTheme(theme);
  }, [status, theme, setTheme]);

  return null;
}
