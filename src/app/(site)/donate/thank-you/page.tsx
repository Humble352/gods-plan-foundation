import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { finalizeDonation, type DonationOutcome } from "@/lib/donations";
import { formatMoney } from "@/lib/money";
import { isPaystackConfigured } from "@/lib/paystack";
import { isServiceConfigured } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Donation status", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ThankYouPage({ searchParams }: { searchParams: Promise<{ reference?: string; trxref?: string }> }) {
  const sp = await searchParams;
  const reference = (sp.reference || sp.trxref || "").trim();
  let outcome: DonationOutcome = { state: "not_found", reference };
  if (reference && isServiceConfigured() && isPaystackConfigured()) {
    // Server-side verification with Paystack — the redirect itself proves nothing.
    outcome = await finalizeDonation(reference, "callback");
  }

  const view = {
    successful: { Icon: CheckCircle2, color: "text-teal-600", title: "Thank you for your generosity!", text: "Your donation has been verified and recorded." },
    pending: { Icon: Clock, color: "text-gold-500", title: "Your payment is being confirmed", text: "This can take a few minutes, especially for Mobile Money. You can check the status later with your reference." },
    failed: { Icon: XCircle, color: "text-red-500", title: "The payment was not completed", text: "No money was taken for this attempt. You are welcome to try again." },
    abandoned: { Icon: XCircle, color: "text-slate-400", title: "The payment was not completed", text: "It looks like the checkout was closed before payment. You are welcome to try again." },
    mismatch: { Icon: Clock, color: "text-gold-500", title: "Your donation is under review", text: "We received a payment that needs manual review. Our finance team will follow up." },
    error: { Icon: Clock, color: "text-gold-500", title: "We could not confirm your payment yet", text: "Our system could not reach the payment provider. Please check the status again shortly." },
    not_found: { Icon: XCircle, color: "text-slate-400", title: "Donation not found", text: "We could not find a donation with that reference." },
  }[outcome.state];

  return (
    <section className="container-page flex min-h-[60vh] items-center justify-center py-20">
      <div className="card w-full max-w-xl p-8 text-center sm:p-12">
        <view.Icon className={`mx-auto h-16 w-16 ${view.color}`} aria-hidden />
        <h1 className="heading-lg mt-6">{view.title}</h1>
        <p className="lead mt-3">{view.text}</p>
        {outcome.state === "successful" && (
          <dl className="mt-8 space-y-2 rounded-2xl bg-slate-50 p-6 text-left text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Amount</dt><dd className="font-semibold text-navy-900">{formatMoney(outcome.amountMinor, outcome.currency)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Designation</dt><dd className="font-semibold text-navy-900">{outcome.projectTitle ?? "General fund"}</dd></div>
          </dl>
        )}
        {reference && <p className="mt-6 text-sm text-slate-500">Reference: <span className="font-mono font-semibold text-navy-900 select-all">{reference}</span></p>}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {outcome.state === "successful"
            ? <Link href="/projects" className="btn-primary">See our projects</Link>
            : <Link href="/donate" className="btn-primary">Back to donations</Link>}
          <Link href="/" className="btn-outline">Home</Link>
        </div>
      </div>
    </section>
  );
}
