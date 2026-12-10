import type { Metadata } from "next";
import Link from "next/link";
import { Baby, FileText, Scale, ShieldCheck } from "lucide-react";
import { CtaBand, formatDate, PageHero, PlaceholderNote, SectionHeading } from "@/components/site/Blocks";
import { getFinancialReports, getImpactReports, getSettings } from "@/lib/data";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = {
  title: "Our Impact",
  description: "Verified impact reports and independently reviewed financial reports from GODS PLAN FOUNDATION.",
  alternates: { canonical: "/impact" },
};
export const revalidate = 300;

export default async function ImpactPage() {
  const [reports, financial, settings] = await Promise.all([getImpactReports(), getFinancialReports(), getSettings()]);
  return (
    <>
      <PageHero eyebrow="Our impact" title="Transparency is part of our mission"
        intro="We report only verified outcomes, and publish financial summaries only after they have been reviewed and approved by a second officer." />

      <section className="container-page py-20">
        <SectionHeading eyebrow="Highlights" title="Impact at a glance" />
        {settings.impactHighlights.length ? (
          <dl className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {settings.impactHighlights.map((h) => (
              <div key={h.label} className="card p-7">
                <dt className="text-sm text-slate-500">{h.label}</dt>
                <dd className="mt-2 font-display text-4xl font-semibold text-navy-900">{h.value}</dd>
                {h.note && <dd className="mt-1 text-xs text-slate-500">{h.note}</dd>}
              </div>
            ))}
          </dl>
        ) : (
          <div className="mt-8"><PlaceholderNote>Verified impact figures will be published here once available. We do not estimate or project numbers.</PlaceholderNote></div>
        )}
      </section>

      <section className="bg-slate-50 py-20">
        <div className="container-page">
          <SectionHeading eyebrow="Reports" title="Impact reports" />
          {reports.length ? (
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {reports.map((r) => (
                <article key={r.id} className="card p-7">
                  <p className="text-xs font-semibold tracking-wider text-teal-600 uppercase">{r.period_label ?? formatDate(r.published_at)}</p>
                  <h3 className="mt-2 text-xl font-semibold text-navy-900">{r.title}</h3>
                  {r.summary && <p className="mt-3 text-slate-600">{r.summary}</p>}
                  {r.metrics?.length > 0 && (
                    <dl className="mt-5 grid grid-cols-2 gap-3">
                      {r.metrics.map((m) => (
                        <div key={m.label} className="rounded-xl bg-teal-50 p-4"><dt className="text-xs text-teal-800">{m.label}</dt><dd className="mt-1 text-xl font-semibold text-navy-900">{m.value}</dd></div>
                      ))}
                    </dl>
                  )}
                  {r.body && <div className="prose-gpf mt-5 text-base">{r.body.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>}
                  {r.file_url && (
                    <a href={r.file_url} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm mt-6"><FileText className="h-4 w-4" aria-hidden /> Download report</a>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-8"><PlaceholderNote>Impact reports will be published after our programmes are delivered and outcomes verified.</PlaceholderNote></div>
          )}
        </div>
      </section>

      <section className="container-page py-20">
        <SectionHeading eyebrow="Financial transparency" title="Reviewed financial reports"
          intro="Each report shows verified donations and paid expenditure for the period. Donor identities are never published." />
        {financial.length ? (
          <div className="mt-10 space-y-6">
            {financial.map((f) => (
              <article key={f.id} className="card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-6">
                  <div>
                    <h3 className="text-lg font-semibold text-navy-900">{f.title}</h3>
                    <p className="text-sm text-slate-500">{formatDate(f.period_start)} – {formatDate(f.period_end)}</p>
                  </div>
                  <span className="badge bg-teal-50 text-teal-700"><ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Reviewed &amp; approved</span>
                </div>
                <dl className="grid gap-px bg-slate-100 sm:grid-cols-3">
                  <div className="bg-white p-6"><dt className="text-sm text-slate-500">Verified donations</dt><dd className="mt-1 text-2xl font-semibold text-navy-900">{formatMoney(f.snapshot.donations_total_minor)}</dd></div>
                  <div className="bg-white p-6"><dt className="text-sm text-slate-500">Paid expenditure</dt><dd className="mt-1 text-2xl font-semibold text-navy-900">{formatMoney(f.snapshot.expenditure_total_minor)}</dd></div>
                  <div className="bg-white p-6"><dt className="text-sm text-slate-500">Net for period</dt><dd className="mt-1 text-2xl font-semibold text-navy-900">{formatMoney(f.snapshot.donations_total_minor - f.snapshot.expenditure_total_minor)}</dd></div>
                </dl>
                {f.snapshot.by_project?.length > 0 && (
                  <div className="overflow-x-auto p-6">
                    <table className="w-full text-left text-sm">
                      <caption className="sr-only">Breakdown by project</caption>
                      <thead><tr className="text-slate-500"><th className="py-2 font-medium">Project</th><th className="py-2 text-right font-medium">Donations</th><th className="py-2 text-right font-medium">Expenditure</th></tr></thead>
                      <tbody className="divide-y divide-slate-100">
                        {f.snapshot.by_project.map((row) => (
                          <tr key={row.project}><td className="py-2.5 text-navy-900">{row.project}</td><td className="py-2.5 text-right">{formatMoney(row.donations_minor)}</td><td className="py-2.5 text-right">{formatMoney(row.expenditure_minor)}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-8"><PlaceholderNote>Our first reviewed financial report will be published here at the end of the reporting period.</PlaceholderNote></div>
        )}

        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {[
            { Icon: ShieldCheck, t: "Verified payments", d: "Online donations are confirmed server-to-server with our payment provider — never assumed." },
            { Icon: Scale, t: "Separation of duties", d: "Recording, approving and reporting funds are performed by different officers." },
            { Icon: Baby, t: "Privacy & safeguarding", d: "Donor details stay private, and children's images require consent and safeguarding approval." },
          ].map(({ Icon, t, d }) => (
            <div key={t} className="rounded-2xl border border-slate-200 p-6">
              <Icon className="h-6 w-6 text-teal-600" aria-hidden />
              <h3 className="mt-3 font-semibold text-navy-900">{t}</h3>
              <p className="mt-1.5 text-sm text-slate-600">{d}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 text-sm text-slate-500">Questions about our finances? <Link href="/contact" className="font-medium text-teal-700 underline">Contact us</Link>.</p>
      </section>

      <CtaBand title="Be part of the impact" text="Your support funds outreach, education and community relief."
        primary={{ label: "Donate", href: "/donate" }} secondary={{ label: "Volunteer", href: "/get-involved#volunteer" }} />
    </>
  );
}
