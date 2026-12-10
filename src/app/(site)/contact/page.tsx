import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { PageHero, PlaceholderNote } from "@/components/site/Blocks";
import { ContactForm } from "@/components/forms/PublicForms";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "Contact Us", description: "Get in touch with GODS PLAN FOUNDATION.", alternates: { canonical: "/contact" } };
export const revalidate = 300;

export default async function ContactPage() {
  const { contact } = await getSettings();
  const items = [
    contact.email && { Icon: Mail, label: "Email", value: contact.email, href: `mailto:${contact.email}` },
    contact.phone && { Icon: Phone, label: "Phone", value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, "")}` },
    contact.whatsapp && { Icon: MessageCircle, label: "WhatsApp", value: contact.whatsapp, href: `https://wa.me/${contact.whatsapp.replace(/\D/g, "")}` },
    contact.address && { Icon: MapPin, label: "Address", value: contact.address },
    contact.office_hours && { Icon: Clock, label: "Office hours", value: contact.office_hours },
  ].filter(Boolean) as { Icon: typeof Mail; label: string; value: string; href?: string }[];

  return (
    <>
      <PageHero eyebrow="Contact us" title="We would love to hear from you"
        intro="Questions about our projects, donations, volunteering or partnerships? Send us a message." />
      <section className="container-page grid gap-10 py-16 lg:grid-cols-12">
        <aside className="space-y-4 lg:col-span-4">
          {items.length ? items.map(({ Icon, label, value, href }) => (
            <div key={label} className="card flex gap-4 p-5">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><Icon className="h-5 w-5" aria-hidden /></span>
              <div>
                <p className="text-sm text-slate-500">{label}</p>
                {href ? <a href={href} className="font-medium text-navy-900 hover:text-teal-700" {...(href.startsWith("https") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{value}</a>
                  : <p className="font-medium whitespace-pre-line text-navy-900">{value}</p>}
              </div>
            </div>
          )) : <PlaceholderNote>Official contact details (email, phone and address) will be published here once confirmed. The contact form is the best way to reach us in the meantime.</PlaceholderNote>}
        </aside>
        <div className="card p-6 sm:p-9 lg:col-span-8">
          <h2 className="text-xl font-semibold text-navy-900">Send us a message</h2>
          <div className="mt-6"><ContactForm /></div>
        </div>
      </section>
    </>
  );
}
