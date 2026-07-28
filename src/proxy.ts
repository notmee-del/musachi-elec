import { auth0 } from "./lib/auth0";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isAdminEmail } from "./lib/supabase";

export async function proxy(request: NextRequest) {
  const url = new URL(request.url);

  // 1. Pass request through Auth0 SDK middleware handler (/auth/login, /auth/logout, /auth/callback, /auth/profile)
  const authResponse = await auth0.middleware(request);

  // If Auth0 SDK handled the request (e.g. redirecting /auth/login to Auth0 Universal Login or processing /auth/callback), return authResponse immediately
  if (url.pathname.startsWith("/auth/")) {
    return authResponse;
  }

  // 2. Guard /dashboard route - require Auth0 authentication & auto-redirect admins to /admin
  if (url.pathname.startsWith("/dashboard")) {
    try {
      const session = await auth0.getSession(request);
      if (!session || !session.user) {
        const returnTo = encodeURIComponent(url.pathname + url.search);
        return NextResponse.redirect(new URL(`/auth/login?returnTo=${returnTo}`, request.url));
      }

      if (isAdminEmail(session.user.email)) {
        return NextResponse.redirect(new URL("/admin", request.url));
      }
    } catch (err) {
      console.warn("Dashboard proxy session check:", err);
    }
  }

  // 3. Guard all /admin pages and /api/admin API routes server-side
  if (
    (url.pathname.startsWith("/admin") && !url.pathname.startsWith("/admin/denied")) ||
    url.pathname.startsWith("/api/admin")
  ) {
    try {
      const session = await auth0.getSession(request);

      if (!session || !session.user) {
        if (url.pathname.startsWith("/api/")) {
          return NextResponse.json({ error: "Unauthorized: Auth0 session required." }, { status: 401 });
        }
        const returnTo = encodeURIComponent(url.pathname + url.search);
        return NextResponse.redirect(new URL(`/auth/login?returnTo=${returnTo}`, request.url));
      }

      if (!isAdminEmail(session.user.email)) {
        if (url.pathname.startsWith("/api/")) {
          return NextResponse.json({ error: "Forbidden: Administrator authorization required." }, { status: 403 });
        }
        return NextResponse.redirect(new URL("/admin/denied", request.url));
      }
    } catch (err) {
      console.warn("Admin proxy session check:", err);
    }
  }

  return authResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
