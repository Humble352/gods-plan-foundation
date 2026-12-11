import type { Metadata } from "next";
import Image from "next/image";
import { Mail, UserRound } from "lucide-react";
import { PageHero, PlaceholderNote, SectionHeading } from "@/components/site/Blocks";
import { getTeam } from "@/lib/data";

export const metadata: Metadata = { title: "Our Team", description: "The leadership team of GODS PLAN FOUNDATION.", alternates: { canonical: "/team" } };
export const revalidate = 300;

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");
}

export default async function TeamPage() {
  const team = await getTeam();
  return (
    <>
      <PageHero eyebrow="Our team" title="The people leading our work"
        intro="Our executive team brings together distinct responsibilities — including separate Treasurer and Financial Secretary roles — so that leadership, administration and finances are handled with clear accountability." />
      <section className="container-page py-20">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {team.map((m) => (
            <li key={m.id} className="card card-hover flex flex-col overflow-hidden">
              <div className="relative flex aspect-square items-center justify-center bg-gradient-to-br from-navy-800 to-teal-700">
                {m.photo_url ? (
                  <Image src={m.photo_url} alt={m.name ? `Portrait of ${m.name}` : ""} fill className="object-cover" sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" />
                ) : m.name ? (
                  <span className="font-display text-5xl font-semibold text-white/90" aria-hidden>{initials(m.name)}</span>
                ) : (
                  <UserRound className="h-16 w-16 text-white/50" aria-hidden />
                )}
              </div>
              <div className="flex flex-1 flex-col p-6">
                <p className="text-xs font-semibold tracking-wider text-teal-600 uppercase">{m.position}</p>
                <h2 className="mt-2 text-lg font-semibold text-navy-900">
                  {m.name ?? <span className="text-slate-400 italic">Pending appointment</span>}
                </h2>
                {m.responsibilities && <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">{m.responsibilities}</p>}
                {m.bio && <p className="mt-3 text-sm leading-relaxed text-slate-500">{m.bio}</p>}
                {m.public_email && (
                  <a href={`mailto:${m.public_email}`} className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-teal-700 hover:underline">
                    <Mail className="h-4 w-4" aria-hidden /> {m.public_email}
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
        {team.some((m) => m.name && !m.photo_url) && (
          <div className="mt-10">
            <PlaceholderNote>Remaining profile photographs will be added by the foundation&apos;s administrators.</PlaceholderNote>
          </div>
        )}
      </section>
      <section className="bg-slate-50 py-20">
        <div className="container-page grid gap-10 lg:grid-cols-2">
          <SectionHeading eyebrow="Accountability" title="Separated financial responsibilities" />
          <div className="space-y-4 text-[17px] leading-relaxed text-slate-600">
            <p><strong className="text-navy-900">The Financial Secretary</strong> records contributions and all financial transactions as they happen.</p>
            <p><strong className="text-navy-900">The Treasurer</strong> manages budgets, reviews records and prepares financial reports.</p>
            <p>Our administration system enforces this separation: a person who records a donation or expense can never be the person who approves it, and financial reports must be approved by a second officer before publication.</p>
          </div>
        </div>
      </section>
    </>
  );
}
