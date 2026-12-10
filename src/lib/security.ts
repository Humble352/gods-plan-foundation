import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createServiceClient, isServiceConfigured } from "@/lib/supabase/admin";

export async function getClientIp(): Promise<string> {
  const h = await headers();
  // Only trust cf-connecting-ip when the site is explicitly behind Cloudflare;
  // otherwise any client could set it to dodge rate limits. Vercel/Netlify set
  // x-real-ip / x-forwarded-for themselves.
  if (process.env.TRUST_CLOUDFLARE_IP === "true" && h.get("cf-connecting-ip")) return h.get("cf-connecting-ip")!;
  // Netlify sets x-nf-client-connection-ip itself (overwriting any client value);
  // the leftmost x-forwarded-for entry can be supplied by the client.
  return h.get("x-nf-client-connection-ip") || h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

/** We never store raw IP addresses — only a salted hash. */
export function hashIdentifier(value: string) {
  const salt = process.env.RATE_LIMIT_SALT || "gpf-default-salt-change-me";
  return createHash("sha256").update(`${salt}:${value}`).digest("hex").slice(0, 32);
}

// In-memory fallback (single instance only) when the database limiter is unavailable.
const memory = new Map<string, { start: number; hits: number }>();

/** Returns true if the request is allowed. */
export async function rateLimit(bucket: string, max: number, windowSeconds: number): Promise<boolean> {
  const key = `${bucket}:${hashIdentifier(await getClientIp())}`;
  if (isServiceConfigured()) {
    try {
      const { data, error } = await createServiceClient().rpc("check_rate_limit", {
        p_key: key, p_max: max, p_window_seconds: windowSeconds,
      });
      if (!error) return data === true;
      console.error("[rate-limit] rpc error", error.message);
    } catch (e) {
      console.error("[rate-limit] failed", e);
    }
  }
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || now - entry.start > windowSeconds * 1000) {
    memory.set(key, { start: now, hits: 1 });
    return true;
  }
  entry.hits += 1;
  return entry.hits <= max;
}

/**
 * Spam checks for public forms:
 *  - honeypot field "website" must be empty
 *  - form must not be submitted faster than a human could (2s)
 *  - optional Cloudflare Turnstile token, when TURNSTILE_SECRET_KEY is set
 */
export async function passesSpamChecks(form: FormData): Promise<boolean> {
  if (String(form.get("website") ?? "").trim() !== "") return false;
  const started = Number(form.get("_ts"));
  if (!Number.isFinite(started) || Date.now() - started < 2000) return false;

  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (secret) {
    const token = String(form.get("cf-turnstile-response") ?? "");
    if (!token) return false;
    try {
      const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        body: new URLSearchParams({ secret, response: token, remoteip: await getClientIp() }),
      });
      const json = (await res.json()) as { success?: boolean };
      return json.success === true;
    } catch {
      return false;
    }
  }
  return true;
}
