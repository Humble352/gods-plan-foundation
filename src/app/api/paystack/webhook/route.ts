import { NextResponse } from "next/server";
import { finalizeDonation } from "@/lib/donations";
import { isValidWebhookSignature } from "@/lib/paystack";
import { createServiceClient, isServiceConfigured } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Paystack webhook. Configure in Paystack Dashboard → Settings → API Keys & Webhooks:
 *   https://www.godsplanfoundation.com/api/paystack/webhook
 * 1. Rejects requests without a valid HMAC-SHA512 signature.
 * 2. Even for valid events, re-verifies the transaction with Paystack's API before
 *    marking anything successful (defence in depth).
 */
export async function POST(request: Request) {
  const raw = await request.text();
  if (!isValidWebhookSignature(raw, request.headers.get("x-paystack-signature"))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }
  if (!isServiceConfigured()) return NextResponse.json({ error: "not configured" }, { status: 503 });

  let event: { event?: string; data?: { reference?: string; status?: string; amount?: number; currency?: string } };
  try { event = JSON.parse(raw); } catch { return NextResponse.json({ error: "bad payload" }, { status: 400 }); }

  const reference = event.data?.reference;
  if (!reference) return NextResponse.json({ received: true });

  await createServiceClient().from("payment_transactions").insert({
    provider: "paystack", reference, event: `webhook:${event.event ?? "unknown"}`,
    status: event.data?.status ?? null, amount_minor: event.data?.amount ?? null, currency: event.data?.currency ?? null,
    payload: { event: event.event, status: event.data?.status, amount: event.data?.amount, currency: event.data?.currency },
  });

  if (event.event === "charge.success" || event.event === "charge.failed") {
    const outcome = await finalizeDonation(reference, "webhook");
    // 5xx makes Paystack retry later if we could not reach their API.
    if (outcome.state === "error") return NextResponse.json({ error: "retry" }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
