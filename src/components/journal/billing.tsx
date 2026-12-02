"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSession } from "next-auth/react";
import {
  billingNotice,
  canWriteJournal,
  priceLabel,
  type BillingAction,
  type BillingNotice,
  type BillingSnapshot,
} from "@/lib/billing";
import { journalMutedClass } from "./shell";

type BillingState = BillingSnapshot & {
  loading: boolean;
  canWrite: boolean;
  notice: BillingNotice | null;
  busy: BillingAction | null;
  error: string;
  open: (action: BillingAction) => Promise<void>;
};

const EMPTY: BillingSnapshot = {
  configured: false,
  status: null,
  interval: null,
  trialEndsAt: null,
  currentPeriodEnd: null,
  cancelAtPeriodEnd: false,
  trialAvailable: true,
};

const BillingContext = createContext<BillingState | null>(null);

export function BillingProvider({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const [snapshot, setSnapshot] = useState<BillingSnapshot>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<BillingAction | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/auth/billing");
    if (!res.ok) throw new Error("Could not load billing.");
    const data = (await res.json()) as BillingSnapshot;
    setSnapshot({
      configured: Boolean(data.configured),
      status: data.status ?? null,
      interval: data.interval === "year" || data.interval === "month" ? data.interval : null,
      trialEndsAt: data.trialEndsAt ?? null,
      currentPeriodEnd: data.currentPeriodEnd ?? null,
      cancelAtPeriodEnd: Boolean(data.cancelAtPeriodEnd),
      trialAvailable: Boolean(data.trialAvailable),
    });
  }, []);

  useEffect(() => {
    if (status !== "authenticated") {
      setLoading(status === "loading");
      return;
    }
    let ignore = false;
    setLoading(true);
    load()
      .catch(() => {
        if (!ignore) setError("Could not load billing.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    const repeat =
      window.location.search.includes("billing=success")
        ? [1500, 4000].map((delay) => window.setTimeout(() => void load().catch(() => undefined), delay))
        : [];
    return () => {
      ignore = true;
      repeat.forEach((timer) => window.clearTimeout(timer));
    };
  }, [status, load]);

  const open = useCallback(async (action: BillingAction) => {
    setBusy(action);
    setError("");
    try {
      const portal = action === "portal";
      const res = await fetch(portal ? "/api/auth/billing/portal" : "/api/auth/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: portal
          ? undefined
          : JSON.stringify({ interval: action === "checkout-year" ? "year" : "month" }),
      });
      const data = (await res.json().catch(() => null)) as {
        url?: string;
        message?: string;
        started?: boolean;
      } | null;
      if (res.ok && data?.started) {
        await load();
        setBusy(null);
        return;
      }
      if (!res.ok || !data?.url) {
        setError(data?.message || "Could not open billing.");
        setBusy(null);
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Could not open billing.");
      setBusy(null);
    }
  }, [load]);

  const value = useMemo<BillingState>(
    () => ({
      ...snapshot,
      loading,
      canWrite: canWriteJournal(snapshot),
      notice: billingNotice(snapshot),
      busy,
      error,
      open,
    }),
    [snapshot, loading, busy, error, open]
  );

  return <BillingContext.Provider value={value}>{children}</BillingContext.Provider>;
}

export function useBilling() {
  const value = useContext(BillingContext);
  if (!value) {
    throw new Error("useBilling must be used inside BillingProvider");
  }
  return value;
}

export function BillingBanner() {
  const billing = useBilling();
  const ref = useRef<HTMLDivElement>(null);
  const notice = billing.loading ? null : billing.notice;

  useEffect(() => {
    const node = ref.current;
    if (!node) {
      document.documentElement.style.removeProperty("--billing-banner-offset");
      return;
    }
    const apply = () => {
      document.documentElement.style.setProperty(
        "--billing-banner-offset",
        `${node.offsetHeight}px`
      );
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(node);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--billing-banner-offset");
    };
  }, [notice]);

  if (!notice) return null;

  return (
    <div
      ref={ref}
      className="sticky top-0 z-30 border-b border-[#8f3d36]/20 bg-[#f8ebe8] px-4 py-1.5 text-[#1c1916] sm:px-6 dark:border-[#8f3d36]/40 dark:bg-[#2a1714] dark:text-[#f3efe6]"
    >
      <div className="mx-auto flex w-full max-w-[48rem] items-center justify-between gap-3">
        <p className="text-sm">{notice.title}</p>
        <BillingActions actions={notice.actions} compact />
      </div>
    </div>
  );
}

export function BillingActions({
  actions,
  compact = false,
}: {
  actions: BillingAction[];
  compact?: boolean;
}) {
  const billing = useBilling();
  return (
    <div className={compact ? "shrink-0" : "flex shrink-0 flex-col gap-2"}>
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <button
            key={action}
            type="button"
            className={
              compact
                ? "cursor-pointer text-sm font-medium underline disabled:opacity-50"
                : "cursor-pointer rounded-full bg-[#1c1916] px-4 py-2 text-sm text-[#f6f4f0] disabled:opacity-50 dark:bg-[#f3efe6] dark:text-[#1c1916]"
            }
            disabled={billing.busy !== null}
            onClick={() => void billing.open(action)}
          >
            {billing.busy === action ? "Opening…" : actionLabel(action, compact)}
          </button>
        ))}
      </div>
      {billing.error && (
        <p className={`text-sm text-[#8f3d36] ${compact ? "mt-0.5" : ""}`}>{billing.error}</p>
      )}
    </div>
  );
}

