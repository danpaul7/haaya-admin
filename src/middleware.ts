import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { isAiAdminAllowedPath, isAiAdminRole } from "@/lib/roles";

const useSecureCookies =
  process.env.NODE_ENV === "production" || Boolean(process.env.NEXTAUTH_URL?.startsWith("https://"));

export async function middleware(req: NextRequest) {
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
    secureCookie: useSecureCookies,
  });

  if (!token?.accessToken || token.error === "RefreshAccessTokenError") {
    const login = req.nextUrl.clone();
    login.pathname = "/login";
    login.search = "";
    return NextResponse.redirect(login);
  }

  if (isAiAdminRole(token.role) && !isAiAdminAllowedPath(req.nextUrl.pathname)) {
    const forbidden = req.nextUrl.clone();
    forbidden.pathname = "/forbidden";
    forbidden.search = "";
    return NextResponse.redirect(forbidden);
  }

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-pathname", req.nextUrl.pathname);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!login|api/auth|_next/static|_next/image|favicon.ico).*)"],
};
