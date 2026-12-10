import "server-only";

const BASE = "https://api.paystack.co";

export const isPaystackConfigured = () => Boolean(process.env.PAYSTACK_SECRET_KEY);
export const paystackCurrency = () => (process.env.PAYSTACK_CURRENCY || "GHS").toUpperCase();
export const isPaystackTestMode = () => (process.env.PAYSTACK_SECRET_KEY || "").startsWith("sk_test_");

function secret() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("Paystack is not configured");
  return key;
}

export type PaystackVerifyData = {
  id: number;
  status: "success" | "failed" | "abandoned" | "ongoing" | "pending" | "processing" | "queued" | "reversed";
  reference: string;
  amount: number;
  currency: string;
  channel: string | null;
  paid_at: string | null;
  gateway_response: string | null;
  fees: number | null;
};

export async function initializeTransaction(input: {
  email: string;
  amountMinor: number;
  currency: string;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, unknown>;
}): Promise<{ authorization_url: string; reference: string }> {
  const res = await fetch(`${BASE}/transaction/initialize`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      email: input.email,
      amount: input.amountMinor,
      currency: input.currency,
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    }),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as {
    status?: boolean; message?: string; data?: { authorization_url: string; reference: string };
  };
  if (!res.ok || !json.status || !json.data?.authorization_url) {
    throw new Error(`Paystack initialize failed: ${json.message ?? res.status}`);
  }
  return json.data;
}

/** Server-to-server verification — the ONLY source of truth for a payment's status. */
export async function verifyTransaction(reference: string): Promise<PaystackVerifyData | null> {
  const res = await fetch(`${BASE}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secret()}` },
    cache: "no-store",
  });
  if (res.status === 404 || res.status === 400) return null;
  const json = (await res.json().catch(() => ({}))) as { status?: boolean; data?: PaystackVerifyData };
  if (!res.ok || !json.status || !json.data) throw new Error(`Paystack verify failed (${res.status})`);
  return json.data;
}

export { isValidWebhookSignature } from "./webhook-signature";
