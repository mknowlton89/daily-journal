import type { Session } from "next-auth";
import { getUserById } from "@/app/lib/models/UserModel";
import { billingNotice, canWriteJournal, snapshotFromRecord } from "@/lib/billing";
import { stripeConfigured, syncCustomerSubscription } from "@/lib/stripe-billing";
import { withAuthAndDB } from "@/lib/with-auth-and-db";

export const GET = withAuthAndDB(async (session: Session) => {
  const userId = session.user?.userId;
  if (!userId) return Response.json({ message: "Unauthorized" }, { status: 401 });

  const configured = stripeConfigured();
  let user = await getUserById(userId);
  if (configured && user?.stripeCustomerId) {
    try {
      user = (await syncCustomerSubscription(userId)) ?? user;
    } catch (error) {
      console.error("Could not refresh the Stripe subscription:", error);
    }
  }

  const snapshot = snapshotFromRecord(user, configured);
  return Response.json({
    ...snapshot,
    canWrite: canWriteJournal(snapshot),
    notice: billingNotice(snapshot),
  });
});
