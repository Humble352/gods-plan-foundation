import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { foundation } from "@/lib/content";
import { getSettings } from "@/lib/data";
import { Logo } from "./Logo";

const socialLabels: Record<string, string> = {
  facebook: "Facebook", instagram: "Instagram", x: "X (Twitter)", linkedin: "LinkedIn", youtube: "YouTube", tiktok: "TikTok",
};

export async function Footer() {
  const { contact, social, organisation } = await getSettings();
  const socials = Object.entries(social).filter(([, url]) => /^https:\/\//.test(url));
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden bg-navy-950 text-slate-300">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden />
      <div className="container-page relative grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo light />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-slate-400">{foundation.purpose}</p>
          <p className="mt-5 font-display text-lg text-teal-200 italic">{foundation.tagline}</p>
        </div>

        <div className="lg:col-span-2">
          <h2 className="text-sm font-semibold tracking-wider text-white uppercase">Foundation</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {[["About Us", "/about"], ["Mission & Vision", "/mission-vision"], ["Our Team", "/team"], ["Our Impact", "/impact"], ["News & Updates", "/news"], ["Gallery", "/gallery"]].map(([l, h]) => (
              <li key={h}><Link href={h} className="transition hover:text-teal-300">{l}</Link></li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h2 className="text-sm font-semibold tracking-wider text-white uppercase">Take action</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {[["Donate", "/donate"], ["Our Projects", "/projects"], ["Volunteer", "/get-involved#volunteer"], ["Partner with us", "/get-involved#partner"], ["Contact Us", "/contact"]].map(([l, h]) => (
              <li key={h}><Link href={h} className="transition hover:text-teal-300">{l}</Link></li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-4">
          <h2 className="text-sm font-semibold tracking-wider text-white uppercase">Get in touch</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {contact.email ? (
              <li className="flex gap-3"><Mail className="h-5 w-5 shrink-0 text-teal-300" aria-hidden /><a href={`mailto:${contact.email}`} className="hover:text-teal-300">{contact.email}</a></li>
            ) : null}
            {contact.phone ? (
              <li className="flex gap-3"><Phone className="h-5 w-5 shrink-0 text-teal-300" aria-hidden /><a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="hover:text-teal-300">{contact.phone}</a></li>
            ) : null}
            {contact.address ? (
              <li className="flex gap-3"><MapPin className="h-5 w-5 shrink-0 text-teal-300" aria-hidden /><span>{contact.address}</span></li>
            ) : null}
            {!contact.email && !contact.phone && !contact.address && (
              <li className="text-slate-400">
                Official contact details will be published soon. Meanwhile, please use our{" "}
                <Link href="/contact" className="text-teal-300 underline underline-offset-2">contact form</Link>.
              </li>
            )}
          </ul>
          {socials.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2">
              {socials.map(([k, url]) => (
                <li key={k}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="inline-block rounded-full border border-white/15 px-3 py-1.5 text-xs transition hover:border-teal-300 hover:text-teal-300">
                    {socialLabels[k] ?? k}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="relative border-t border-white/10">
        <div className="container-page flex flex-col gap-3 py-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {foundation.name}. An independent charitable foundation.
            {organisation.registration_number ? ` Registration No. ${organisation.registration_number}.` : ""}
          </p>
          <ul className="flex flex-wrap gap-5">
            <li><Link href="/privacy" className="hover:text-teal-300">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-teal-300">Terms &amp; Conditions</Link></li>
            <li><Link href="/admin/login" className="hover:text-teal-300">Staff login</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
