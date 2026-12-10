import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, CheckCircle2, Heart } from "lucide-react";
import { PlaceholderNote, StatusPill } from "@/components/site/Blocks";
import { Illustration } from "@/components/site/Illustration";
import { getProject, getProjects } from "@/lib/data";

export const revalidate = 300;

export async function generateStaticParams() {
  return (await getProjects()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const project = await getProject((await params).slug);
  if (!project) return { title: "Project not found" };
  return { title: project.title, description: project.summary, alternates: { canonical: `/projects/${project.slug}` } };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const project = await getProject((await params).slug);
  if (!project) notFound();

  return (
    <article>
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden />
        <div className="container-page relative grid gap-10 py-16 lg:grid-cols-2 lg:items-center lg:py-20">
          <div>
            <Link href="/projects" className="inline-flex items-center gap-2 text-sm text-teal-200 hover:text-white">
              <ArrowLeft className="h-4 w-4" aria-hidden /> All projects
            </Link>
            <p className="eyebrow mt-6 text-teal-200">{project.subtitle}</p>
            <h1 className="heading-xl mt-3 text-white">{project.title}</h1>
            <p className="mt-5 text-lg leading-relaxed text-slate-300">{project.summary}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <StatusPill status={project.status} />
              {project.frequency && (
                <span className="inline-flex items-center gap-2 text-sm text-slate-300"><CalendarClock className="h-4 w-4 text-teal-300" aria-hidden />{project.frequency}</span>
              )}
            </div>
          </div>
          <div className="relative aspect-[16/11] overflow-hidden rounded-3xl shadow-2xl shadow-black/30">
            {project.cover_image_url
              ? <Image src={project.cover_image_url} alt="" fill className="object-cover" sizes="(min-width:1024px) 50vw, 100vw" priority />
              : <Illustration variant={project.slug} className="h-full w-full" iconSize="h-20 w-20" />}
          </div>
        </div>
      </section>

      <section className="container-page grid gap-12 py-20 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h2 className="heading-md">About this project</h2>
          <div className="prose-gpf mt-4">
            {(project.description ?? project.summary).split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
          </div>
          <h2 className="heading-md mt-12">What this project provides</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {project.activities.map((a) => (
              <li key={a} className="flex gap-3 rounded-xl border border-slate-200 p-4 text-slate-700">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-teal-600" aria-hidden />{a}
              </li>
            ))}
          </ul>
          <div className="mt-10">
            <PlaceholderNote>
              Outcomes and figures for this project will be published after each outreach has been completed and verified.
            </PlaceholderNote>
          </div>
        </div>
        <aside className="lg:col-span-1">
          <div className="card sticky top-24 p-7">
            <Heart className="h-8 w-8 text-teal-600" aria-hidden />
            <h2 className="mt-4 text-xl font-semibold text-navy-900">Support {project.title}</h2>
            <p className="mt-2 text-sm text-slate-600">Your donation will be designated to this project and recorded in our financial reports.</p>
            {project.accepts_donations ? (
              <Link href={`/donate?project=${project.slug}`} className="btn-primary mt-6 w-full">Donate to this project</Link>
            ) : (
              <Link href="/donate" className="btn-primary mt-6 w-full">Donate to our general fund</Link>
            )}
            <Link href="/get-involved#volunteer" className="btn-outline mt-3 w-full">Volunteer</Link>
          </div>
        </aside>
      </section>
    </article>
  );
}
