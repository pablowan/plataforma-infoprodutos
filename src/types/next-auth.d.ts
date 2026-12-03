import type { DefaultSession } from "next-auth";

type AppUserRole = "PRODUCER" | "BUYER" | "ADMIN";

declare module "next-auth" {
  interface User {
    role?: AppUserRole;
  }

  interface Session {
    user: {
      id: string;
      role: AppUserRole;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: AppUserRole;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    role?: AppUserRole;
  }
}
