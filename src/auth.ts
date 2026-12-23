import NextAuth from "next-auth";
import type { Adapter } from "next-auth/adapters";
import Credentials from "next-auth/providers/credentials";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import * as schema from "@/db/schema";
import { authConfig } from "@/auth.config";

/**
 * The Drizzle adapter needs a ready database when it is constructed, but our
 * database opens lazily (PGlite locally, Neon in production) and constructing
 * it at import time would also break `next build`. This wrapper builds the
 * real adapter on first use and forwards every adapter call to it, so Auth.js
 * always talks to the live DB without paying for it up front.
 */
function lazyAdapter(): Adapter {
  let pending: Promise<Adapter> | null = null;
  const getAdapter = () => {
    if (!pending) {
      pending = (async () => {
        try {
          const db = await getDb();
          return DrizzleAdapter(db, {
            usersTable: schema.users,
            accountsTable: schema.accounts,
            sessionsTable: schema.sessions,
            verificationTokensTable: schema.verificationTokens,
          } as never);
        } catch (error) {
          pending = null; // allow a retry on the next call
          throw error;
        }
      })();
    }
    return pending;
  };

  return new Proxy({} as Adapter, {
    get(_target, prop) {
      return (...args: unknown[]) =>
        getAdapter().then((adapter) => {
          const fn = Reflect.get(adapter as object, prop);
          return typeof fn === "function"
            ? (fn as (...a: unknown[]) => unknown).apply(adapter, args)
            : undefined;
        });
    },
  });
}

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: lazyAdapter(),
  providers: [
    ...authConfig.providers,
    Credentials({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const db = await getDb();
        const [user] = await db
          .select()
          .from(schema.users)
          .where(eq(schema.users.email, parsed.data.email))
          .limit(1);

        if (!user?.passwordHash) return null;
        const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!ok) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          role: user.role,
        };
      },
    }),
  ],
});
