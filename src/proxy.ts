import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

/**
 * Next.js 16 proxy (formerly middleware). Guards /admin before render.
 * Server actions and API routes still re-check the role themselves.
 */
export default auth((req) => {
  const { nextUrl } = req;
  const session = req.auth;
  const isAdminRoute = nextUrl.pathname.startsWith("/admin");
  if (!isAdminRoute) return NextResponse.next();

  if (!session?.user) {
    const login = new URL("/login", nextUrl);
    login.searchParams.set("callbackUrl", nextUrl.pathname + nextUrl.search);
    return NextResponse.redirect(login);
  }

  if (session.user.role !== "admin") {
    return NextResponse.redirect(new URL("/", nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/admin/:path*"],
};
