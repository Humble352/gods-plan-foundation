import "server-only";
import { createServiceClient } from "@/lib/supabase/admin";
import { verifyTransaction } from "@/lib/paystack";

export type DonationOutcome =
  | { state: "successful"; amountMinor: number; currency: string; reference: string; projectTitle: string | null }
  | { state: "pending" | "failed" | "abandoned" | "not_found" | "mismatch" | "error"; reference: string };

type DonationRow = {
  id: string; reference: string; status: string; amount_minor: number; currency: string;
  provider: string; project_id: string | null; projects: { title: string } | null;
};

/**
 * Confirms an online donation by asking Paystack directly (server-to-server).
 * Idempotent: safe to call from both the redirect page and the webhook.
 * A donation is only marked successful when Paystack reports success AND the
 * amount, currency and reference match what we stored when it was created.
 */
export async function finalizeDonation(reference: string, source: "callback" | "webhook"): Promise<DonationOutcome> {
  if (!/^[A-Za-z0-9._=-]{6,100}$/.test(reference)) return { state: "not_found", reference };
  const db = createServiceClient();

  const { data: donation, error } = await db
    .from("donations")
    .select("id, reference, status, amount_minor, currency, provider, project_id, projects(title)")
    .eq("reference", reference)
    .maybeSingle<DonationRow>();
  if (error) {
    console.error("[donations] lookup failed", error.message);
    return { state: "error", reference };
  }
  if (!donation || donation.provider !== "paystack") return { state: "not_found", reference };

  const projectTitle = donation.projects?.title ?? null;
  if (donation.status === "successful") {
    return { state: "successful", amountMinor: Number(donation.amount_minor), currency: donation.currency, reference, projectTitle };
  }

  let tx;
  try {
    tx = await verifyTransaction(reference);
  } catch (e) {
    console.error("[donations] verify error", e);
    return { state: "error", reference };
  }

  await db.from("payment_transactions").insert({
    donation_id: donation.id,
    provider: "paystack",
    reference,
    event: `verify:${source}`,
    status: tx?.status ?? "not_found",
    amount_minor: tx?.amount ?? null,
    currency: tx?.currency ?? null,
    // Sanitised: no card/authorization or customer details are stored.
    payload: tx ? {
      id: tx.id, status: tx.status, reference: tx.reference, amount: tx.amount, currency: tx.currency,
      channel: tx.channel, paid_at: tx.paid_at, gateway_response: tx.gateway_response, fees: tx.fees,
    } : null,
  });

  if (!tx) return { state: "pending", reference };

  if (tx.status === "success") {
    const matches =
      tx.reference === donation.reference &&
      Number(tx.amount) === Number(donation.amount_minor) &&
      tx.currency?.toUpperCase() === donation.currency.toUpperCase();
    if (!matches) {
      console.error("[donations] MISMATCH between Paystack and stored donation", { reference });
      await db.from("donations").update({ notes: "Payment verification mismatch — review required" })
        .eq("id", donation.id).eq("status", "pending");
      return { state: "mismatch", reference };
    }
    await db.from("donations").update({
      status: "successful",
      provider_transaction_id: String(tx.id),
      channel: tx.channel,
      method: tx.channel === "mobile_money" ? "mobile_money" : tx.channel,
      paid_at: tx.paid_at ?? new Date().toISOString(),
      verified_at: new Date().toISOString(),
    }).eq("id", donation.id).neq("status", "successful");
    return { state: "successful", amountMinor: Number(donation.amount_minor), currency: donation.currency, reference, projectTitle };
  }

  if (tx.status === "failed" || tx.status === "abandoned" || tx.status === "reversed") {
    const next = tx.status === "reversed" ? "refunded" : tx.status;
    await db.from("donations").update({ status: next }).eq("id", donation.id).eq("status", "pending");
    return { state: tx.status === "reversed" ? "failed" : tx.status, reference };
  }
  return { state: "pending", reference };
}
