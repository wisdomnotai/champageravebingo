import type { NextRequest } from "next/server";

/** Reject cookie-authenticated mutations not initiated by this exact web origin. */
export function isSameOriginMutation(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).origin === request.nextUrl.origin;
    } catch {
      return false;
    }
  }
  return request.headers.get("sec-fetch-site") === "same-origin";
}
