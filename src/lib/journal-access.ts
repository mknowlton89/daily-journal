import { getUserById } from "@/app/lib/models/UserModel";
import { canWriteJournal, snapshotFromRecord } from "@/lib/billing";
import { stripeConfigured } from "@/lib/stripe-billing";

export async function readOnlyResponse(userId: string) {
  const user = await getUserById(userId);
  const snapshot = snapshotFromRecord(user, stripeConfigured());
  if (canWriteJournal(snapshot)) return null;
  return Response.json(
    { error: "This journal is read-only." },
    { status: 403 }
  );
}
