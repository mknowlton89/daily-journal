import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      email: string;
      name?: string | null;
      image?: string | null;
      userId?: string;
      theme?: "light" | "dark" | "system";
    };
  }

  interface User {
    id: string;
    email: string;
    name?: string | null;
    theme?: "light" | "dark" | "system" | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    userId?: string;
    theme?: "light" | "dark" | "system";
  }
}

