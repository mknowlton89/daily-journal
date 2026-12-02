export const TRIAL_DAYS = 14;
export const TRIAL_WARNING_DAYS = 3;

export type BillingInterval = "month" | "year";
export type BillingAction = "checkout-month" | "checkout-year" | "portal";

export type BillingSnapshot = {
  configured: boolean;
  status: string | null;
  interval: BillingInterval | null;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  trialAvailable: boolean;
};

export type BillingNotice = {
  tone: "info" | "warning";
  title: string;
  body: string;
  actions: BillingAction[];
};

const WRITABLE = new Set(["trialing", "active", "past_due"]);

export function canWriteJournal(snapshot: Pick<BillingSnapshot, "configured" | "status">) {
  if (!snapshot.configured) return true;
  return WRITABLE.has(snapshot.status ?? "");
}

export function billingNotice(
  snapshot: BillingSnapshot,
  now = new Date()
): BillingNotice | null {
  if (!snapshot.configured) return null;

  const status = snapshot.status;
  if (!status || status === "incomplete" || status === "incomplete_expired") return null;

  if (status === "past_due") {
    return {
      tone: "warning",
      title: "Card payment failed.",
      body: "",
      actions: ["portal"],
    };
  }

  if (status === "canceled" || status === "unpaid" || status === "paused") {
    return {
      tone: "warning",
      title: "Subscription canceled. This journal is read-only.",
      body: "",
      actions: ["checkout-month"],
    };
  }

  if (snapshot.cancelAtPeriodEnd && (status === "active" || status === "trialing")) {
    const end = snapshot.currentPeriodEnd
      ? formatBillingDate(new Date(snapshot.currentPeriodEnd))
      : "the end of this period";
    return {
      tone: "warning",
      title: `Subscription ends ${end}.`,
      body: "",
      actions: ["portal"],
    };
  }

  if (status === "trialing") {
    const end = snapshot.trialEndsAt ? new Date(snapshot.trialEndsAt) : null;
    if (!end) return null;
    const days = Math.ceil((end.getTime() - now.getTime()) / 86_400_000);
    if (days > TRIAL_WARNING_DAYS) return null;
    return {
      tone: "warning",
      title: days <= 1 ? "Free trial ends today." : `Free trial ends in ${days} days.`,
      body: "",
      actions: ["portal"],
    };
  }

  return null;
}

export function formatBillingDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function priceLabel(interval: BillingInterval | null) {
  return interval === "year" ? "$29 a year" : "$2.99 a month";
}

export function snapshotFromRecord(record: {
  subscriptionStatus?: string | null;
  subscriptionInterval?: string | null;
  trialEndsAt?: Date | string | null;
  currentPeriodEnd?: Date | string | null;
  cancelAtPeriodEnd?: boolean | null;
  trialUsed?: boolean | null;
} | null, configured: boolean): BillingSnapshot {
  const interval = record?.subscriptionInterval;
  return {
    configured,
    status: record?.subscriptionStatus ?? null,
    interval: interval === "month" || interval === "year" ? interval : null,
    trialEndsAt: toIso(record?.trialEndsAt),
    currentPeriodEnd: toIso(record?.currentPeriodEnd),
    cancelAtPeriodEnd: Boolean(record?.cancelAtPeriodEnd),
    trialAvailable: !record?.trialUsed,
  };
}

function toIso(value: Date | string | null | undefined) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}
