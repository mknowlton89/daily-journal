"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          background: "#f6f4f0",
          color: "#1c1c1a",
          fontFamily: "Georgia, serif",
        }}
      >
        <main style={{ maxWidth: "32rem", margin: "0 auto", padding: "6rem 1.5rem" }}>
          <h1 style={{ fontSize: "1.75rem", fontWeight: 500 }}>Something went wrong.</h1>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              marginTop: "1.5rem",
              background: "transparent",
              border: 0,
              padding: 0,
              color: "inherit",
              textDecoration: "underline",
              cursor: "pointer",
              font: "inherit",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
