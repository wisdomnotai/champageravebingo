import "server-only";

import type { NextRequest } from "next/server";

/** Resolve the canonical share URL, never leaking localhost into production invites. */
export function getPublicAppUrl(request: NextRequest): string {
  const production = process.env.NODE_ENV === "production";
  const vercelEnvironment = process.env.VERCEL_ENV;
  const previewHost = process.env.VERCEL_URL;
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();

  let candidate: string | undefined;
  if (production && vercelEnvironment === "preview" && previewHost) {
    candidate = `https://${previewHost}`;
  } else if (configured) {
    candidate = configured;
  } else if (production) {
    throw new Error("NEXT_PUBLIC_APP_URL must be configured for production invitation links.");
  } else if (!production) {
    candidate = request.nextUrl.origin;
  }

  if (!candidate) {
    throw new Error("NEXT_PUBLIC_APP_URL is required for production invitation links.");
  }

  const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(candidate) ? candidate : `https://${candidate}`);
  if (production) url.protocol = "https:";
  url.pathname = url.pathname.replace(/\/+$/, "");
  url.search = "";
  url.hash = "";
  return url.origin + (url.pathname === "/" ? "" : url.pathname);
}
