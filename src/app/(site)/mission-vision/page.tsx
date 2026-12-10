import type { Metadata } from "next";
import { Eye, Target } from "lucide-react";
import { CtaBand, PageHero, SectionHeading } from "@/components/site/Blocks";
import { foundation } from "@/lib/content";

export const metadata: Metadata = { title: "Our Mission and Vision", description: foundation.mission, alternates: { canonical: "/mission-vision" } };

export default function MissionVisionPage() {
  return (
    <>
      <PageHero eyebrow="Mission & vision" title="What guides every decision we make" />
      <section className="container-page grid gap-6 py-20 md:grid-cols-2">
        <div className="card p-10">
          <Target className="h-10 w-10 text-teal-600" aria-hidden />
          <h2 className="heading-md mt-6">Our Mission</h2>
          <p className="mt-4 font-display text-2xl leading-snug text-navy-800">{foundation.mission}</p>
        </div>
        <div className="rounded-2xl bg-navy-900 p-10 text-white">
          <Eye className="h-10 w-10 text-teal-300" aria-hidden />
          <h2 className="heading-md mt-6 text-white">Our Vision</h2>
          <p className="mt-4 font-display text-2xl leading-snug text-slate-200">{foundation.vision}</p>
        </div>
      </section>

      <section className="bg-slate-50 py-20">
        <div className="container-page">
          <SectionHeading center eyebrow="Our values" title="How we work" />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {foundation.values.map((v, i) => (
              <div key={v.title} className="card p-7">
                <span className="font-display text-3xl font-semibold text-teal-500/70">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 text-lg font-semibold text-navy-900">{v.title}</h3>
                <p className="mt-2 text-slate-600">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-20">
        <SectionHeading eyebrow="Focus" title="Our core areas" />
        <ul className="mt-10 grid gap-4 md:grid-cols-2">
          {foundation.coreAreas.map((a) => (
            <li key={a.key} className="flex gap-4 rounded-2xl border border-slate-200 p-6">
              <span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-teal-500" aria-hidden />
              <div><h3 className="font-semibold text-navy-900">{a.title}</h3><p className="mt-1 text-slate-600">{a.text}</p></div>
            </li>
          ))}
        </ul>
      </section>

      <CtaBand title="Help us turn this vision into reality" text="Every contribution moves us closer to a future where every child has support and opportunity."
        primary={{ label: "Donate now", href: "/donate" }} secondary={{ label: "Our projects", href: "/projects" }} />
    </>
  );
}
