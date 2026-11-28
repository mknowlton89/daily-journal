import { afterEach, describe, expect, it, vi } from "vitest";
import { trackProduct } from "@/lib/telemetry";

describe("trackProduct", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("sends nothing when the GrowthBook key is unset", async () => {
    vi.stubEnv("GROWTHBOOK_CLIENT_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await trackProduct("user-1", [{ name: "signup", properties: { method: "password" } }]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the user id and event, and leaves the journal out", async () => {
    vi.stubEnv("GROWTHBOOK_CLIENT_KEY", "sdk-test");
    vi.stubEnv("GROWTHBOOK_INGEST_HOST", "https://ingest.example");
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await trackProduct("user-1", [
      { name: "page_view", properties: { page: "day" } },
    ]);

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://ingest.example/track?client_key=sdk-test");
    expect(JSON.parse(String(init.body))).toEqual([
      {
        event_name: "page_view",
        properties: { page: "day" },
        attributes: { user_id: "user-1" },
      },
    ]);
  });
});
