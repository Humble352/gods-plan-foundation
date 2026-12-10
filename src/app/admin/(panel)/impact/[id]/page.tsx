import Link from "next/link";
import { notFound } from "next/navigation";
import { InlineAction } from "@/components/admin/ActionForm";
import { ImpactEditor } from "@/components/admin/editors";
import { AdminHeader, Panel } from "@/components/admin/ui";
import { deleteImpactReport } from "@/app/admin/_actions/content";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Edit impact report" };

export default async function ImpactEdit({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdmin("content");
  const { id } = await params;
  const { data: projects } = await supabase.from("projects").select("id, title").order("sort_order");
  let report;
  if (id !== "new") {
    const { data } = await supabase.from("impact_reports").select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    report = data;
  }
  return (
    <>
      <AdminHeader title={report ? "Edit impact report" : "New impact report"} actions={<Link href="/admin/impact" className="btn-outline btn-sm">Back</Link>} />
      <Panel><ImpactEditor report={report} projects={(projects ?? []).map((p) => ({ value: p.id, label: p.title }))} /></Panel>
      {report && (
        <Panel title="Danger zone">
          <InlineAction action={deleteImpactReport} fields={{ id: report.id }} label="Delete report" variant="danger" confirm="Delete this report permanently?" />
        </Panel>
      )}
    </>
  );
}
