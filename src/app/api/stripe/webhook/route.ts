import Stripe from "stripe";
import { connectDB } from "@/app/lib/mongodb";
import {
  getStripe,
  saveSubscription,
  userIdForSubscription,
} from "@/lib/stripe-billing";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) {
    return Response.json({ message: "Billing is not configured." }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return Response.json({ message: "Missing Stripe signature." }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch (error) {
    console.error("Stripe webhook signature failed:", error);
    return Response.json({ message: "Invalid Stripe signature." }, { status: 400 });
  }

  try {
    await connectDB();
    await applyEvent(stripe, event);
  } catch (error) {
    console.error("Stripe webhook failed:", error);
    return Response.json({ message: "Webhook failed." }, { status: 500 });
  }

  return Response.json({ received: true });
}

async function applyEvent(stripe: Stripe, event: Stripe.Event) {
  if (
    event.type === "customer.subscription.created" ||
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.deleted"
  ) {
    const subscription = event.data.object;
    const userId = await userIdForSubscription(subscription);
    if (userId) await saveSubscription(userId, subscription);
    return;
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const userId = session.client_reference_id;
    const subscriptionId =
      typeof session.subscription === "string"
        ? session.subscription
        : session.subscription?.id;
    if (!userId || !subscriptionId) return;
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    await saveSubscription(userId, subscription);
  }
}
