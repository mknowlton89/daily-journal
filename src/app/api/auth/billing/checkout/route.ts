import type { Session } from "next-auth";
import { getUserById } from "@/app/lib/models/UserModel";
import {
  ensureCustomer,
  getStripe,
  priceIdFor,
  startCardlessTrial,
} from "@/lib/stripe-billing";
import { withAuthAndDB } from "@/lib/with-auth-and-db";

export const POST = withAuthAndDB(async (session: Session, request: Request) => {
  const userId = session.user?.userId;
  if (!userId) return Response.json({ message: "Unauthorized" }, { status: 401 });

  const stripe = getStripe();
  if (!stripe) {
    return Response.json({ message: "Billing is not configured." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as { interval?: unknown } | null;
  const interval = body?.interval === "year" ? "year" : body?.interval === "month" ? "month" : null;
  if (!interval) {
    return Response.json({ message: "Choose monthly or yearly." }, { status: 400 });
  }

  const price = priceIdFor(interval);
  if (!price) {
    return Response.json({ message: "Billing prices are not configured." }, { status: 503 });
  }

  const user = await getUserById(userId);
  if (!user?.email) return Response.json({ message: "Account not found" }, { status: 404 });

  if (!user.trialUsed) {
    await startCardlessTrial(user);
    return Response.json({ started: true });
  }

  const customer = await ensureCustomer({
    id: user.id,
    email: user.email,
    name: user.name,
    stripeCustomerId: user.stripeCustomerId,
  });
  const origin = appOrigin(request);
  const sessionCheckout = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: user.id,
    managed_payments: { enabled: false },
    line_items: [{ price, quantity: 1 }],
    subscription_data: {
      metadata: { userId: user.id },
    },
    success_url: `${origin}/?billing=success`,
    cancel_url: `${origin}/?billing=cancelled`,
    allow_promotion_codes: false,
  });

  if (!sessionCheckout.url) {
    return Response.json({ message: "Could not start checkout." }, { status: 502 });
  }
  return Response.json({ url: sessionCheckout.url });
});

function appOrigin(request: Request) {
  const configured = process.env.NEXTAUTH_URL?.replace(/\/$/, "");
  if (configured) return configured;
  return new URL(request.url).origin;
}
