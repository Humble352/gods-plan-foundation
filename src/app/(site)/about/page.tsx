import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { CtaBand, PageHero, PlaceholderNote, SectionHeading } from "@/components/site/Blocks";
import { Illustration } from "@/components/site/Illustration";
import { foundation } from "@/lib/content";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "About Us", description: foundation.purpose, alternates: { canonical: "/about" } };
export const revalidate = 300;

export default async function AboutPage() {
  const { organisation } = await getSettings();
  return (
    <>
      <PageHero eyebrow="About us" title="An independent foundation built on hope"
        intro="We exist to stand with children, students and vulnerable communities — offering practical support today and opportunities for tomorrow." />

      <section className="container-page grid gap-14 py-20 lg:grid-cols-2 lg:items-center">
        <div>
          <SectionHeading eyebrow="Our purpose" title="Why GODS PLAN FOUNDATION exists" />
          <p className="lead mt-5">{foundation.purpose}</p>
          <p className="mt-5 text-[17px] leading-relaxed text-slate-600">
            We are an independent charitable organisation with our own identity, governance and administration,
            separate from any other business or brand. Every programme we run is planned around the real, current
            needs of the people we serve — and every gift is handled with careful financial oversight.
          </p>
          <ul className="mt-7 space-y-3">
            {["Independent governance and leadership", "Separation of financial duties and second-person review",
              "Safeguarding-first approach to children's information", "Clear, honest public reporting"].map((t) => (
              <li key={t} className="flex gap-3 text-slate-700"><CheckCircle2 className="h-5 w-5 shrink-0 text-teal-600" aria-hidden />{t}</li>
            ))}
          </ul>
        </div>
        <Illustration variant="growth" className="aspect-[4/3] rounded-3xl shadow-xl" iconSize="h-20 w-20" />
      </section>

      <section className="bg-slate-50 py-20">
        <div className="container-page">
          <SectionHeading center eyebrow="What we do" title="Our core areas of work" />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {foundation.coreAreas.map((a) => (
              <div key={a.key} className="card p-6">
                <h3 className="font-semibold text-navy-900">{a.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{a.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-20">
        <div className="grid gap-10 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <SectionHeading eyebrow="Governance" title="Organisation details" />
          </div>
          <div className="space-y-4 lg:col-span-2">
            <dl className="card divide-y divide-slate-100">
              <div className="grid grid-cols-3 gap-4 p-5"><dt className="text-sm font-medium text-slate-500">Name</dt><dd className="col-span-2 font-medium text-navy-900">{foundation.name}</dd></div>
              <div className="grid grid-cols-3 gap-4 p-5"><dt className="text-sm font-medium text-slate-500">Type</dt><dd className="col-span-2 text-navy-900">Independent charitable foundation</dd></div>
              <div className="grid grid-cols-3 gap-4 p-5"><dt className="text-sm font-medium text-slate-500">Country</dt><dd className="col-span-2 text-navy-900">{organisation.country || "—"}</dd></div>
              {organisation.registration_status && (
                <div className="grid grid-cols-3 gap-4 p-5"><dt className="text-sm font-medium text-slate-500">Registration</dt><dd className="col-span-2 text-navy-900">{organisation.registration_status}{organisation.registration_number ? ` — No. ${organisation.registration_number}` : ""}</dd></div>
              )}
            </dl>
            {!organisation.registration_status && (
              <PlaceholderNote>Official registration details will be published here once confirmed by the foundation&apos;s administration.</PlaceholderNote>
            )}
            <p className="text-slate-600">Meet the people who lead our work on the <Link href="/team" className="font-semibold text-teal-700 underline underline-offset-2">Our Team</Link> page.</p>
          </div>
        </div>
      </section>

      <CtaBand title="Join us in giving hope" text="Support a project, volunteer your skills or partner with us."
        primary={{ label: "Donate", href: "/donate" }} secondary={{ label: "Get involved", href: "/get-involved" }} />
    </>
  );
}
