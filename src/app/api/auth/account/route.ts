import type { Session } from "next-auth";
import { deleteEntriesForUser } from "@/app/lib/models/EntryModel";
import { deletePromptLibrary } from "@/app/lib/models/PromptLibraryModel";
import {
  deleteUserById,
  getUserById,
  updateUserAccount,
} from "@/app/lib/models/UserModel";
import {
  PROFILE_NAME_MAX_LENGTH,
  normalizeEmail,
  normalizeName,
  readAccountTheme,
} from "@/lib/auth-input";
import { getStripe } from "@/lib/stripe-billing";
import { trackProduct } from "@/lib/telemetry";
import { withAuthAndDB } from "@/lib/with-auth-and-db";

function accountResponse(user: { name?: string | null; email?: string | null; theme?: unknown }) {
  return {
    name: user.name ?? "",
    email: user.email ?? "",
    theme: readAccountTheme(user.theme),
  };
}

export const GET = withAuthAndDB(async (session: Session) => {
  const userId = session.user?.userId;
  if (!userId) return Response.json({ message: "Unauthorized" }, { status: 401 });

  const user = await getUserById(userId);
  if (!user) return Response.json({ message: "Account not found" }, { status: 404 });
  return Response.json(accountResponse(user));
});

export const PATCH = withAuthAndDB(async (session: Session, request: Request) => {
  const userId = session.user?.userId;
  if (!userId) return Response.json({ message: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    name?: unknown;
    theme?: unknown;
  } | null;
  if (!body || typeof body !== "object") {
    return Response.json({ message: "Enter a name or choose a theme." }, { status: 400 });
  }

  const changes: { name?: string; theme?: "light" | "dark" | "system" } = {};
  if ("name" in body) {
    const name = normalizeName(body.name, PROFILE_NAME_MAX_LENGTH);
    if (!name) {
      const entered = typeof body.name === "string" ? body.name.trim() : "";
      const message =
        entered.length > PROFILE_NAME_MAX_LENGTH
          ? "Names can be up to 32 characters."
          : "Enter a name.";
      return Response.json({ message }, { status: 400 });
    }
    changes.name = name;
  }
  if ("theme" in body) {
    const theme = readAccountTheme(body.theme);
    if (!theme) {
      return Response.json({ message: "Choose light, dark, or system." }, { status: 400 });
    }
    changes.theme = theme;
  }
  if (changes.name === undefined && changes.theme === undefined) {
    return Response.json({ message: "Enter a name or choose a theme." }, { status: 400 });
  }

  const user = await updateUserAccount(userId, changes);
  if (!user) return Response.json({ message: "Account not found" }, { status: 404 });
  return Response.json(accountResponse(user));
});

export const DELETE = withAuthAndDB(async (session: Session, request: Request) => {
  const userId = session.user?.userId;
  if (!userId) return Response.json({ message: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
  const email = normalizeEmail(body?.email);
  const user = await getUserById(userId);
  if (!user || !email || email !== normalizeEmail(user.email)) {
    return Response.json(
      { message: "Type your email address to delete this account." },
      { status: 400 }
    );
  }

  if (user.stripeSubscriptionId) {
    try {
      const stripe = getStripe();
      if (stripe) await stripe.subscriptions.cancel(user.stripeSubscriptionId);
    } catch (error) {
      console.error("Could not cancel the Stripe subscription:", error);
    }
  }

  await deleteEntriesForUser(userId);
  await deletePromptLibrary(userId);
  await deleteUserById(userId);
  await trackProduct(userId, [{ name: "account_deleted" }]);
  return Response.json({ ok: true });
});
