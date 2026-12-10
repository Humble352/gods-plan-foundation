import type { Metadata } from "next";
import { Building2, Info, Lock, ShieldCheck, Smartphone } from "lucide-react";
import { PageHero, PlaceholderNote } from "@/components/site/Blocks";
import { DonateForm } from "@/components/forms/DonateForm";
import { DonationLookupForm } from "@/components/forms/PublicForms";
import { getProjects, getSettings } from "@/lib/data";

export const metadata: Metadata = {
  title: "Donate",
  description: "Donate securely to GODS PLAN FOUNDATION by card, Mobile Money or bank transfer.",
  alternates: { canonical: "/donate" },
};

export default async function DonatePage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  const [{ project }, projects, settings] = await Promise.all([searchParams, getProjects(), getSettings()]);
  const options = projects.filter((p) => p.accepts_donations).map((p) => ({ value: p.slug, label: p.title }));
  const defaultProject = options.some((o) => o.value === project) ? project : undefined;
  const { bank, momo, other, reference_instructions } = settings.manualDonation;
  const hasBank = bank.enabled && bank.account_number;
  const hasMomo = momo.enabled && momo.number;
  const currency = (process.env.PAYSTACK_CURRENCY || "GHS").toUpperCase();

  return (
    <>
      <PageHero eyebrow="Donate" title="Give hope. Build a future."
        intro="Every gift is recorded, verified and reported with care. Give online in seconds, or by bank transfer or Mobile Money." />

      <section className="container-page grid gap-10 py-16 lg:grid-cols-12">
        <div className="lg:col-span-7">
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
        </div>

        <aside className="space-y-6 lg:col-span-5">
          <div className="card p-6 sm:p-8">
            <h2 className="text-xl font-semibold text-navy-900">Other ways to give</h2>
            <p className="mt-1 text-sm text-slate-500">Transfers are recorded by our Financial Secretary and confirmed by our Treasurer.</p>

            <div className="mt-6 space-y-5">
              <div className="rounded-xl border border-slate-200 p-5">
                <h3 className="flex items-center gap-2 font-semibold text-navy-900"><Building2 className="h-5 w-5 text-teal-600" aria-hidden /> Bank transfer</h3>
                {hasBank ? (
                  <dl className="mt-3 space-y-1.5 text-sm">
                    {[["Bank", bank.bank_name], ["Account name", bank.account_name], ["Account number", bank.account_number], ["Branch", bank.branch], ["SWIFT", bank.swift]]
                      .filter(([, v]) => v).map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-4"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium text-navy-900 select-all">{v}</dd></div>
                      ))}
                  </dl>
                ) : <p className="mt-2 text-sm text-slate-500">Official bank details will be published here once confirmed by the Treasurer.</p>}
              </div>

              <div className="rounded-xl border border-slate-200 p-5">
                <h3 className="flex items-center gap-2 font-semibold text-navy-900"><Smartphone className="h-5 w-5 text-teal-600" aria-hidden /> Mobile Money</h3>
                {hasMomo ? (
                  <dl className="mt-3 space-y-1.5 text-sm">
                    {[["Network", momo.network], ["Account name", momo.account_name], ["Number", momo.number]].filter(([, v]) => v).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium text-navy-900 select-all">{v}</dd></div>
                    ))}
                  </dl>
                ) : <p className="mt-2 text-sm text-slate-500">Official Mobile Money details will be published here once confirmed by the Treasurer.</p>}
              </div>

              {other && <div className="rounded-xl border border-slate-200 p-5 text-sm whitespace-pre-line text-slate-600">{other}</div>}
            </div>
            {(hasBank || hasMomo) && reference_instructions && (
              <p className="mt-5 flex gap-2 text-sm text-slate-600"><Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden />{reference_instructions}</p>
            )}
            <div className="mt-5">
              <PlaceholderNote>Only donate to the account details shown on this official website. We will never ask you to pay into a personal account.</PlaceholderNote>
            </div>
          </div>

          <div className="rounded-2xl bg-navy-900 p-6 text-white sm:p-8">
            <ShieldCheck className="h-7 w-7 text-teal-300" aria-hidden />
            <h2 className="mt-3 text-lg font-semibold text-white">How we protect your gift</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li>• Online payments are verified directly with Paystack before being recorded.</li>
              <li>• Every donation receives a unique reference.</li>
              <li>• Recording and approving funds are done by different officers.</li>
              <li>• Your personal details are never published.</li>
            </ul>
          </div>

          <div className="card p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-navy-900">Check a donation</h2>
            <p className="mt-1 mb-5 text-sm text-slate-500">Enter your reference and email to see the status of your donation.</p>
            <DonationLookupForm />
          </div>
        </aside>
      </section>
    </>
  );
}
