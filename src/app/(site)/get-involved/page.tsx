import type { Metadata } from "next";
import Link from "next/link";
import { HandHeart, Handshake, Heart, Megaphone } from "lucide-react";
import { PageHero } from "@/components/site/Blocks";
import { PartnershipForm, VolunteerForm } from "@/components/forms/PublicForms";

export const metadata: Metadata = {
  title: "Get Involved",
  description: "Volunteer, partner or donate to support children, students and vulnerable communities with GODS PLAN FOUNDATION.",
  alternates: { canonical: "/get-involved" },
};

export default function GetInvolvedPage() {
  return (
    <>
      <PageHero eyebrow="Get involved" title="Join a community of hope"
        intro="Whether you give your time, your expertise, your organisation's support or a donation — you help us reach more children and families." />

      <section className="container-page -mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { Icon: HandHeart, t: "Volunteer", d: "Support outreach and programmes.", href: "#volunteer" },
          { Icon: Handshake, t: "Partner", d: "Collaborate as an organisation.", href: "#partner" },
          { Icon: Heart, t: "Donate", d: "Fund a project or our general fund.", href: "/donate" },
          { Icon: Megaphone, t: "Spread the word", d: "Share our work with your network.", href: "/news" },
        ].map(({ Icon, t, d, href }) => (
          <Link key={t} href={href} className="card card-hover relative flex items-start gap-4 p-6">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><Icon className="h-5 w-5" aria-hidden /></span>
            <span><span className="block font-semibold text-navy-900">{t}</span><span className="mt-1 block text-sm text-slate-600">{d}</span></span>
          </Link>
        ))}
      </section>

      <section id="volunteer" className="container-page scroll-mt-24 py-20">
        <div className="grid gap-12 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <p className="eyebrow">Volunteer registration</p>
            <h2 className="heading-lg mt-3">Give your time and skills</h2>
            <p className="lead mt-4">Volunteers help us plan and deliver outreach, mentor young people, manage logistics and document our work responsibly.</p>
            <ul className="mt-6 space-y-3 text-slate-600">
              <li>• We will contact you to discuss suitable opportunities.</li>
              <li>• Roles involving children require safeguarding screening.</li>
              <li>• Your details are kept private and used only for volunteering.</li>
            </ul>
          </div>
          <div className="card p-6 sm:p-8 lg:col-span-3"><VolunteerForm /></div>
        </div>
      </section>

      <section id="partner" className="scroll-mt-24 bg-slate-50 py-20">
        <div className="container-page grid gap-12 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <p className="eyebrow">Partnership enquiry</p>
            <h2 className="heading-lg mt-3">Partner with the foundation</h2>
            <p className="lead mt-4">We welcome sponsors, businesses, schools, faith communities, institutions and NGOs who share our commitment to children and communities.</p>
            <ul className="mt-6 space-y-3 text-slate-600">
              <li>• Sponsor a project or outreach</li>
              <li>• Donate goods or professional services</li>
              <li>• Co-deliver education and mentorship programmes</li>
            </ul>
          </div>
          <div className="card p-6 sm:p-8 lg:col-span-3"><PartnershipForm /></div>
        </div>
      </section>
    </>
  );
}
