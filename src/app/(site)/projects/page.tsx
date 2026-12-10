import type { Metadata } from "next";
import { CtaBand, PageHero, PlaceholderNote, ProjectCard } from "@/components/site/Blocks";
import { getProjects } from "@/lib/data";

export const metadata: Metadata = {
  title: "Our Projects",
  description: "Hearts of Hope, Back-to-School, Future Leaders, Community Care and Christmas Giving — the official programmes of GODS PLAN FOUNDATION.",
  alternates: { canonical: "/projects" },
};
export const revalidate = 300;

export default async function ProjectsPage() {
  const projects = await getProjects();
  return (
    <>
      <PageHero eyebrow="Our projects" title="Programmes rooted in real needs"
        intro="Our official initiatives support children, students and vulnerable families through welfare, education, mentorship and community relief." />
      <section className="container-page py-20">
        <PlaceholderNote>
          Project statuses show what is planned or currently running. We will only describe a project as completed
          once the foundation has verified and published the outcome.
        </PlaceholderNote>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => <ProjectCard key={p.slug} project={p} />)}
        </div>
      </section>
      <CtaBand title="Choose a project to support" text="You can direct your donation to a specific project or to our general fund."
        primary={{ label: "Donate", href: "/donate" }} secondary={{ label: "Partner on a project", href: "/get-involved#partner" }} />
    </>
  );
}
