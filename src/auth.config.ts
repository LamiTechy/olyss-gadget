import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

export const googleEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
);

/**
 * Edge-safe Auth.js config. No database or Node-only imports here, because the
 * proxy (Next 16 middleware) loads this file to read the session JWT.
 */
export const authConfig = {
  providers: googleEnabled
    ? [
        Google({
          clientId: process.env.AUTH_GOOGLE_ID,
          clientSecret: process.env.AUTH_GOOGLE_SECRET,
        }),
      ]
    : [],
  pages: {
    signIn: "/login",
  },
  session: { strategy: "jwt" },
  trustHost: true,
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        const u = user as { id?: string; role?: string };
        token.uid = u.id ?? token.sub;
        token.role = u.role === "admin" ? "admin" : "customer";
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.uid ?? token.sub ?? "");
        session.user.role = token.role === "admin" ? "admin" : "customer";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
