import Stripe from "stripe";
import { TRIAL_DAYS, type BillingInterval } from "@/lib/billing";
import { saveUserBilling, getUserById, getUserByStripeCustomer } from "@/app/lib/models/UserModel";

let stripeClient: Stripe | null = null;

export function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!stripeClient) stripeClient = new Stripe(key);
  return stripeClient;
}

export function priceIdFor(interval: BillingInterval) {
  return interval === "year"
    ? process.env.STRIPE_PRICE_YEARLY
    : process.env.STRIPE_PRICE_MONTHLY;
}

export async function syncCustomerSubscription(userId: string) {
  const stripe = getStripe();
  const user = await getUserById(userId);
  if (!stripe || !user?.stripeCustomerId) return user;

  const listed = await stripe.subscriptions.list({
    customer: user.stripeCustomerId,
    status: "all",
    limit: 10,
  });
  const subscription = pickSubscription(listed.data);
  if (!subscription) return user;
  return saveSubscription(userId, subscription);
}

export async function saveSubscription(userId: string, subscription: Stripe.Subscription) {
  const item = subscription.items.data[0];
  const price = item?.price;
  const recurring = price && typeof price !== "string" ? price.recurring : null;
  const interval = recurring?.interval;
  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;

  return saveUserBilling(userId, {
    stripeCustomerId: customerId,
    stripeSubscriptionId: subscription.id,
    subscriptionStatus: subscription.status,
    subscriptionInterval:
      interval === "year" ? "year" : interval === "month" ? "month" : null,
    trialEndsAt: subscription.trial_end ? new Date(subscription.trial_end * 1000) : null,
    currentPeriodEnd: item?.current_period_end
      ? new Date(item.current_period_end * 1000)
      : null,
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
    trialUsed: true,
  });
}

export async function userIdForSubscription(subscription: Stripe.Subscription) {
  if (subscription.metadata?.userId) return subscription.metadata.userId;
  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;
  const user = await getUserByStripeCustomer(customerId);
  return user?.id ?? null;
}

export async function ensureCustomer(user: {
  id: string;
  email: string;
  name?: string | null;
  stripeCustomerId?: string | null;
}) {
  const stripe = getStripe();
  if (!stripe) throw new Error("Stripe is not configured");
  if (user.stripeCustomerId) return user.stripeCustomerId;

  const customer = await stripe.customers.create({
    email: user.email,
    name: user.name || undefined,
    metadata: { userId: user.id },
  });
  await saveUserBilling(user.id, { stripeCustomerId: customer.id });
  return customer.id;
}

export function trialPeriodDays(trialUsed: boolean | null | undefined) {
  return trialUsed ? undefined : TRIAL_DAYS;
}

const OPEN_SUBSCRIPTION = new Set(["trialing", "active", "past_due"]);

export async function startCardlessTrial(user: {
  id: string;
  email: string;
  name?: string | null;
  trialUsed?: boolean | null;
  stripeCustomerId?: string | null;
  subscriptionStatus?: string | null;
}) {
  const stripe = getStripe();
  if (!stripe || user.trialUsed) return null;
  if (user.subscriptionStatus && OPEN_SUBSCRIPTION.has(user.subscriptionStatus)) return null;

  const price = priceIdFor("month");
  if (!price) throw new Error("Billing prices are not configured");

  const customer = await ensureCustomer(user);
  const subscription = await stripe.subscriptions.create({
    customer,
    items: [{ price }],
    trial_period_days: TRIAL_DAYS,
    trial_settings: {
      end_behavior: { missing_payment_method: "cancel" },
    },
    metadata: { userId: user.id },
  });
  return saveSubscription(user.id, subscription);
}

function pickSubscription(subscriptions: Stripe.Subscription[]) {
  const rank: Record<string, number> = {
    active: 0,
    trialing: 1,
    past_due: 2,
    unpaid: 3,
    paused: 4,
    canceled: 5,
  };
  return [...subscriptions].sort(
    (left, right) => (rank[left.status] ?? 9) - (rank[right.status] ?? 9)
  )[0];
}
