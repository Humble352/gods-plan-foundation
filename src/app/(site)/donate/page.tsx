import type { Metadata } from "next";
import { Building2, Info, Lock, Mail, ShieldCheck, Smartphone } from "lucide-react";
import { PageHero, PlaceholderNote } from "@/components/site/Blocks";
import { DonateForm } from "@/components/forms/DonateForm";
import { DonationLookupForm, DonationRequestForm } from "@/components/forms/PublicForms";
import { getProjects, getSettings } from "@/lib/data";
import { isPaystackConfigured } from "@/lib/paystack";

export const metadata: Metadata = {
  title: "Donate",
  description: "Support GODS PLAN FOUNDATION by bank transfer or Mobile Money. Every gift is recorded, verified and reported with care.",
  alternates: { canonical: "/donate" },
};

export default async function DonatePage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  const [{ project }, projects, settings] = await Promise.all([searchParams, getProjects(), getSettings()]);
  const options = projects.filter((p) => p.accepts_donations).map((p) => ({ value: p.slug, label: p.title }));
  const defaultProject = options.some((o) => o.value === project) ? project : undefined;
  const { bank, momo, other, reference_instructions } = settings.manualDonation;
  const hasBank = Boolean(bank.enabled && bank.account_number);
  const hasMomo = Boolean(momo.enabled && momo.number);
  const currency = (process.env.PAYSTACK_CURRENCY || "GHS").toUpperCase();
  const online = isPaystackConfigured(); // online card/MoMo checkout only if a Paystack key is ever configured

  const accountDetails = (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 p-5">
        <h3 className="flex items-center gap-2 font-semibold text-navy-900"><Building2 className="h-5 w-5 text-teal-600" aria-hidden /> Bank transfer</h3>
        {hasBank ? (
          <dl className="mt-3 space-y-1.5 text-sm">
            {[["Bank", bank.bank_name], ["Account name", bank.account_name], ["Account number", bank.account_number], ["Branch", bank.branch], ["SWIFT", bank.swift]]
              .filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium text-navy-900 select-all">{v}</dd></div>
              ))}
          </dl>
        ) : <p className="mt-2 text-sm text-slate-500">Official bank details will be published here once confirmed by the Treasurer. Meanwhile, request them using the form.</p>}
      </div>

      <div className="rounded-xl border border-slate-200 p-5">
        <h3 className="flex items-center gap-2 font-semibold text-navy-900"><Smartphone className="h-5 w-5 text-teal-600" aria-hidden /> Mobile Money</h3>
        {hasMomo ? (
          <dl className="mt-3 space-y-1.5 text-sm">
            {[["Network", momo.network], ["Account name", momo.account_name], ["Number", momo.number]].filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium text-navy-900 select-all">{v}</dd></div>
            ))}
          </dl>
        ) : <p className="mt-2 text-sm text-slate-500">Official Mobile Money details will be published here once confirmed by the Treasurer. Meanwhile, request them using the form.</p>}
      </div>

      {other && <div className="rounded-xl border border-slate-200 p-5 text-sm whitespace-pre-line text-slate-600">{other}</div>}

      {(hasBank || hasMomo) && reference_instructions && (
        <p className="flex gap-2 text-sm text-slate-600"><Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden />{reference_instructions}</p>
      )}
      <PlaceholderNote>Only donate to the account details shown on this official website or sent to you by the foundation. We will never ask you to pay into a personal account.</PlaceholderNote>
    </div>
  );

  const requestCard = (
    <div className="card p-6 sm:p-9" id="request-details">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><Mail className="h-5 w-5" aria-hidden /></span>
        <div>
          <h2 className="text-xl font-semibold text-navy-900">Request our payment details</h2>
          <p className="text-sm text-slate-500">Prefer to hear from us directly? Our finance team will send you the official details.</p>
        </div>
      </div>
      <div className="mt-7"><DonationRequestForm projects={options} defaultProject={defaultProject} currency={currency} /></div>
    </div>
  );

  return (
    <>
      <PageHero eyebrow="Donate" title="Give hope. Build a future."
        intro={online
          ? "Every gift is recorded, verified and reported with care. Give online in seconds, or by bank transfer or Mobile Money."
          : "Every gift is recorded, verified and reported with care. Give by bank transfer or Mobile Money, or ask us to send you our payment details."} />

      <section className="container-page grid gap-10 py-16 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-7">
          {online ? (
            <div className="card p-6 sm:p-9">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><Lock className="h-5 w-5" aria-hidden /></span>
                <div>
                  <h2 className="text-xl font-semibold text-navy-900">Donate online</h2>
                  <p className="text-sm text-slate-500">Card or Mobile Money via Paystack</p>
                </div>
              </div>
              <div className="mt-7"><DonateForm projects={options} defaultProject={defaultProject} currency={currency} /></div>
            </div>
          ) : (
            <div className="card p-6 sm:p-9">
              <h2 className="text-xl font-semibold text-navy-900">Give by bank transfer or Mobile Money</h2>
              <p className="mt-1 mb-6 text-sm text-slate-500">Transfers are recorded by our Financial Secretary and confirmed by our Treasurer.</p>
              {accountDetails}
            </div>
          )}
          {!online && requestCard}
        </div>

        <aside className="space-y-6 lg:col-span-5">
          {online && (
            <div className="card p-6 sm:p-8">
              <h2 className="text-xl font-semibold text-navy-900">Other ways to give</h2>
              <p className="mt-1 mb-6 text-sm text-slate-500">Transfers are recorded by our Financial Secretary and confirmed by our Treasurer.</p>
              {accountDetails}
            </div>
          )}
          {online && requestCard}

          <div className="rounded-2xl bg-navy-900 p-6 text-white sm:p-8">
            <ShieldCheck className="h-7 w-7 text-teal-300" aria-hidden />
            <h2 className="mt-3 text-lg font-semibold text-white">How we protect your gift</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              {online && <li>• Online payments are verified directly with Paystack before being recorded.</li>}
              <li>• Every gift is recorded with a unique reference.</li>
              <li>• Recording and confirming funds are done by different officers.</li>
              <li>• Our payment details are only ever the foundation&apos;s official accounts.</li>
              <li>• Your personal details are never published.</li>
            </ul>
          </div>

          {online && (
            <div className="card p-6 sm:p-8">
              <h2 className="text-lg font-semibold text-navy-900">Check a donation</h2>
              <p className="mt-1 mb-5 text-sm text-slate-500">Enter your reference and email to see the status of your donation.</p>
              <DonationLookupForm />
            </div>
          )}
        </aside>
      </section>
    </>
  );
}
