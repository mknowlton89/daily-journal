const DEFAULT_INGEST_HOST = "https://us-east-1.gb-ingest.com";
let reportedRejectedEvents = false;

export type ProductEvent = {
  name:
    | "signup"
    | "entry_created"
    | "entry_deleted"
    | "journal_exported"
    | "account_deleted"
    | "prompt_created"
    | "prompt_deleted"
    | "prompt_starred"
    | "prompt_unstarred"
    | "page_view";
  properties?: Record<string, string | number | boolean>;
};

/**
 * Sends product events to the GrowthBook managed warehouse.
 * Does nothing when GROWTHBOOK_CLIENT_KEY is unset, so a self-hosted
 * copy sends no telemetry until someone adds the key.
 */
export async function trackProduct(
  userId: string | undefined,
  events: ProductEvent[]
) {
  const clientKey = process.env.GROWTHBOOK_CLIENT_KEY;
  if (!clientKey || events.length === 0) return;

  const host = (process.env.GROWTHBOOK_INGEST_HOST || DEFAULT_INGEST_HOST).replace(
    /\/$/,
    ""
  );
  const attributes = userId ? { user_id: userId } : undefined;

  try {
    const response = await fetch(
      `${host}/track?client_key=${encodeURIComponent(clientKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          events.map((event) => ({
            event_name: event.name,
            properties: event.properties,
            attributes,
          }))
        ),
        signal: AbortSignal.timeout(1500),
      }
    );
    if (!response.ok && !reportedRejectedEvents) {
      reportedRejectedEvents = true;
      console.warn(
        "GrowthBook did not accept product events. Create a managed warehouse for this SDK key, and set GROWTHBOOK_INGEST_HOST if the region is not us-east-1."
      );
    }
  } catch {
    // A missed event should not fail the journal action that produced it.
  }
}
