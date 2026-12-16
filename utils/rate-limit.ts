import { createHash } from "crypto";
import { createAdminClient } from "./supabase/admin";

export type RateLimitResult = "allowed" | "limited" | "unavailable";

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || request.headers.get("x-real-ip") || "unknown";
}

/**
 * Counts one request for this visitor in a named bucket.
 * Example: allowRequest(request, "ai", 10, 600) allows 10 calls per 10 minutes.
 * The IP address is hashed before it is stored.
 * If the database function is missing or fails, this returns "unavailable"
 * so costly routes (like the AI one) can refuse instead of running unlimited.
 */
export async function allowRequest(
  request: Request,
  bucket: string,
  max: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const salt = process.env.RATE_LIMIT_SALT ?? "champagneravebingo";
  const visitor = createHash("sha256")
    .update(`${salt}:${getClientIp(request)}`)
    .digest("hex")
    .slice(0, 32);

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase.rpc("crb_rate_limit", {
      p_key: `${bucket}:${visitor}`,
      p_max: max,
      p_window_seconds: windowSeconds,
    });

    if (error) {
      console.error("Rate limit check failed:", error);
      return "unavailable";
    }

    return data === true ? "allowed" : "limited";
  } catch (error) {
    console.error("Rate limit check crashed:", error);
    return "unavailable";
  }
}
