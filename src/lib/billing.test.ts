import { describe, expect, it } from "vitest";
import { billingNotice, canWriteJournal, type BillingSnapshot } from "@/lib/billing";

const now = new Date("2026-11-29T00:00:00.000Z");

function snapshot(overrides: Partial<BillingSnapshot> = {}): BillingSnapshot {
  return {
    configured: true,
    status: "active",
    interval: "month",
    trialEndsAt: null,
    currentPeriodEnd: "2026-12-29T00:00:00.000Z",
    cancelAtPeriodEnd: false,
    trialAvailable: false,
    ...overrides,
  };
}

describe("canWriteJournal", () => {
  it("stays open when Stripe is not configured", () => {
    expect(canWriteJournal(snapshot({ configured: false, status: null }))).toBe(true);
  });

  it("allows writing during a trial, an active plan, and a failed card that is still retrying", () => {
    expect(canWriteJournal(snapshot({ status: "trialing" }))).toBe(true);
    expect(canWriteJournal(snapshot({ status: "active" }))).toBe(true);
    expect(canWriteJournal(snapshot({ status: "past_due" }))).toBe(true);
  });

  it("is read-only without a subscription or after cancellation", () => {
    expect(canWriteJournal(snapshot({ status: null }))).toBe(false);
    expect(canWriteJournal(snapshot({ status: "canceled" }))).toBe(false);
    expect(canWriteJournal(snapshot({ status: "unpaid" }))).toBe(false);
  });
});

describe("billingNotice", () => {
  it("stays quiet when there is no subscription to manage", () => {
    expect(billingNotice(snapshot({ status: null, trialAvailable: true }), now)).toBeNull();
  });

  it("warns near the end of a trial", () => {
    const notice = billingNotice(
      snapshot({
        status: "trialing",
        trialEndsAt: "2026-12-01T00:00:00.000Z",
      }),
      now
    );
    expect(notice?.title).toBe("Free trial ends in 2 days.");
    expect(notice?.actions).toEqual(["portal"]);
  });

  it("stays quiet early in a trial", () => {
    expect(
      billingNotice(
        snapshot({ status: "trialing", trialEndsAt: "2026-12-20T00:00:00.000Z" }),
        now
      )
    ).toBeNull();
  });

  it("warns when the card fails and when the plan is ending", () => {
    expect(billingNotice(snapshot({ status: "past_due" }), now)?.title).toBe(
      "Card payment failed."
    );
    expect(
      billingNotice(snapshot({ status: "active", cancelAtPeriodEnd: true }), now)?.title
    ).toBe("Subscription ends December 29, 2026.");
  });

  it("explains the read-only journal after cancellation", () => {
    const notice = billingNotice(snapshot({ status: "canceled" }), now);
    expect(notice?.title).toBe("Subscription canceled. This journal is read-only.");
    expect(notice?.actions).toEqual(["checkout-month"]);
  });
});
