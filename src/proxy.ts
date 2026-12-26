import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/server/db/session";

/**
 * Paths anyone can open. API routes check their own auth (cookies or keys).
 * The manifest must be public so the browser can read it to install the app.
 */
export function isPublicPath(path: string): boolean {
  return (
    path === "/login" ||
    path === "/manifest.webmanifest" ||
    path.startsWith("/auth/") ||
    path.startsWith("/api/")
  );
}

function redirectKeepingCookies(to: URL, from: NextResponse): NextResponse {
  const redirect = NextResponse.redirect(to);
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export async function proxy(request: NextRequest) {
  const { response, userId } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  if (!userId && !isPublicPath(pathname)) {
    const login = new URL("/login", request.url);
    if (pathname !== "/") login.searchParams.set("next", pathname + search);
    return redirectKeepingCookies(login, response);
  }

  if (userId && pathname === "/login") {
    return redirectKeepingCookies(new URL("/", request.url), response);
  }

  return response;
}

export const config = {
  // Skip static files and images.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
