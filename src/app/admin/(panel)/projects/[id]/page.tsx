import Link from "next/link";
import { notFound } from "next/navigation";
import { InlineAction } from "@/components/admin/ActionForm";
import { ProjectEditor } from "@/components/admin/editors";
import { AdminHeader, Panel } from "@/components/admin/ui";
import { deleteProject } from "@/app/admin/_actions/content";
import { requireAdmin } from "@/lib/auth";
import type { Project } from "@/lib/content";

export const metadata = { title: "Edit project" };

export default async function ProjectEdit({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdmin("content");
  const { id } = await params;
  let project: Project | undefined;
  if (id !== "new") {
    const { data } = await supabase.from("projects").select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    project = data as Project;
  }
  return (
    <>
      <AdminHeader title={project ? `Edit: ${project.title}` : "New project"}
        actions={<Link href="/admin/projects" className="btn-outline btn-sm">Back</Link>} />
      <Panel><ProjectEditor project={project} /></Panel>
      {project && (
        <Panel title="Danger zone" description="Deleting removes the project from the website. Projects with financial records cannot be deleted — unpublish them instead.">
          <InlineAction action={deleteProject} fields={{ id: project.id }} label="Delete project" variant="danger" confirm={`Delete "${project.title}" permanently?`} />
        </Panel>
      )}
    </>
  );
}
