import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export function proxy(request: NextRequest) {
  // Bu yalnız erken yönlendirme optimizasyonudur; gerçek doğrulama admin
  // sayfalarında ve server action'larda Firebase Admin ile yapılır.
  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME);
  // Server actions verify the session themselves and answer with a form error;
  // redirecting the POST here would discard the text typed into the form.
  const isServerAction =
    request.method === "POST" && request.headers.has("next-action");
  if (!sessionCookie && !isServerAction) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
