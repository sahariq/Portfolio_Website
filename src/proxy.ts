import { NextResponse, type NextRequest } from "next/server"
import { SESSION_COOKIE, verifySessionToken } from "@/lib/admin/session"

// Proxy (called "Middleware" before Next.js 16) runs before /admin routes render.
//
// This is the *optimistic* check from the Next.js auth guide: it only reads and
// verifies the signed cookie, which is cheap, and sends logged-out visitors to the
// login page. It is NOT the only line of defense: every admin page and server action
// calls requireSession() again (see src/lib/admin/auth.ts).

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isLoginPage = pathname === "/admin/login"
  const authed = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value)

  if (!authed && !isLoginPage) {
    return NextResponse.redirect(new URL("/admin/login", request.url))
  }
  if (authed && isLoginPage) {
    return NextResponse.redirect(new URL("/admin", request.url))
  }
  return NextResponse.next()
}

export const config = {
  // Only run on admin routes; the public portfolio is untouched.
  matcher: ["/admin", "/admin/:path*"],
}
