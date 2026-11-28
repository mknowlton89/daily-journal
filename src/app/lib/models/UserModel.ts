import mongoose from "mongoose";
import uniqid from "uniqid";
import { normalizeEmail } from "@/lib/auth-input";
import { AccountTheme, UserInterface } from "../types/users";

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
  dateCreated: Date,
  dateUpdated: Date,
});

if (mongoose.models.User && !mongoose.models.User.schema.path("theme")) {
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
