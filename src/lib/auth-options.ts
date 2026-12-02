import type { NextAuthOptions } from "next-auth";
import type { Profile } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { createUser, deleteUserById, getUserByEmail } from "../app/lib/models/UserModel";
import { startCardlessTrial } from "./stripe-billing";
import { connectDB } from "../app/lib/mongodb";
import {
  googleSignInDecision,
  normalizeEmail,
  normalizeName,
  readAccountTheme,
  readPassword,
} from "./auth-input";
import { trackProduct } from "./telemetry";

type GoogleProfile = Profile & { email_verified?: boolean };

function accountUser(user: {
  id: string;
  email: string;
  name?: string | null;
  theme?: unknown;
}): {
  id: string;
  email: string;
  name: string | null;
  theme: "light" | "dark" | "system" | null;
} {
  return {
    id: user.id,
    email: user.email,
    name: user.name ?? null,
    theme: readAccountTheme(user.theme),
  };
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt" as const,
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: {},
        password: {},
      },
      async authorize(credentials) {
        try {
          const email = normalizeEmail(credentials?.email);
          const password = readPassword(credentials?.password);
          if (!email || !password) return null;
          await connectDB();
          const user = await getUserByEmail(email);
          if (!user?.password) return null;
          const isValidPassword = await bcrypt.compare(password, user.password);
          if (!isValidPassword) return null;
          return accountUser(user);
        } catch {
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;
      const googleProfile = profile as GoogleProfile | undefined;
      if (googleProfile?.email_verified === false) return false;
      const email = normalizeEmail(googleProfile?.email);
      if (!email) return false;
      await connectDB();
      const existingUser = await getUserByEmail(email);
      const decision = googleSignInDecision(existingUser);
      if (decision === "deny") return false;
      if (decision === "create") {
        const created = await createUser({
          name: normalizeName(googleProfile?.name) ?? "",
          email,
        });
        try {
          await startCardlessTrial(created);
        } catch (error) {
          await deleteUserById(created.id);
          console.error("Could not start the free trial:", error);
          return false;
        }
        await trackProduct(created.id, [
          { name: "signup", properties: { method: "google" } },
        ]);
      }
      return true;
    },

    async jwt({ token, user, account, trigger, session }) {
      if (trigger === "update") {
        const next = session as { name?: unknown; theme?: unknown } | undefined;
        if (typeof next?.name === "string") token.name = next.name;
        const theme = readAccountTheme(next?.theme);
        if (theme) token.theme = theme;
        return token;
      }
      if (account?.provider === "google" && token.email) {
        await connectDB();
        const existingUser = await getUserByEmail(token.email);
        if (existingUser) {
          token.userId = existingUser.id;
          token.name = existingUser.name;
          token.email = existingUser.email;
          const theme = readAccountTheme(existingUser.theme);
          if (theme) token.theme = theme;
        }
        return token;
      }
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
        token.userId = user.id;
        if (user.theme) token.theme = user.theme;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user = {
          email: token.email as string,
          name: token.name as string | undefined,
          image: token.picture as string | undefined,
          userId: token.userId as string | undefined,
          theme: readAccountTheme(token.theme) ?? undefined,
        };
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
};