export function planSummary(billing: BillingSnapshot) {
  if (!billing.status || billing.status === "incomplete" || billing.status === "incomplete_expired") {
    return billing.trialAvailable
      ? "14-day free trial, then $2.99 a month or $29 a year."
      : "No active plan. The journal is read-only until you subscribe.";
  }
  if (billing.status === "trialing") {
    const end = billing.trialEndsAt
      ? new Date(billing.trialEndsAt).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        })
      : "the trial ends";
    return `Free trial through ${end}. Add a card before then to keep it at ${priceLabel(billing.interval)}.`;
  }
  if (billing.status === "past_due") {
    return "The last card payment failed. Update the card in Stripe to keep the plan.";
  }
  if (billing.status === "canceled" || billing.status === "unpaid" || billing.status === "paused") {
    return "This plan has ended. The journal is read-only.";
  }
  const renews = billing.currentPeriodEnd
    ? new Date(billing.currentPeriodEnd).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      })
    : null;
  const ending = billing.cancelAtPeriodEnd ? "Ends" : "Renews";
  return `${priceLabel(billing.interval)}${renews ? `. ${ending} ${renews}` : ""}.`;
}

function actionLabel(action: BillingAction, compact = false) {
  if (action === "portal") return compact ? "Manage" : "Manage subscription";
  return compact ? "Start" : "Start subscription";
}

export function planActions(billing: BillingSnapshot): BillingAction[] {
  const ended =
    !billing.status ||
    billing.status === "canceled" ||
    billing.status === "unpaid" ||
    billing.status === "paused" ||
    billing.status === "incomplete" ||
    billing.status === "incomplete_expired";
  return ended ? ["checkout-month"] : ["portal"];
}

export function PlanSection() {
  const billing = useBilling();
  if (billing.loading || !billing.configured) return null;

  return (
    <section className="mt-4 rounded-2xl border border-black/10 bg-white/80 p-5 shadow-sm dark:border-white/10 dark:bg-[#1c1c1a]">
      <h2 className="text-base font-medium">Plan</h2>
      <p className={`${journalMutedClass} mt-1 text-sm leading-6`}>{planSummary(billing)}</p>
      <div className="mt-5 flex justify-end border-t border-black/10 pt-4 dark:border-white/10">
        <BillingActions actions={planActions(billing)} />
      </div>
    </section>
  );
}
