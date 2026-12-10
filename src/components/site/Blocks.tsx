import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarClock, Info } from "lucide-react";
import type { ReactNode } from "react";
import { statusLabel, type Project } from "@/lib/content";
import { Illustration } from "./Illustration";

export function PageHero({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro?: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-navy-900 text-white">
      <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden />
      <div className="pointer-events-none absolute -top-32 -right-24 h-96 w-96 rounded-full bg-teal-500/30 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-40 -left-20 h-80 w-80 rounded-full bg-navy-500/40 blur-3xl" aria-hidden />
      <div className="container-page relative py-16 sm:py-20 lg:py-24">
        <p className="eyebrow animate-fade-up text-teal-200">{eyebrow}</p>
        <h1 className="heading-xl mt-4 max-w-3xl animate-fade-up text-white [animation-delay:80ms]">{title}</h1>
        {intro && <p className="mt-5 max-w-2xl animate-fade-up text-lg leading-relaxed text-slate-300 [animation-delay:160ms]">{intro}</p>}
        {children && <div className="mt-8 animate-fade-up [animation-delay:240ms]">{children}</div>}
      </div>
    </section>
  );
}

export function SectionHeading({ eyebrow, title, intro, center = false }: { eyebrow?: string; title: string; intro?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="heading-lg mt-3">{title}</h2>
      {intro && <p className="lead mt-4">{intro}</p>}
    </div>
  );
}

export function PlaceholderNote({ children }: { children: ReactNode }) {
  return (
    <div className="placeholder-note flex gap-3" role="note">
      <Info className="mt-0.5 h-5 w-5 shrink-0 text-gold-500" aria-hidden />
      <div>{children}</div>
    </div>
  );
}

export function StatusPill({ status }: { status: Project["status"] }) {
  const styles: Record<Project["status"], string> = {
    planned: "bg-navy-50 text-navy-700",
    active: "bg-teal-50 text-teal-700",
    paused: "bg-slate-100 text-slate-600",
    completed: "bg-gold-300/25 text-gold-500",
  };
  return <span className={`badge ${styles[status]}`}>{statusLabel[status]}</span>;
}

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="card card-hover group flex h-full flex-col overflow-hidden">
      <div className="relative aspect-[16/10]">
        {project.cover_image_url ? (
          <Image src={project.cover_image_url} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
        ) : (
          <Illustration variant={project.slug} className="h-full w-full transition duration-500 group-hover:scale-[1.03]" />
        )}
        <div className="absolute top-4 left-4 flex gap-2">
          <span className="badge bg-white/95 text-navy-900 shadow-sm">{project.category}</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold tracking-wider text-teal-600 uppercase">{project.subtitle}</p>
          <StatusPill status={project.status} />
        </div>
        <h3 className="mt-2 font-display text-xl font-semibold text-navy-900">{project.title}</h3>
        <p className="mt-3 flex-1 text-[15px] leading-relaxed text-slate-600">{project.summary}</p>
        {project.frequency && (
          <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
            <CalendarClock className="h-4 w-4 text-teal-600" aria-hidden /> {project.frequency}
          </p>
        )}
        <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-5">
          <Link href={`/projects/${project.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 hover:text-teal-700">
            Learn more <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden />
            <span className="sr-only">about {project.title}</span>
          </Link>
          {project.accepts_donations && (
            <Link href={`/donate?project=${project.slug}`} className="ml-auto text-sm font-semibold text-teal-700 hover:text-teal-800">
              Support this project
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export function CtaBand({ title, text, primary, secondary }: {
  title: string; text: string; primary: { label: string; href: string }; secondary?: { label: string; href: string };
}) {
  return (
    <section className="container-page py-16 sm:py-20">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-600 via-teal-700 to-navy-900 px-6 py-14 text-center text-white sm:px-12">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <div className="relative mx-auto max-w-2xl">
          <h2 className="heading-lg text-white">{title}</h2>
          <p className="mt-4 text-lg text-teal-50/90">{text}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href={primary.href} className="btn bg-white text-navy-900 hover:bg-teal-50">{primary.label}</Link>
            {secondary && <Link href={secondary.href} className="btn-ghost-light">{secondary.label}</Link>}
          </div>
        </div>
      </div>
    </section>
  );
}

export function formatDate(iso: string | null | undefined) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}
