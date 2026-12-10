"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { startDonation } from "@/app/(site)/actions";
import { MIN_DONATION_GHS } from "@/lib/validation";
import { ConsentField, FormAlert, SelectField, SpamProtection, SubmitButton, TextArea, TextField, useFormAction } from "./fields";

const PRESETS = ["50", "100", "200", "500", "1000"];

export function DonateForm({ projects, defaultProject, currency = "GHS" }: {
  projects: { value: string; label: string }[]; defaultProject?: string; currency?: string;
}) {
  const { state, onSubmit, pending } = useFormAction(startDonation);
  const [amount, setAmount] = useState("100");
  const e = state.errors ?? {};

  useEffect(() => {
    if (state.ok && state.redirectTo && state.redirectTo.startsWith("https://checkout.paystack.com/")) {
      window.location.assign(state.redirectTo);
    }
  }, [state]);

  return (
    <form onSubmit={onSubmit} className="relative space-y-6" noValidate>
      <fieldset>
        <legend className="label">Choose an amount ({currency})</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {PRESETS.map((p) => (
            <button key={p} type="button" onClick={() => setAmount(p)} aria-pressed={amount === p}
              className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${amount === p ? "border-teal-600 bg-teal-600 text-white shadow" : "border-slate-200 bg-white text-navy-900 hover:border-teal-400"}`}>
              {currency} {Number(p).toLocaleString()}
            </button>
          ))}
        </div>
        <div className="mt-3">
          <label htmlFor="amount" className="sr-only">Custom amount</label>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm font-semibold text-slate-500">{currency}</span>
            <input id="amount" name="amount" inputMode="decimal" value={amount} onChange={(ev) => setAmount(ev.target.value.replace(/[^\d.]/g, ""))}
              className="input pl-16 text-lg font-semibold" aria-invalid={!!e.amount} aria-describedby="amount-help" placeholder="Other amount" />
          </div>
          <p id="amount-help" className={e.amount ? "field-error" : "mt-1.5 text-xs text-slate-500"}>{e.amount ?? `Enter any amount from ${currency} ${MIN_DONATION_GHS}.`}</p>
        </div>
      </fieldset>

      <SelectField label="Designate your gift" name="project" options={projects} placeholder="General fund — where it is needed most" defaultValue={defaultProject ?? ""} />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Full name" name="donor_name" required autoComplete="name" error={e.donor_name} maxLength={120} />
        <TextField label="Email" name="email" type="email" required autoComplete="email" error={e.email} hint="Your receipt is sent here." />
        <TextField label="Phone" name="phone" type="tel" autoComplete="tel" error={e.phone} maxLength={30} />
      </div>
      <TextArea label="Message" name="message" rows={2} maxLength={500} error={e.message} />

      <div className="space-y-3 rounded-xl bg-slate-50 p-4">
        <label className="flex items-start gap-3 text-sm text-slate-600">
          <input type="checkbox" name="is_anonymous" className="mt-1 h-4 w-4 accent-teal-600" />
          Keep my donation anonymous in any public acknowledgement.
        </label>
        <label className="flex items-start gap-3 text-sm text-slate-600">
          <input type="checkbox" name="consent_updates" className="mt-1 h-4 w-4 accent-teal-600" />
          Send me occasional updates about the foundation&apos;s work.
        </label>
      </div>
      <ConsentField error={e.consent}>
        I agree to the <Link href="/terms" className="font-medium text-teal-700 underline">Terms</Link> and understand my details
        will be processed as described in the <Link href="/privacy" className="font-medium text-teal-700 underline">Privacy Policy</Link>.
      </ConsentField>
      <SpamProtection />
      <FormAlert state={state} />
      <SubmitButton className="btn-primary w-full py-4 text-base" pending={pending || (state.ok && !!state.redirectTo)}>
        <Lock className="h-4 w-4" aria-hidden /> Donate {amount ? `${currency} ${Number(amount || 0).toLocaleString()}` : ""} securely
      </SubmitButton>
      <p className="text-center text-xs text-slate-500">
        Payments are processed securely by Paystack (card and Mobile Money). We never see or store your card details.
      </p>
    </form>
  );
}
