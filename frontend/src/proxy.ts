import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/** Security headers for every page (Next.js 16 "proxy", formerly middleware). */
export function proxy(_req: NextRequest) {
  const res = NextResponse.next();
  const h = res.headers;
  h.set("X-Frame-Options", "DENY");                       // no clickjacking
  h.set("X-Content-Type-Options", "nosniff");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  h.set("Cross-Origin-Opener-Policy", "same-origin");
  // Conservative CSP: blocks framing, plugins, base-tag and form hijacking without breaking Next's inline scripts.
  h.set("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'");
  if (process.env.NODE_ENV === "production") h.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  return res;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/).*)"] };
