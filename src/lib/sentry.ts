import * as Sentry from "@sentry/nextjs";

function dsnFor(runtime: "server" | "browser") {
  if (runtime === "browser") return process.env.NEXT_PUBLIC_SENTRY_DSN;
  return process.env.SENTRY_DSN;
}

export function initErrorTracking(runtime: "server" | "browser") {
  const dsn = dsnFor(runtime);
  if (!dsn) return;

  Sentry.init({
    dsn,
    tracesSampleRate: 0,
    beforeBreadcrumb(breadcrumb) {
      const url = breadcrumb.data?.url;
      if (typeof url === "string" && url.includes("client_key=")) {
        breadcrumb.data = {
          ...breadcrumb.data,
          url: url.replace(/client_key=[^&]+/, "client_key=redacted"),
        };
      }
      return breadcrumb;
    },
    beforeSend(event) {
      if (event.request) {
        delete event.request.cookies;
        delete event.request.data;
        delete event.request.headers;
        delete event.request.query_string;
      }
      if (event.user) event.user = { id: event.user.id };
      return event;
    },
  });
}

export function captureError(error: unknown) {
  if (!process.env.SENTRY_DSN && !process.env.NEXT_PUBLIC_SENTRY_DSN) return;
  Sentry.captureException(error);
}
