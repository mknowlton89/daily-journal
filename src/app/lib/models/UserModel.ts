import mongoose from "mongoose";
import uniqid from "uniqid";
import { normalizeEmail } from "@/lib/auth-input";
import { AccountTheme, SubscriptionInterval, UserInterface } from "../types/users";

const UserSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
  },
  name: String,
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: false,
  },
  theme: {
    type: String,
    enum: ["light", "dark", "system"],
    required: false,
  },
  stripeCustomerId: String,
  stripeSubscriptionId: String,
  subscriptionStatus: String,
  subscriptionInterval: {
    type: String,
    enum: ["month", "year"],
    required: false,
  },
  trialEndsAt: Date,
  currentPeriodEnd: Date,
  cancelAtPeriodEnd: Boolean,
  trialUsed: Boolean,
  dateCreated: Date,
  dateUpdated: Date,
});

const cachedUser = mongoose.models.User;
if (
  cachedUser &&
  (!cachedUser.schema.path("theme") || !cachedUser.schema.path("stripeCustomerId"))
) {
  mongoose.deleteModel("User");
}

const User = mongoose.models.User || mongoose.model("User", UserSchema);

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getUserByEmail(email: string) {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;

  const exact = await User.findOne({ email: normalized });
  if (exact) return exact;

  const matches = await User.find({
    email: { $regex: `^${escapeRegex(normalized)}$`, $options: "i" },
  }).limit(2);
  if (matches.length !== 1) return null;

  const legacy = matches[0];
  if (legacy.email !== normalized) {
    const taken = await User.findOne({ email: normalized });
    if (!taken) {
      legacy.email = normalized;
      await legacy.save();
    }
  }
  return legacy;
}

export function createUser(
  user: Omit<UserInterface, "id" | "dateCreated" | "dateUpdated">
) {
  return User.create({
    id: uniqid(),
    dateCreated: new Date(),
    dateUpdated: new Date(),
    ...user,
  });
}

export function getUserById(id: string) {
  return User.findOne({ id });
}

export function updateUserAccount(
  id: string,
  changes: { name?: string; theme?: AccountTheme }
) {
  const $set: { name?: string; theme?: AccountTheme; dateUpdated: Date } = {
    dateUpdated: new Date(),
  };
  if (changes.name !== undefined) $set.name = changes.name;
  if (changes.theme !== undefined) $set.theme = changes.theme;
  return User.findOneAndUpdate({ id }, { $set }, { new: true });
}

export function deleteUserById(id: string) {
  return User.deleteOne({ id });
}

export function getUserByStripeCustomer(stripeCustomerId: string) {
  return User.findOne({ stripeCustomerId });
}

export function saveUserBilling(
  id: string,
  billing: {
    stripeCustomerId?: string | null;
    stripeSubscriptionId?: string | null;
    subscriptionStatus?: string | null;
    subscriptionInterval?: SubscriptionInterval | null;
    trialEndsAt?: Date | null;
    currentPeriodEnd?: Date | null;
    cancelAtPeriodEnd?: boolean;
    trialUsed?: boolean;
  }
) {
  return User.findOneAndUpdate(
    { id },
    { $set: { ...billing, dateUpdated: new Date() } },
    { new: true }
  );
}
