import { auth0 } from "./lib/auth0";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  // Pass through Auth0 OAuth handlers (/auth/login, /auth/logout, /auth/callback)
  const authResponse = await auth0.middleware(request);

  const url = new URL(request.url);
  
  // Guard /dashboard route - require Auth0 authentication
  if (url.pathname.startsWith("/dashboard")) {
    try {
      const session = await auth0.getSession(request);
      if (!session || !session.user) {
        const returnTo = encodeURIComponent(url.pathname + url.search);
        return NextResponse.redirect(new URL(`/auth/login?returnTo=${returnTo}`, request.url));
      }
    } catch (err) {
      console.warn("Dashboard proxy session check:", err);
    }
  }

  // Guard all /admin pages and /api/admin API routes server-side
  if (
    (url.pathname.startsWith("/admin") && !url.pathname.startsWith("/admin/denied")) ||
    url.pathname.startsWith("/api/admin")
  ) {
    try {
      const session = await auth0.getSession(request);

      // Deny access if unauthenticated OR if authenticated user email is not hmwagwi47@gmail.com
      if (!session || !session.user) {
        if (url.pathname.startsWith("/api/")) {
          return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        const returnTo = encodeURIComponent(url.pathname + url.search);
        return NextResponse.redirect(new URL(`/auth/login?returnTo=${returnTo}`, request.url));
      }

      if (session.user.email !== "hmwagwi47@gmail.com") {
        if (url.pathname.startsWith("/api/")) {
          return NextResponse.json({ error: "Forbidden: Administrator authorization required." }, { status: 403 });
        }
        return NextResponse.redirect(new URL("/admin/denied", request.url));
      }
    } catch (err) {
      console.warn("Proxy session check:", err);
    }
  }

  return authResponse;
}

export async function middleware(request: NextRequest) {
  return proxy(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
