import { createHmac, timingSafeEqual } from "node:crypto";

/** Paystack signs webhooks with HMAC-SHA512 of the raw body using your secret key. */
export function isValidWebhookSignature(rawBody: string, signature: string | null, key = process.env.PAYSTACK_SECRET_KEY) {
  if (!signature || !key) return false;
  const expected = createHmac("sha512", key).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
