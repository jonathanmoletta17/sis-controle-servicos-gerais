import { withAuth, type NextRequestWithAuth } from "next-auth/middleware";
import type { NextFetchEvent, NextRequest } from "next/server";

const authenticated = withAuth({ pages: { signIn: "/login" } });

export function proxy(request: NextRequest, event: NextFetchEvent) {
  return authenticated(request as NextRequestWithAuth, event);
}

export const config = {
  matcher: [
    "/((?!api/auth|api/health|login|_next/static|_next/image|favicon.ico|identidade/|catalog/items/).*)",
  ],
};
