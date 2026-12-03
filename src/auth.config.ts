import type { NextAuthConfig } from "next-auth";

/**
 * Configuração compartilhada e livre de dependências de banco.
 * É usada tanto pelo `src/auth.ts` (Node, com Prisma) quanto pelo `src/proxy.ts`.
 */
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  trustHost: true,
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        const role = token.role;
        session.user.role =
          role === "PRODUCER" || role === "BUYER" || role === "ADMIN" ? role : "PRODUCER";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
