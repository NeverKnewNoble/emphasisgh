import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/* Optimistic only: sends people without Better Auth's session cookie to the right sign-in page.
   It does not read the database. Every API route and the admin layout still check the session and role. */
export function proxy(req: NextRequest) {
  const signedIn = !!getSessionCookie(req, { cookiePrefix: "emf" });
  const { pathname } = req.nextUrl;
  if (!signedIn && pathname.startsWith("/admin") && pathname !== "/admin/login") {
    return NextResponse.redirect(new URL(`/admin/login?next=${encodeURIComponent(pathname)}`, req.url));
  }
  if (!signedIn && pathname.startsWith("/account")) {
    return NextResponse.redirect(new URL(`/auth/login?next=${encodeURIComponent(pathname)}`, req.url));
  }
  return NextResponse.next();
}

/* /account/cart and /account/favourites are left out: they show guests what's saved on the device. */
export const config = {
  matcher: ["/admin/:path*", "/account", "/account/profile/:path*", "/account/orders/:path*", "/account/designs/:path*"],
};
