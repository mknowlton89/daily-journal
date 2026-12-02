import type { Session } from "next-auth";
import { getUserById } from "@/app/lib/models/UserModel";
import { ensureCustomer, getStripe } from "@/lib/stripe-billing";
import { withAuthAndDB } from "@/lib/with-auth-and-db";

export const POST = withAuthAndDB(async (session: Session, request: Request) => {
  const userId = session.user?.userId;
  if (!userId) return Response.json({ message: "Unauthorized" }, { status: 401 });

  const stripe = getStripe();
  if (!stripe) {
    return Response.json({ message: "Billing is not configured." }, { status: 503 });
  }

  const user = await getUserById(userId);
  if (!user?.email) return Response.json({ message: "Account not found" }, { status: 404 });

  const customer = await ensureCustomer({
    id: user.id,
    email: user.email,
    name: user.name,
    stripeCustomerId: user.stripeCustomerId,
  });
  const origin = process.env.NEXTAUTH_URL?.replace(/\/$/, "") || new URL(request.url).origin;
  const configuration = process.env.STRIPE_PORTAL_CONFIGURATION;
  const portal = await stripe.billingPortal.sessions.create({
    customer,
    return_url: `${origin}/profile`,
    ...(configuration ? { configuration } : {}),
  });
  return Response.json({ url: portal.url });
});
